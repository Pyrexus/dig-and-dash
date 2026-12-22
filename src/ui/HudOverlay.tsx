import { Coins, Compass, Flame, Heart, Pause, ShoppingBag, Wind, Zap } from 'lucide-react';
import { LAYERS } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { RotatingMinimap } from './RotatingMinimap';

export function HudOverlay() {
  const health = useGameStore((s) => s.health);
  const stamina = useGameStore((s) => s.stamina);
  const oxygen = useGameStore((s) => s.oxygen);
  const coins = useGameStore((s) => s.coins);
  const depth = useGameStore((s) => s.depth);
  const layerId = useGameStore((s) => s.layerId);
  const digStreak = useGameStore((s) => s.digStreak);
  const digMultiplier = useGameStore((s) => s.digMultiplier);
  const hasDrill = useGameStore((s) => s.hasDrill);
  const hasHeadlamp = useGameStore((s) => s.hasHeadlamp);
  const lumiSubtitle = useGameStore((s) => s.lumiSubtitle);
  const lumiSubtitleUntil = useGameStore((s) => s.lumiSubtitleUntil);
  const repairPromptVisible = useGameStore((s) => s.repairPromptVisible);
  const nearbyPrompt = useGameStore((s) => s.nearbyPrompt);
  const isUnderwater = useGameStore((s) => s.isUnderwater);
  const toasts = useGameStore((s) => s.toasts);
  const setPaused = useGameStore((s) => s.setPaused);
  const setShopOpen = useGameStore((s) => s.setShopOpen);

  const layer = LAYERS.find((l) => l.id === layerId) ?? LAYERS[0];
  const showSubtitle = Boolean(lumiSubtitle && Date.now() < lumiSubtitleUntil);

  return (
    <div className={`hud-root ${isUnderwater ? 'is-underwater' : ''} ${health <= 32 ? 'is-low-hp' : ''}`}>
      {/* Top-Left: Rotating Minimap + Survival Bars */}
      <div className="hud-top-left">
        <RotatingMinimap />

        <div className="hud-bars">
          <div className="stat-row">
            <Heart size={14} className="stat-icon hp" />
            <div className="stat-track" aria-label={`Health ${Math.round(health)} percent`}>
              <div className="stat-fill hp" style={{ width: `${Math.max(0, Math.min(100, health))}%` }} />
            </div>
            <span className="stat-val">{Math.round(health)}%</span>
          </div>

          <div className="stat-row">
            <Zap size={14} className="stat-icon stamina" />
            <div className="stat-track" aria-label={`Stamina ${Math.round(stamina)} percent`}>
              <div className="stat-fill stamina" style={{ width: `${Math.max(0, Math.min(100, stamina))}%` }} />
            </div>
            <span className="stat-val">{Math.round(stamina)}%</span>
          </div>

          <div className="stat-row">
            <Wind size={14} className="stat-icon oxygen" />
            <div className="stat-track" aria-label={`Oxygen ${Math.round(oxygen)} percent`}>
              <div className="stat-fill oxygen" style={{ width: `${Math.max(0, Math.min(100, oxygen))}%` }} />
            </div>
            <span className="stat-val">{Math.round(oxygen)}%</span>
          </div>
        </div>
      </div>

      {/* Top-Center: Layer Depth Banner */}
      <div className="hud-top-center">
        <div className="depth-pill" style={{ borderColor: layer.palette.accent }}>
          <Compass size={15} style={{ color: layer.palette.accent }} />
          <span className="depth-meters">{depth}m</span>
          <span className="depth-divider">·</span>
          <span className="depth-layer">{layer.name}</span>
        </div>
        {digStreak >= 3 && (
          <div className="streak-pill">
            <Flame size={13} /> {digStreak} Dig Streak · {digMultiplier}x Coins!
          </div>
        )}
      </div>

      {/* Top-Right: Coin Vault, Quick Gear Badges, Shop & Pause */}
      <div className="hud-top-right">
        <div className="coin-pill" aria-label={`${coins} coins`}>
          <Coins size={16} className="coin-icon" />
          <span>{coins.toLocaleString()}</span>
        </div>

        <div className="gear-badges">
          {hasDrill && <span className="gear-tag">DRILL</span>}
          {hasHeadlamp && <span className="gear-tag">LAMP</span>}
        </div>

        <button
          type="button"
          className="icon-btn"
          title="Open Cavern Shop"
          aria-label="Open Cavern Shop"
          onClick={() => {
            soundEngine.playUiClick();
            setShopOpen(true);
          }}
        >
          <ShoppingBag size={17} />
        </button>

        <button
          type="button"
          className="icon-btn"
          title="Pause (Esc)"
          aria-label="Pause game"
          onClick={() => {
            soundEngine.playUiClick();
            setPaused(true);
          }}
        >
          <Pause size={17} />
        </button>
      </div>

      {/* Lumi Floating Speech / Story Subtitle */}
      {showSubtitle && (
        <div className="lumi-subtitle" role="status" aria-live="polite">
          <span className="lumi-orb-dot" />
          <p>{lumiSubtitle}</p>
        </div>
      )}

      {/* Contextual Action Prompt (Repair Lumi / Shop / Note / Fork / Minecart) */}
      {repairPromptVisible ? (
        <div className="interact-banner lumi-repair-banner">
          <div>
            <strong>Lumi&apos;s light is cracked and fading...</strong>
            <span>Help mend the tiny spirit before venturing deeper.</span>
          </div>
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              soundEngine.unlock();
              gameBus.emit('game:repair-lumi');
            }}
          >
            Repair Lumi [E]
          </button>
        </div>
      ) : nearbyPrompt ? (
        <button
          type="button"
          className="interact-pill"
          onClick={() => {
            soundEngine.unlock();
            gameBus.emit('game:interact');
          }}
        >
          {nearbyPrompt}
        </button>
      ) : null}

      {/* Floating Toasts */}
      <div className="toast-stack" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast-item tone-${t.tone}`}>
            {t.text}
          </div>
        ))}
      </div>
    </div>
  );
}
