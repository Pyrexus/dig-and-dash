import { z } from 'zod';
import layersRaw from './layers.json';
import obstaclesRaw from './obstacles.json';
import itemsRaw from './items.json';
import storyRaw from './story.json';

export const LayerIdSchema = z.enum(['soil', 'bedrock', 'magma', 'crystal']);
export type LayerId = z.infer<typeof LayerIdSchema>;

export const LayerSchema = z.object({
  id: LayerIdSchema,
  index: z.number().int(),
  name: z.string(),
  subtitle: z.string(),
  depthStart: z.number(),
  depthEnd: z.number(),
  worldStartX: z.number(),
  worldEndX: z.number(),
  palette: z.object({
    skyTop: z.string(),
    skyBottom: z.string(),
    fog: z.string(),
    fogAlpha: z.number(),
    rockBase: z.string(),
    rockHighlight: z.string(),
    rockDark: z.string(),
    silhouette: z.string(),
    accent: z.string(),
    lumiGlow: z.string(),
    particle: z.string(),
  }),
  digHardness: z.number(),
  ambientProfile: LayerIdSchema,
  musicTempo: z.number(),
  musicScale: z.array(z.number()),
});
export type LayerDef = z.infer<typeof LayerSchema>;

export const ObstacleOptionSchema = z.object({
  itemId: z.string(),
  name: z.string(),
  price: z.number(),
  badge: z.string(),
  tradeoff: z.string(),
  defaultPitch: z.string(),
  animationType: z.string(),
  hpCost: z.number(),
  staminaCost: z.number(),
  oxygenCost: z.number(),
  bonusCoins: z.number(),
  durationMs: z.number(),
});
export type ObstacleOption = z.infer<typeof ObstacleOptionSchema>;

export const ObstacleSchema = z.object({
  id: z.string(),
  index: z.number().int(),
  layerId: LayerIdSchema,
  name: z.string(),
  depth: z.number(),
  worldX: z.number(),
  summary: z.string(),
  hpDrainPerSec: z.number(),
  oxygenDrainPerSec: z.number(),
  isTrustScene: z.boolean().optional(),
  isUnderwater: z.boolean().optional(),
  defaultLine: z.string(),
  options: z.tuple([ObstacleOptionSchema, ObstacleOptionSchema]),
  freeFallback: z.object({
    name: z.string(),
    description: z.string(),
    hpCost: z.number(),
    staminaCost: z.number(),
    oxygenCost: z.number(),
    bonusCoins: z.number(),
    durationMs: z.number(),
  }),
});
export type ObstacleDef = z.infer<typeof ObstacleSchema>;

export const ShopItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  category: z.enum(['tool', 'gear', 'consumable']),
  price: z.number(),
  description: z.string(),
  icon: z.string(),
  repeatable: z.boolean(),
  effect: z.record(z.string(), z.union([z.number(), z.boolean()])),
});
export type ShopItemDef = z.infer<typeof ShopItemSchema>;

export const ForkBranchSchema = z.object({
  id: z.string(),
  label: z.string(),
  outcome: z.enum(['safe', 'collapse', 'loop']),
  title: z.string(),
  text: z.string(),
  hpDelta: z.number(),
  staminaDelta: z.number(),
  coinsDelta: z.number(),
});
export type ForkBranchDef = z.infer<typeof ForkBranchSchema>;

export const ForkDefSchema = z.object({
  id: z.string(),
  worldX: z.number(),
  depth: z.number(),
  layerId: LayerIdSchema,
  lumiRecommended: z.string(),
  lumiLine: z.string(),
  branches: z.array(ForkBranchSchema),
});
export type ForkDef = z.infer<typeof ForkDefSchema>;

export const StorySchema = z.object({
  introBeats: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      caption: z.string(),
      durationMs: z.number(),
    }),
  ),
  lumiMeeting: z.object({
    title: z.string(),
    lines: z.array(z.string()),
    afterRepair: z.string(),
  }),
  trustMoment: z.object({
    afterSwamp: z.string(),
  }),
  minerNotes: z.array(
    z.object({
      id: z.string(),
      depth: z.number(),
      author: z.string(),
      text: z.string(),
    }),
  ),
  forkHints: z.array(ForkDefSchema),
  finale: z.object({
    title: z.string(),
    lumiPlea: z.string(),
    exitTitle: z.string(),
    exitBody: z.string(),
    jackpotTitle: z.string(),
    jackpotBody: z.string(),
  }),
});
export type StoryData = z.infer<typeof StorySchema>;

export const LAYERS: LayerDef[] = z.array(LayerSchema).parse(layersRaw);
export const OBSTACLES: ObstacleDef[] = z.array(ObstacleSchema).parse(obstaclesRaw);
export const SHOP_ITEMS: ShopItemDef[] = z.array(ShopItemSchema).parse(itemsRaw);
export const STORY: StoryData = StorySchema.parse(storyRaw);

export function getLayerForX(worldX: number): LayerDef {
  for (let i = LAYERS.length - 1; i >= 0; i--) {
    if (worldX >= LAYERS[i].worldStartX) return LAYERS[i];
  }
  return LAYERS[0];
}

export function worldXToDepth(worldX: number): number {
  const maxWorldX = LAYERS[LAYERS.length - 1].worldEndX;
  const t = Math.max(0, Math.min(1, worldX / maxWorldX));
  return Math.round(t * 1000);
}

export function depthToWorldX(depth: number): number {
  const maxWorldX = LAYERS[LAYERS.length - 1].worldEndX;
  return Math.round((Math.max(0, Math.min(1000, depth)) / 1000) * maxWorldX);
}
