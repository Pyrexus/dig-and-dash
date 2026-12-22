import type { LayerId } from '../data';

export type GameEventMap = {
  // React -> Phaser commands
  'game:start': { skipIntro?: boolean };
  'game:restart': undefined;
  'game:pause': { paused: boolean };
  'game:jump-layer': { layerId: LayerId };
  'game:repair-lumi': undefined;
  'game:obstacle-choice': { obstacleId: string; choice: 'option0' | 'option1' | 'free' };
  'game:fork-choice': { forkId: string; branchId: string };
  'game:shop-buy': { itemId: string };
  'game:finale-choice': { door: 'exit' | 'jackpot' };
  'game:respawn-checkpoint': undefined;
  'game:interact': undefined;
  'game:touch-input': {
    moveX: number;
    jump: boolean;
    sprint: boolean;
    dig: boolean;
    interact: boolean;
  };
  // Phaser -> React notifications
  'fx:toast': { text: string; tone?: 'gold' | 'info' | 'danger' | 'lumi' };
  'fx:screen-flash': { color: string; alpha?: number };
};

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private listeners = new Map<keyof GameEventMap, Set<Listener<unknown>>>();

  on<K extends keyof GameEventMap>(event: K, fn: Listener<GameEventMap[K]>): () => void {
    let set = this.listeners.get(event);
    if (!set) {
      set = new Set();
      this.listeners.set(event, set);
    }
    set.add(fn as Listener<unknown>);
    return () => {
      set?.delete(fn as Listener<unknown>);
    };
  }

  emit<K extends keyof GameEventMap>(
    event: K,
    ...args: GameEventMap[K] extends undefined ? [] : [GameEventMap[K]]
  ): void {
    const set = this.listeners.get(event);
    if (!set) return;
    const payload = args[0];
    for (const fn of set) {
      fn(payload);
    }
  }
}

export const gameBus = new TypedEventBus();
