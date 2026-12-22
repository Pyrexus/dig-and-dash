import { Compass, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { NativeDialog } from './NativeDialog';

export function ForkDialog() {
  const activeFork = useGameStore((s) => s.activeFork);
  const forkResult = useGameStore((s) => s.forkResult);
  const patchState = useGameStore((s) => s.patchState);

  const close = () => {
    soundEngine.playUiClick();
    patchState({ activeFork: null, forkResult: null });
  };

  return (
    <NativeDialog
      open={Boolean(activeFork)}
      onClose={close}
      titleId="fork-dialog-title"
      className="fork-dialog"
    >
      {activeFork && (
        <>
          <div className="dialog-header">
            <div>
              <span className="dialog-kicker">CROSSROADS · {activeFork.depth}m DEPTH</span>
              <h1 id="fork-dialog-title">The Tunnel Splits Ahead</h1>
            </div>
          </div>

          {!forkResult ? (
            <>
              <div className="lumi-speech-card">
                <div className="lumi-avatar" aria-hidden="true">
                  <span className="lumi-avatar-eyes" />
                </div>
                <div>
                  <strong>Lumi&apos;s Instinct</strong>
                  <p>&ldquo;{activeFork.lumiLine}&rdquo;</p>
                </div>
              </div>

              <div className="fork-branch-list">
                {activeFork.branches.map((branch) => {
                  const isRec = branch.id === activeFork.lumiRecommended;
                  return (
                    <button
                      key={branch.id}
                      type="button"
                      className={`fork-branch-btn ${isRec ? 'is-recommended' : ''}`}
                      onClick={() => {
                        soundEngine.unlock();
                        soundEngine.playUiClick();
                        gameBus.emit('game:fork-choice', {
                          forkId: activeFork.id,
                          branchId: branch.id,
                        });
                      }}
                    >
                      <div className="fork-branch-title">
                        <Compass size={16} />
                        <span>{branch.label}</span>
                        {isRec && (
                          <span className="rec-pill">
                            <Sparkles size={12} /> Lumi Recommends
                          </span>
                        )}
                      </div>
                      <span className="fork-branch-sub">
                        {isRec
                          ? 'Trust Lumi and take this tunnel'
                          : 'Ignore Lumi and gamble on this path'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <div className={`fork-result-box outcome-${forkResult.outcome}`}>
              <h2>{forkResult.title}</h2>
              <p>{forkResult.text}</p>
              {forkResult.coinsDelta > 0 && (
                <div className="fork-loot">+{forkResult.coinsDelta.toLocaleString()} coins found!</div>
              )}
              <button type="button" className="btn-primary" autoFocus onClick={close}>
                Continue Deeper
              </button>
            </div>
          )}
        </>
      )}
    </NativeDialog>
  );
}
