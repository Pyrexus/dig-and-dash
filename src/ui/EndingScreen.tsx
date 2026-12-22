import { Coins, Crown, Mountain, RotateCcw, Sparkles } from 'lucide-react';
import { STORY } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';

export function EndingScreen() {
  const screen = useGameStore((s) => s.screen);
  const coins = useGameStore((s) => s.coins);
  const totalCoinsEarned = useGameStore((s) => s.totalCoinsEarned);
  const blocksDug = useGameStore((s) => s.blocksDug);
  const obstaclesCleared = useGameStore((s) => s.obstaclesCleared);
  const gemsFound = useGameStore((s) => s.gemsFound);
  const depth = useGameStore((s) => s.depth);
  const runStartTime = useGameStore((s) => s.runStartTime);
  const lastCheckpointDepth = useGameStore((s) => s.lastCheckpointDepth);
  const resetRun = useGameStore((s) => s.resetRun);
  const setScreen = useGameStore((s) => s.setScreen);

  if (screen !== 'ending_exit' && screen !== 'ending_jackpot' && screen !== 'dead') {
    return null;
  }

  const elapsedSec = Math.max(1, Math.round((Date.now() - runStartTime) / 1000));
  const mins = Math.floor(elapsedSec / 60);
  const secs = elapsedSec % 60;

  const replay = () => {
    soundEngine.unlock();
    soundEngine.playUiClick();
    resetRun();
    gameBus.emit('game:restart');
    setScreen('playing');
  };

  const toTitle = () => {
    soundEngine.playUiClick();
    resetRun();
    gameBus.emit('game:restart');
    setScreen('title');
  };

  if (screen === 'dead') {
    return (
      <div className="ending-screen ending-dead">
        <div className="ending-card">
          <span className="ending-kicker">FALLEN AT {depth}m</span>
          <h1>The Dark Claimed Bram</h1>
          <p>
            Lumi&apos;s glow lingers softly in the tunnel, keeping watch until you rise again.
          </p>
          <div className="ending-actions">
            <button
              type="button"
              className="btn-primary"
              onClick={() => {
                soundEngine.playUiClick();
                gameBus.emit('game:respawn-checkpoint');
              }}
            >
              <RotateCcw size={16} /> Respawn at Checkpoint ({lastCheckpointDepth}m)
            </button>
            <button type="button" className="btn-secondary" onClick={replay}>
              Restart Full Run
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isExit = screen === 'ending_exit';

  return (
    <div className={`ending-screen ${isExit ? 'ending-exit' : 'ending-jackpot'}`}>
      <div className="ending-card">
        <div className="ending-emblem">
          {isExit ? <Mountain size={36} /> : <Crown size={36} />}
        </div>

        <span className="ending-kicker">
          {isExit ? 'ENDING I · PEACEFUL ASCENT' : 'ENDING II · THE HOLLOW CROWN'}
        </span>
        <h1>{isExit ? STORY.finale.exitTitle : STORY.finale.jackpotTitle}</h1>
        <p className="ending-story">{isExit ? STORY.finale.exitBody : STORY.finale.jackpotBody}</p>

        {!isExit && (
          <div className="jackpot-lumi-vigil" aria-label="Lumi's light stays beside Bram in the quiet gold">
            <span className="vigil-orb" />
            <span>
              <Sparkles size={14} /> Lumi&apos;s gentle light never leaves his side.
            </span>
          </div>
        )}

        <div className="ending-stats-grid">
          <div className="ending-stat">
            <span>Final Pocket Haul</span>
            <strong>
              <Coins size={16} /> {isExit ? coins.toLocaleString() : '∞ (Unclaimed)'}
            </strong>
          </div>
          <div className="ending-stat">
            <span>Total Gold Mined</span>
            <strong>{totalCoinsEarned.toLocaleString()}</strong>
          </div>
          <div className="ending-stat">
            <span>Obstacles Cleared</span>
            <strong>{obstaclesCleared} / 8</strong>
          </div>
          <div className="ending-stat">
            <span>Rock &amp; Gems Mined</span>
            <strong>
              {blocksDug} blocks · {gemsFound} gems
            </strong>
          </div>
          <div className="ending-stat">
            <span>Expedition Time</span>
            <strong>
              {mins}m {secs.toString().padStart(2, '0')}s
            </strong>
          </div>
        </div>

        <div className="ending-actions">
          <button type="button" className="btn-primary" onClick={replay}>
            <RotateCcw size={16} /> Play Again (Try the Other Door)
          </button>
          <button type="button" className="btn-secondary" onClick={toTitle}>
            Return to Title
          </button>
        </div>
      </div>
    </div>
  );
}
