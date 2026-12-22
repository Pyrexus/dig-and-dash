import { z } from 'zod';
import type { ObstacleDef } from '../data';
import { useGameStore, type CompanionOffer } from '../state/gameStore';

const CompanionApiResponseSchema = z.object({
  line: z.string().min(4),
  options: z
    .array(
      z.object({
        itemId: z.string(),
        pitch: z.string().min(4),
      }),
    )
    .length(2),
  source: z.literal('groq').optional(),
  model: z.string().optional(),
});

const inflight = new Set<string>();

export function buildScriptedOffer(obstacle: ObstacleDef): CompanionOffer {
  return {
    obstacleId: obstacle.id,
    line: obstacle.defaultLine,
    pitches: [obstacle.options[0].defaultPitch, obstacle.options[1].defaultPitch],
    source: 'scripted',
  };
}

/**
 * Pre-fetches Lumi's AI dialogue from the Cloudflare Worker `/api/companion` endpoint
 * before Bram actually reaches the obstacle. Falls back cleanly within 2.5s.
 */
export async function prefetchCompanionOffer(obstacle: ObstacleDef): Promise<CompanionOffer> {
  const store = useGameStore.getState();
  const existing = store.companionOffers[obstacle.id];
  if (existing) return existing;

  // Immediately seed scripted fallback so gameplay never blocks even if Bram sprints straight in
  const fallback = buildScriptedOffer(obstacle);
  if (inflight.has(obstacle.id)) return fallback;
  inflight.add(obstacle.id);

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch('/api/companion', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        depth: store.depth,
        layer: obstacle.layerId,
        health: store.health,
        stamina: store.stamina,
        oxygen: store.oxygen,
        coins: store.coins,
        obstacleId: obstacle.id,
        obstacleName: obstacle.name,
        obstacleSummary: obstacle.summary,
        trust: store.lumiTrusted,
        allowedItems: obstacle.options.map((opt) => ({
          id: opt.itemId,
          name: opt.name,
          price: opt.price,
          tradeoff: opt.tradeoff,
        })),
      }),
    });

    if (!res.ok) {
      store.setCompanionOffer(fallback);
      return fallback;
    }

    const data = await res.json();
    const parsed = CompanionApiResponseSchema.safeParse(data);
    if (!parsed.success) {
      store.setCompanionOffer(fallback);
      return fallback;
    }

    const byId = new Map(parsed.data.options.map((o) => [o.itemId, o.pitch]));
    const p0 = byId.get(obstacle.options[0].itemId) ?? obstacle.options[0].defaultPitch;
    const p1 = byId.get(obstacle.options[1].itemId) ?? obstacle.options[1].defaultPitch;

    const offer: CompanionOffer = {
      obstacleId: obstacle.id,
      line: parsed.data.line,
      pitches: [p0, p1],
      source: 'groq',
      model: parsed.data.model,
    };
    store.setCompanionOffer(offer);
    return offer;
  } catch {
    store.setCompanionOffer(fallback);
    return fallback;
  } finally {
    window.clearTimeout(timer);
    inflight.delete(obstacle.id);
  }
}
