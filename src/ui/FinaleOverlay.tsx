import { Crown, DoorOpen, Wind, Zap } from 'lucide-react';
import { STORY } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';

export function FinaleOverlay() {
  const open = useGameStore((s) => s.finaleOpen);
  const coins = useGameStore((s) => s.coins);

  if (!open) return null;

  const choose = (door: 'exit' | 'jackpot') => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    gameBus.emit('game:finale-choice', { door });
  };

  return (
    <div className="finale-overlay" role="dialog" aria-modal="true" aria-label="The Two Doors at 1,000 meters">
      <div className="finale-panel">
        <span className="finale-kicker">1,000m · THE CRYSTAL CORE THRESHOLD</span>
        <h1>{STORY.finale.title}</h1>

        <div className="finale-critical-stats">
          <span className="crit-chip">
            <Zap size={14} /> Stamina: 20%
          </span>
          <span className="crit-chip danger">
            <Wind size={14} /> Oxygen: 10%
          </span>
          <span className="crit-chip gold">Current Haul: {coins.toLocaleString()} coins</span>
        </div>

        <div className="lumi-speech-card pleading">
          <div className="lumi-avatar" aria-hidden="true">
            <span className="lumi-avatar-eyes" />
          </div>
          <div>
            <strong>Lumi (pleading)</strong>
            <p>&ldquo;{STORY.finale.lumiPlea}&rdquo;</p>
          </div>
        </div>

        <div className="finale-doors">
          <button type="button" className="door-card door-exit" onClick={() => choose('exit')}>
            <DoorOpen size={30} />
            <h2>Take the Ascent Door</h2>
            <p>
              Listen to Lumi. Return to Emberfall alive and peaceful with all{' '}
              <strong>{coins.toLocaleString()} coins</strong> you earned.
            </p>
            <span className="door-cta">Leave Safely</span>
          </button>

          <button type="button" className="door-card door-jackpot" onClick={() => choose('jackpot')}>
            <Crown size={30} />
            <h2>Open the Hollow Crown</h2>
            <p>
              Step into the glittering mountain of endless gold—even with almost no breath or
              strength left.
            </p>
            <span className="door-cta">Chase the Jackpot</span>
          </button>
        </div>
      </div>
    </div>
  );
}
