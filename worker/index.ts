import { Hono } from 'hono';
import { z } from 'zod';

type Bindings = {
  GROQ_API_KEY?: string;
  GROQ_MODEL?: string;
  GROQ_BACKUP_MODEL?: string;
  ASSETS?: Fetcher;
};

const app = new Hono<{ Bindings: Bindings }>();

// Simple per-IP sliding-window rate limiter in isolate memory
const rateBuckets = new Map<string, number[]>();
const RATE_WINDOW_MS = 60_000;
const RATE_LIMIT = 24;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const prev = rateBuckets.get(ip) ?? [];
  const fresh = prev.filter((ts) => now - ts < RATE_WINDOW_MS);
  if (fresh.length >= RATE_LIMIT) {
    rateBuckets.set(ip, fresh);
    return false;
  }
  fresh.push(now);
  rateBuckets.set(ip, fresh);
  if (rateBuckets.size > 500) {
    for (const [k, v] of rateBuckets.entries()) {
      if (v.every((ts) => now - ts >= RATE_WINDOW_MS)) rateBuckets.delete(k);
    }
  }
  return true;
}

const CompanionRequestSchema = z.object({
  depth: z.number().min(0).max(5000),
  layer: z.string().min(1).max(40),
  health: z.number().min(0).max(100),
  stamina: z.number().min(0).max(100),
  oxygen: z.number().min(0).max(100),
  coins: z.number().min(0).max(10_000_000),
  obstacleId: z.string().min(1).max(60),
  obstacleName: z.string().min(1).max(80),
  obstacleSummary: z.string().min(1).max(240),
  trust: z.boolean().optional(),
  allowedItems: z
    .array(
      z.object({
        id: z.string().min(1).max(60),
        name: z.string().min(1).max(60),
        price: z.number().min(0),
        tradeoff: z.string().min(1).max(140),
      }),
    )
    .length(2),
});

const CompanionResponseSchema = z.object({
  line: z.string().min(4).max(220),
  options: z
    .array(
      z.object({
        itemId: z.string().min(1),
        pitch: z.string().min(4).max(140),
      }),
    )
    .length(2),
});

async function callGroq(
  apiKey: string,
  model: string,
  payload: z.infer<typeof CompanionRequestSchema>,
): Promise<z.infer<typeof CompanionResponseSchema>> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2300);

  const systemPrompt = [
    'You are Lumi, a tiny glowing cave ghost accompanying Bram, a stubborn but big-hearted miner hunting the Hollow Crown.',
    'Write concise, vivid, atmospheric dialogue with quiet warmth and urgency.',
    'You MUST pick BOTH allowed item IDs exactly once, in order, and return strict JSON only matching:',
    '{"line":"<1-2 short sentences from Lumi about the danger ahead>","options":[{"itemId":"<id1>","pitch":"<short 6-14 word pitch with trade-off>"},{"itemId":"<id2>","pitch":"<short 6-14 word pitch with trade-off>"}]}',
    'Never invent item IDs, prices, or damage numbers. Output pure JSON with no markdown fences.',
  ].join(' ');

  const userPrompt = JSON.stringify({
    depthMeters: Math.round(payload.depth),
    layer: payload.layer,
    bramStats: {
      hp: Math.round(payload.health),
      stamina: Math.round(payload.stamina),
      oxygen: Math.round(payload.oxygen),
      coins: Math.round(payload.coins),
      trustsLumi: payload.trust ?? true,
    },
    obstacle: {
      id: payload.obstacleId,
      name: payload.obstacleName,
      situation: payload.obstacleSummary,
    },
    allowedItems: payload.allowedItems,
  });

  try {
    const body: Record<string, unknown> = {
      model,
      temperature: 0.65,
      max_tokens: 240,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
    };

    // Disable or minimize reasoning for Qwen/reasoning preview models for low latency
    if (model.includes('qwen')) {
      body.reasoning_effort = 'none';
    } else if (model.includes('gpt-oss')) {
      body.reasoning_effort = 'low';
    }

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Groq HTTP ${res.status}`);
    }

    const json = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = json.choices?.[0]?.message?.content?.trim();
    if (!raw) throw new Error('Empty Groq response');

    const cleaned = raw.replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
    const parsed = CompanionResponseSchema.parse(JSON.parse(cleaned));

    const allowedSet = new Set(payload.allowedItems.map((i) => i.id));
    const returnedSet = new Set(parsed.options.map((o) => o.itemId));
    if (returnedSet.size !== 2 || ![...returnedSet].every((id) => allowedSet.has(id))) {
      throw new Error('Model returned disallowed itemId');
    }

    return parsed;
  } finally {
    clearTimeout(timeout);
  }
}

app.get('/api/health', (c) => {
  return c.json({
    ok: true,
    game: 'Dig & Dash',
    aiConfigured: Boolean(c.env.GROQ_API_KEY),
    model: c.env.GROQ_MODEL || 'qwen/qwen3.8-27b',
  });
});

app.post('/api/companion', async (c) => {
  const ip =
    c.req.header('cf-connecting-ip') ||
    c.req.header('x-forwarded-for') ||
    'local';

  if (!checkRateLimit(ip)) {
    return c.json({ fallback: true, reason: 'rate_limited' }, 429);
  }

  let body: unknown;
  try {
    body = await c.req.json();
  } catch {
    return c.json({ fallback: true, reason: 'invalid_json' }, 400);
  }

  const parsedReq = CompanionRequestSchema.safeParse(body);
  if (!parsedReq.success) {
    return c.json(
      { fallback: true, reason: 'validation_failed', issues: parsedReq.error.issues },
      400,
    );
  }

  const apiKey = c.env.GROQ_API_KEY;
  if (!apiKey) {
    return c.json({ fallback: true, reason: 'no_api_key' }, 200);
  }

  const primaryModel = c.env.GROQ_MODEL || 'qwen/qwen3.8-27b';
  const backupModel = c.env.GROQ_BACKUP_MODEL || 'openai/gpt-oss-20b';

  try {
    const ai = await callGroq(apiKey, primaryModel, parsedReq.data);
    return c.json({ ...ai, source: 'groq', model: primaryModel });
  } catch {
    try {
      const ai = await callGroq(apiKey, backupModel, parsedReq.data);
      return c.json({ ...ai, source: 'groq', model: backupModel });
    } catch {
      return c.json({ fallback: true, reason: 'upstream_timeout_or_error' }, 200);
    }
  }
});

app.all('*', async (c) => {
  if (c.env.ASSETS) {
    return c.env.ASSETS.fetch(c.req.raw);
  }
  return c.text('Not Found', 404);
});

export default app;
