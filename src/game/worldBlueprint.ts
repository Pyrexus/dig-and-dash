import { LAYERS, OBSTACLES, STORY, type LayerId } from '../data';

export interface DigWallSpec {
  id: string;
  x: number;
  columns: number;
  rows: number;
  layerId: LayerId;
  hasGemVein: boolean;
}

export interface PropSpec {
  id: string;
  kind: 'mushroom' | 'minecart' | 'fossil' | 'note' | 'shop' | 'gem_node' | 'echo_arch';
  x: number;
  yOffset: number;
  noteId?: string;
  label?: string;
}

export interface WorldBlueprint {
  worldWidth: number;
  groundY: number;
  ceilingY: number;
  digWalls: DigWallSpec[];
  props: PropSpec[];
  ambientEventXs: Array<{ x: number; kind: 'flicker' | 'rockfall' | 'crack' | 'echo' }>;
  lumiIntroX: number;
  finaleDoorX: number;
}

/**
 * Deterministic handcrafted-feeling cave layout spanning 0m -> 1,000m (17,600 px)
 * across Soil, Bedrock, Magma, and Crystal Core with alternating open chambers,
 * diggable seams, hidden gem veins, forks, checkpoints, shops, and 8 fixed obstacles.
 */
export function buildWorldBlueprint(): WorldBlueprint {
  const groundY = 470;
  const ceilingY = 100;
  const worldWidth = 17600;

  const digWalls: DigWallSpec[] = [
    // Layer 1: Soil (0..4200)
    { id: 'wall_s1', x: 760, columns: 3, rows: 4, layerId: 'soil', hasGemVein: false },
    { id: 'wall_s2', x: 1850, columns: 4, rows: 4, layerId: 'soil', hasGemVein: true },
    { id: 'wall_s3', x: 2620, columns: 3, rows: 4, layerId: 'soil', hasGemVein: false },
    { id: 'wall_s4', x: 3780, columns: 4, rows: 4, layerId: 'soil', hasGemVein: true },

    // Layer 2: Bedrock (4200..8800)
    { id: 'wall_b1', x: 4720, columns: 4, rows: 4, layerId: 'bedrock', hasGemVein: true },
    { id: 'wall_b2', x: 5900, columns: 3, rows: 4, layerId: 'bedrock', hasGemVein: false },
    { id: 'wall_b3', x: 7160, columns: 4, rows: 4, layerId: 'bedrock', hasGemVein: true },
    { id: 'wall_b4', x: 8360, columns: 4, rows: 4, layerId: 'bedrock', hasGemVein: true },

    // Layer 3: Magma (8800..13400)
    { id: 'wall_m1', x: 9300, columns: 4, rows: 4, layerId: 'magma', hasGemVein: true },
    { id: 'wall_m2', x: 10800, columns: 4, rows: 4, layerId: 'magma', hasGemVein: false },
    { id: 'wall_m3', x: 11900, columns: 4, rows: 4, layerId: 'magma', hasGemVein: true },
    { id: 'wall_m4', x: 13000, columns: 4, rows: 4, layerId: 'magma', hasGemVein: true },

    // Layer 4: Crystal Core (13400..17600)
    { id: 'wall_c1', x: 14180, columns: 4, rows: 4, layerId: 'crystal', hasGemVein: true },
    { id: 'wall_c2', x: 15380, columns: 5, rows: 4, layerId: 'crystal', hasGemVein: true },
  ];

  const props: PropSpec[] = [
    // Merchant stalls near each layer transition / checkpoint so Bram can buy shovel, headlamp, drill, O2, heals
    { id: 'shop_1', kind: 'shop', x: 1040, yOffset: 0, label: 'Underground Outfitter' },
    { id: 'shop_2', kind: 'shop', x: 4380, yOffset: 0, label: 'Slate Prospector Stall' },
    { id: 'shop_3', kind: 'shop', x: 9020, yOffset: 0, label: 'Ember Tinker Cart' },
    { id: 'shop_4', kind: 'shop', x: 13600, yOffset: 0, label: 'Core Relic Merchant' },

    // Abandoned camp notes
    { id: 'camp_1', kind: 'note', x: 2050, yOffset: 0, noteId: STORY.minerNotes[0].id },
    { id: 'camp_2', kind: 'note', x: 5120, yOffset: 0, noteId: STORY.minerNotes[1].id },
    { id: 'camp_3', kind: 'note', x: 9880, yOffset: 0, noteId: STORY.minerNotes[2].id },
    { id: 'camp_4', kind: 'note', x: 14950, yOffset: 0, noteId: STORY.minerNotes[3].id },

    // Old mine carts & rich gem nodes
    { id: 'cart_1', kind: 'minecart', x: 1620, yOffset: 0 },
    { id: 'cart_2', kind: 'minecart', x: 6360, yOffset: 0 },
    { id: 'cart_3', kind: 'minecart', x: 11120, yOffset: 0 },
    { id: 'cart_4', kind: 'minecart', x: 15820, yOffset: 0 },
  ];

  // Scatter glowing mushrooms, hidden gem veins, and fossils along the cave floor
  for (let x = 320; x < worldWidth - 900; x += 260) {
    // Keep obstacle zones clean
    const nearObstacle = OBSTACLES.some((o) => Math.abs(o.worldX - x) < 220);
    if (nearObstacle) continue;

    if (x % 520 === 60) {
      props.push({ id: `mush_${x}`, kind: 'mushroom', x, yOffset: 0 });
    } else if (x % 780 === 0) {
      props.push({ id: `gem_${x}`, kind: 'gem_node', x, yOffset: -18 });
    } else if (x % 1040 === 320) {
      props.push({ id: `fossil_${x}`, kind: 'fossil', x, yOffset: -12 });
    }
  }

  // Dynamic atmospheric events between obstacles
  const ambientEventXs: WorldBlueprint['ambientEventXs'] = [
    { x: 2150, kind: 'flicker' },
    { x: 3580, kind: 'rockfall' },
    { x: 4950, kind: 'echo' },
    { x: 6950, kind: 'flicker' },
    { x: 8150, kind: 'crack' },
    { x: 10550, kind: 'rockfall' },
    { x: 12150, kind: 'flicker' },
    { x: 15080, kind: 'echo' },
    { x: 15950, kind: 'crack' },
  ];

  // Ensure layer references stay in sync
  void LAYERS;

  return {
    worldWidth,
    groundY,
    ceilingY,
    digWalls,
    props,
    ambientEventXs,
    lumiIntroX: 460,
    finaleDoorX: 17120,
  };
}
