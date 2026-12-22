import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

export function HowToPlayDialog() {
  const open = useGameStore((s) => s.howToPlayOpen);
  const setHowToPlayOpen = useGameStore((s) => s.setHowToPlayOpen);

  return (
    <NativeDialog
      open={open}
      onClose={() => setHowToPlayOpen(false)}
      titleId="howto-dialog-title"
      className="howto-dialog"
    >
      <div className="dialog-header">
        <div>
          <span className="dialog-kicker">MINER&apos;S FIELD MANUAL</span>
          <h1 id="howto-dialog-title">How to Play Dig &amp; Dash</h1>
        </div>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            soundEngine.playUiClick();
            setHowToPlayOpen(false);
          }}
        >
          Close
        </button>
      </div>

      <div className="howto-grid">
        <section>
          <h2>Controls</h2>
          <ul className="control-list">
            <li>
              <kbd>A</kbd> / <kbd>D</kbd> or <kbd>←</kbd> <kbd>→</kbd> — Move left &amp; right
            </li>
            <li>
              <kbd>Space</kbd> / <kbd>W</kbd> — Jump over ledges &amp; crevices
            </li>
            <li>
              <kbd>Shift</kbd> — Sprint (drains stamina, recharges on rest)
            </li>
            <li>
              <kbd>Left Click</kbd> or <kbd>J</kbd> (Hold) — Dig rock seams (+coins &amp; streaks!)
            </li>
            <li>
              <kbd>E</kbd> — Repair Lumi, open shops, loot carts, read notes, inspect forks
            </li>
            <li>
              <kbd>1</kbd> / <kbd>2</kbd> / <kbd>3</kbd> — Pick Lumi&apos;s solution or free fallback
            </li>
            <li>
              <kbd>M</kbd> — Open full interactive 3D Parchment Map
            </li>
            <li>
              <kbd>F1</kbd>–<kbd>F4</kbd> — Demo jump directly to Soil, Bedrock, Magma, or Core
            </li>
          </ul>
        </section>

        <section>
          <h2>Survival &amp; Rewards</h2>
          <p>
            Start with <strong>1,000 coins</strong>. Every dig strike earns coins, and unbroken dig
            streaks multiply rewards up to <strong>3x</strong>! Break sparkling gem veins and loot
            checkpoint chests (<strong>1,000–10,000 coins</strong>) to fund tools and obstacle gear.
          </p>
          <p>
            When an obstacle strikes, health drains the longer you hesitate—pick one of Lumi&apos;s
            two options quickly, or use the slow, risky free route if short on coins.
          </p>
          <p>
            At <strong>1,000m</strong>, choose wisely between going home alive with your gold or
            opening the Hollow Crown.
          </p>
        </section>
      </div>
    </NativeDialog>
  );
}
