import { AlertTriangle, Coins, ShieldAlert, Sparkles } from 'lucide-react';
import { buildScriptedOffer } from '../services/companionApi';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';

export function ObstacleChoiceOverlay() {
  const obstacle = useGameStore((s) => s.activeObstacle);
  const resolving = useGameStore((s) => s.resolvingObstacle);
  const coins = useGameStore((s) => s.coins);
  const companionOffers = useGameStore((s) => s.companionOffers);

  if (!obstacle) return null;

  const offer = companionOffers[obstacle.id] ?? buildScriptedOffer(obstacle);

  const pick = (choice: 'option0' | 'option1' | 'free') => {
    if (resolving) return;
    soundEngine.unlock();
    soundEngine.playUiClick();
    gameBus.emit('game:obstacle-choice', { obstacleId: obstacle.id, choice });
  };

  return (
    <div className="obstacle-overlay" role="region" aria-label={`Obstacle: ${obstacle.name}`}>
      <div className="obstacle-panel">
        <div className="obstacle-header">
          <div className="obstacle-title-row">
            <AlertTriangle size={20} className="danger-pulse" />
            <div>
              <span className="obstacle-kicker">
                OBSTACLE {obstacle.index} OF 8 · {obstacle.depth}m DEPTH
              </span>
              <h2>{obstacle.name}</h2>
            </div>
          </div>
          <div className="obstacle-meta">
            <span className="ai-badge" title="Lumi AI dialogue source">
              <Sparkles size={13} />
              {offer.source === 'groq' ? `Lumi AI (${offer.model ?? 'Groq'})` : 'Lumi Guide'}
            </span>
            <span className="drain-badge">
              -{obstacle.hpDrainPerSec.toFixed(1)} HP/s
              {obstacle.oxygenDrainPerSec > 0 ? ` · -${obstacle.oxygenDrainPerSec.toFixed(1)} O₂/s` : ''}
            </span>
          </div>
        </div>

        <p className="obstacle-summary">{obstacle.summary}</p>

        <div className="lumi-speech-card">
          <div className="lumi-avatar" aria-hidden="true">
            <span className="lumi-avatar-eyes" />
          </div>
          <div>
            <strong>Lumi</strong>
            <p>&ldquo;{offer.line}&rdquo;</p>
          </div>
        </div>

        {resolving ? (
          <div className="resolving-banner">
            <span className="resolving-dot" /> Executing action—hang tight, Bram!
          </div>
        ) : (
          <>
            <div className="choice-grid">
              {obstacle.options.map((opt, idx) => {
                const canAfford = coins >= opt.price;
                const pitch = offer.pitches[idx] ?? opt.defaultPitch;
                return (
                  <button
                    key={opt.itemId}
                    type="button"
                    disabled={!canAfford}
                    className={`choice-card ${canAfford ? '' : 'is-unaffordable'}`}
                    onClick={() => pick(idx === 0 ? 'option0' : 'option1')}
                  >
                    <div className="choice-card-top">
                      <span className="choice-hotkey">[{idx + 1}]</span>
                      <span className="choice-badge">{opt.badge}</span>
                      <span className="choice-price">
                        <Coins size={14} /> {opt.price.toLocaleString()}
                      </span>
                    </div>
                    <h3>{opt.name}</h3>
                    <p className="choice-pitch">&ldquo;{pitch}&rdquo;</p>
                    <div className="choice-tradeoff">{opt.tradeoff}</div>
                    <div className="choice-stats">
                      <span>HP {opt.hpCost > 0 ? `-${opt.hpCost}` : 'Safe'}</span>
                      {opt.oxygenCost !== 0 && (
                        <span>
                          O₂ {opt.oxygenCost < 0 ? `+${Math.abs(opt.oxygenCost)}` : `-${opt.oxygenCost}`}
                        </span>
                      )}
                      {opt.bonusCoins > 0 && (
                        <span className="choice-bonus">+{opt.bonusCoins} salvage</span>
                      )}
                    </div>
                    {!canAfford && <span className="choice-lock">Need {(opt.price - coins).toLocaleString()} more coins</span>}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              className="fallback-btn"
              onClick={() => pick('free')}
            >
              <ShieldAlert size={16} />
              <span>
                <strong>[3] Free Way Through: {obstacle.freeFallback.name}</strong> —{' '}
                {obstacle.freeFallback.description} (HP -{obstacle.freeFallback.hpCost}, Stamina -
                {obstacle.freeFallback.staminaCost})
              </span>
            </button>
          </>
        )}
      </div>
    </div>
  );
}
