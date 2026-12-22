import { create } from 'zustand';
import type { ForkDef, LayerId, ObstacleDef } from '../data';

export type ScreenMode =
  | 'title'
  | 'intro'
  | 'playing'
  | 'ending_exit'
  | 'ending_jackpot'
  | 'dead';

export interface CompanionOffer {
  obstacleId: string;
  line: string;
  pitches: [string, string];
  source: 'groq' | 'scripted';
  model?: string;
}

export interface ToastItem {
  id: number;
  text: string;
  tone: 'gold' | 'info' | 'danger' | 'lumi';
}

export interface ActiveNote {
  id: string;
  author: string;
  text: string;
  depth: number;
}

export interface CheckpointData {
  id: string;
  worldX: number;
  depth: number;
  layerId: LayerId;
  opened: boolean;
  rewardCoins?: number;
}

export interface AudioSettings {
  masterVolume: number;
  sfxVolume: number;
  musicVolume: number;
  ambienceVolume: number;
  muted: boolean;
  reducedShake: boolean;
}

export interface GameState {
  screen: ScreenMode;
  paused: boolean;
  mapOpen: boolean;
  shopOpen: boolean;
  howToPlayOpen: boolean;
  settingsOpen: boolean;

  // Player survival & economy stats
  health: number;
  maxHealth: number;
  stamina: number;
  oxygen: number;
  coins: number;
  totalCoinsEarned: number;
  depth: number;
  worldX: number;
  worldY: number;
  playerHeading: number;
  layerId: LayerId;
  digStreak: number;
  digMultiplier: number;
  blocksDug: number;
  obstaclesCleared: number;
  gemsFound: number;
  runStartTime: number;

  // Upgrades
  ownedItems: string[];
  digPower: number;
  coinPerDig: number;
  hasDrill: boolean;
  hasHeadlamp: boolean;
  hasMagnet: boolean;
  chestLuckBonus: number;

  // Companion Lumi state
  lumiRepaired: boolean;
  lumiTrusted: boolean;
  lumiMood: 'cracked' | 'eager' | 'curious' | 'scared' | 'joyful' | 'pleading';
  lumiSubtitle: string;
  lumiSubtitleUntil: number;
  repairPromptVisible: boolean;

  // Interactive prompts / encounters
  activeObstacle: ObstacleDef | null;
  resolvingObstacle: boolean;
  companionOffers: Record<string, CompanionOffer>;
  activeFork: ForkDef | null;
  forkResult: { title: string; text: string; outcome: 'safe' | 'collapse' | 'loop'; coinsDelta: number } | null;
  activeNote: ActiveNote | null;
  finaleOpen: boolean;
  nearbyPrompt: string | null;
  isUnderwater: boolean;
  lightFlickering: boolean;

  // Exploration & checkpoints for minimap / 3D parchment map
  exploredSegments: number[]; // indices 0..175 representing 100px segments
  checkpoints: CheckpointData[];
  lastCheckpointX: number;
  lastCheckpointDepth: number;

  // UI feedback
  toasts: ToastItem[];
  audio: AudioSettings;

  // Actions
  setScreen: (screen: ScreenMode) => void;
  setPaused: (paused: boolean) => void;
  setMapOpen: (open: boolean) => void;
  setShopOpen: (open: boolean) => void;
  setHowToPlayOpen: (open: boolean) => void;
  setSettingsOpen: (open: boolean) => void;
  updateAudio: (partial: Partial<AudioSettings>) => void;
  patchState: (partial: Partial<GameState>) => void;
  setCompanionOffer: (offer: CompanionOffer) => void;
  showLumiLine: (line: string, durationMs?: number, mood?: GameState['lumiMood']) => void;
  addToast: (text: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: number) => void;
  markExplored: (segmentIndex: number) => void;
  resetRun: () => void;
}

let toastSeq = 1;

