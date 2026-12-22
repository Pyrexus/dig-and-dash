import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';

export interface MilestoneReward {
  id: string;
  title: string;
  bonusCoins: number;
  check: () => boolean;
}

const awarded = new Set<string>();

const MILESTONES: MilestoneReward[] = [
  {
    id: 'first_blood_dig',
    title: 'First Vein Cracked',
    bonusCoins: 150,
    check: () => useGameStore.getState().blocksDug >= 3,
  },
  {
    id: 'hot_streak_10',
    title: 'Unstoppable Pickaxe (10x Streak)',
    bonusCoins: 350,
    check: () => useGameStore.getState().digStreak >= 10,
  },
  {
    id: 'gem_hunter',
    title: 'Crystal Eye (3 Gem Veins)',
    bonusCoins: 500,
    check: () => useGameStore.getState().gemsFound >= 3,
  },
  {
    id: 'trust_earned',
    title: 'Kindred Spirits (Bram Trusts Lumi)',
    bonusCoins: 400,
    check: () => useGameStore.getState().lumiTrusted,
  },
  {
    id: 'bedrock_pioneer',
    title: 'Sunken Slate Pioneer (250m)',
    bonusCoins: 600,
    check: () => useGameStore.getState().depth >= 250,
  },
  {
    id: 'magma_walker',
    title: 'Ember Vein Daredevil (520m)',
    bonusCoins: 900,
    check: () => useGameStore.getState().depth >= 520,
  },
  {
    id: 'core_seeker',
    title: 'Heart of the World (800m)',
    bonusCoins: 1400,
    check: () => useGameStore.getState().depth >= 800,
  },
  {
    id: 'master_delver',
    title: 'Master Delver (6 Obstacles Cleared)',
    bonusCoins: 1800,
    check: () => useGameStore.getState().obstaclesCleared >= 6,
  },
];

export function resetMilestones(): void {
  awarded.clear();
}

export function evaluateMilestones(): void {
  const store = useGameStore.getState();
  for (const m of MILESTONES) {
    if (awarded.has(m.id)) continue;
    if (m.check()) {
      awarded.add(m.id);
      soundEngine.playGem();
      store.patchState({
        coins: store.coins + m.bonusCoins,
        totalCoinsEarned: store.totalCoinsEarned + m.bonusCoins,
      });
      store.addToast(`★ Bounty Unlocked: ${m.title} (+${m.bonusCoins.toLocaleString()} coins!)`, 'gold');
    }
  }
}
