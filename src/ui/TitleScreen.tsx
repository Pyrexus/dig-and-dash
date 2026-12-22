import { BookOpen, Play, Settings, Sparkles } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';

export function TitleScreen() {
  const screen = useGameStore((s) => s.screen);
  const resetRun = useGameStore((s) => s.resetRun);
  const setScreen = useGameStore((s) => s.setScreen);
  const setHowToPlayOpen = useGameStore((s) => s.setHowToPlayOpen);
  const setSettingsOpen = useGameStore((s) => s.setSettingsOpen);

  if (screen !== 'title') return null;

  const startNewGame = (skipIntro: boolean) => {
    soundEngine.unlock();
    soundEngine.playLumiChime();
    resetRun();
    gameBus.emit('game:restart');
    setScreen(skipIntro ? 'playing' : 'intro');
  };

  return (
    <main className="title-screen">
      <div className="title-atmosphere" aria-hidden="true">
        <div className="title-lumi-wisp" />
        <div className="title-fog" />
        <div className="title-silhouettes" />
      </div>

      <section className="title-content">
        <span className="title-badge">
          <Sparkles size={13} /> AN AI-POWERED SUBTERRANEAN SURVIVAL TALE
        </span>
        <h1 className="title-logo">DIG &amp; DASH</h1>
        <p className="title-tagline">
          Descend 1,000 meters beneath Emberfall with Bram &amp; Lumi. Dig for gold, outwit eight
          ancient hazards, and decide what the Hollow Crown is truly worth.
        </p>

        <div className="title-menu">
          <button
            type="button"
            className="btn-primary btn-lg"
            onClick={() => startNewGame(false)}
          >
            <Play size={18} /> New Game
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={() => startNewGame(true)}
          >
            Quick Descent (Skip Intro)
          </button>

          <div className="title-secondary-row">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                setHowToPlayOpen(true);
              }}
            >
              <BookOpen size={16} /> How to Play
            </button>

            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                setSettingsOpen(true);
              }}
            >
              <Settings size={16} /> Settings
            </button>
          </div>
        </div>

        <p className="title-footnote">
          Desktop: A/D Move · Space Jump · Shift Sprint · Click/J Dig · E Use · 1/2/3 Choose · M
          Map · F1–F4 Demo Jump
        </p>
      </section>
    </main>
  );
}
