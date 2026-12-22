import { LAYERS, type LayerId } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

export function PauseDialog() {
  const paused = useGameStore((s) => s.paused);
  const screen = useGameStore((s) => s.screen);
  const setPaused = useGameStore((s) => s.setPaused);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);
  const setHowToPlayOpen = useGameStore((s) => s.setHowToPlayOpen);
  const resetRun = useGameStore((s) => s.resetRun);
  const setScreen = useGameStore((s) => s.setScreen);

  const open = paused && screen === 'playing';

  const jump = (layerId: LayerId) => {
    soundEngine.playUiClick();
    gameBus.emit('game:jump-layer', { layerId });
    setPaused(false);
  };

  return (
    <NativeDialog
      open={open}
      onClose={() => setPaused(false)}
      titleId="pause-dialog-title"
      className="pause-dialog"
    >
      <div className="dialog-header">
        <div>
          <span className="dialog-kicker">EXPEDITION PAUSED</span>
          <h1 id="pause-dialog-title">Catch Your Breath</h1>
        </div>
      </div>

      <div className="pause-actions">
        <button
          type="button"
          className="btn-primary"
          autoFocus
          onClick={() => {
            soundEngine.playUiClick();
            setPaused(false);
          }}
        >
          Resume Descent
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            soundEngine.playUiClick();
            setHowToPlayOpen(true);
          }}
        >
          How to Play
        </button>

        <button
          type="button"
          className="btn-secondary"
          onClick={() => {
            soundEngine.playUiClick();
            setSettingsOpen(true);
          }}
        >
          Audio &amp; Settings
        </button>

        <button
          type="button"
          className="btn-ghost"
          onClick={() => {
            soundEngine.playUiClick();
            resetRun();
            gameBus.emit('game:restart');
            setPaused(false);
            setScreen('title');
          }}
        >
          Quit to Title
        </button>
      </div>

      <div className="pause-demo-section">
        <span>Demo Layer Jump (Judges)</span>
        <div className="pause-demo-row">
          {LAYERS.map((l, idx) => (
            <button
              key={l.id}
              type="button"
              className="btn-chip"
              style={{ borderColor: l.palette.accent }}
              onClick={() => jump(l.id)}
            >
              F{idx + 1} {l.name}
            </button>
          ))}
        </div>
      </div>
    </NativeDialog>
  );
}