const INITIAL_RUN_STATE = {
  paused: false,
  mapOpen: false,
  shopOpen: false,
  health: 100,
  maxHealth: 100,
  stamina: 100,
  oxygen: 100,
  coins: 1000,
  totalCoinsEarned: 1000,
  depth: 0,
  worldX: 160,
  worldY: 360,
  playerHeading: 0,
  layerId: 'soil' as LayerId,
  digStreak: 0,
  digMultiplier: 1,
  blocksDug: 0,
  obstaclesCleared: 0,
  gemsFound: 0,
  runStartTime: Date.now(),

  ownedItems: [] as string[],
  digPower: 1,
  coinPerDig: 1,
  hasDrill: false,
  hasHeadlamp: false,
  hasMagnet: false,
  chestLuckBonus: 0,

  lumiRepaired: false,
  lumiTrusted: false,
  lumiMood: 'cracked' as const,
  lumiSubtitle: '',
  lumiSubtitleUntil: 0,
  repairPromptVisible: false,

  activeObstacle: null,
  resolvingObstacle: false,
  companionOffers: {} as Record<string, CompanionOffer>,
  activeFork: null,
  forkResult: null,
  activeNote: null,
  finaleOpen: false,
  nearbyPrompt: null,
  isUnderwater: false,
  lightFlickering: false,

  exploredSegments: [0, 1, 2],
  checkpoints: [
    { id: 'cp_1', worldX: 2900, depth: 165, layerId: 'soil' as LayerId, opened: false },
    { id: 'cp_2', worldX: 6150, depth: 350, layerId: 'bedrock' as LayerId, opened: false },
    { id: 'cp_3', worldX: 9650, depth: 550, layerId: 'magma' as LayerId, opened: false },
    { id: 'cp_4', worldX: 13850, depth: 790, layerId: 'crystal' as LayerId, opened: false },
  ],
  lastCheckpointX: 160,
  lastCheckpointDepth: 0,
};

export const useGameStore = create<GameState>((set) => ({
  screen: 'title',
  howToPlayOpen: false,
  settingsOpen: false,
  toasts: [],
  audio: {
    masterVolume: 0.78,
    sfxVolume: 0.85,
    musicVolume: 0.52,
    ambienceVolume: 0.65,
    muted: false,
    reducedShake: false,
  },
  ...INITIAL_RUN_STATE,

  setScreen: (screen) => set({ screen }),
  setPaused: (paused) => set({ paused }),
  setMapOpen: (mapOpen) => set({ mapOpen }),
  setShopOpen: (shopOpen) => set({ shopOpen }),
  setHowToPlayOpen: (howToPlayOpen) => set({ howToPlayOpen }),
  setSettingsOpen: (settingsOpen) => set({ settingsOpen }),
  updateAudio: (partial) => set((s) => ({ audio: { ...s.audio, ...partial } })),
  patchState: (partial) => set(partial),
  setCompanionOffer: (offer) =>
    set((s) => ({
      companionOffers: { ...s.companionOffers, [offer.obstacleId]: offer },
    })),
  showLumiLine: (line, durationMs = 4500, mood) =>
    set((s) => ({
      lumiSubtitle: line,
      lumiSubtitleUntil: Date.now() + durationMs,
      lumiMood: mood ?? s.lumiMood,
    })),
  addToast: (text, tone = 'info') => {
    const id = toastSeq++;
    set((s) => ({ toasts: [...s.toasts.slice(-4), { id, text, tone }] }));
    window.setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 3200);
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  markExplored: (segmentIndex) =>
    set((s) => {
      if (s.exploredSegments.includes(segmentIndex)) return s;
      return { exploredSegments: [...s.exploredSegments, segmentIndex] };
    }),
  resetRun: () =>
    set({
      ...INITIAL_RUN_STATE,
      runStartTime: Date.now(),
      checkpoints: INITIAL_RUN_STATE.checkpoints.map((cp) => ({ ...cp, opened: false })),
      exploredSegments: [0, 1, 2],
      toasts: [],
    }),
}));
