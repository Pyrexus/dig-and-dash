import { lazy, Suspense } from 'react';
import { PhaserHost } from './game/PhaserHost';
import { useGameStore } from './state/gameStore';
import { EndingScreen } from './ui/EndingScreen';
import { FinaleOverlay } from './ui/FinaleOverlay';
import { ForkDialog } from './ui/ForkDialog';
import { HowToPlayDialog } from './ui/HowToPlayDialog';
import { HudOverlay } from './ui/HudOverlay';
import { MobileControls } from './ui/MobileControls';
import { NoteDialog } from './ui/NoteDialog';
import { ObstacleChoiceOverlay } from './ui/ObstacleChoiceOverlay';
import { PauseDialog } from './ui/PauseDialog';
import { SettingsDialog } from './ui/SettingsDialog';
import { ShopDialog } from './ui/ShopDialog';
import { TitleScreen } from './ui/TitleScreen';

// Lazy-load 3D Three.js parchment map scenes so they mount on demand & dispose completely afterwards
const IntroCinematic3D = lazy(() => import('./cinematic/IntroCinematic3D'));
const ParchmentMapModal = lazy(() => import('./cinematic/ParchmentMapModal'));

export function App() {
  const screen = useGameStore((s) => s.screen);
  const mapOpen = useGameStore((s) => s.mapOpen);
  const setScreen = useGameStore((s) => s.setScreen);
  const showLumiLine = useGameStore((s) => s.showLumiLine);

  const handleIntroComplete = () => {
    setScreen('playing');
    showLumiLine(
      'Something small is shimmering just ahead by the cave entrance... walk right [D] to check!',
      5200,
      'cracked',
    );
  };

  return (
    <div className="app-viewport">
      {/* Persistent 2D Phaser 4 Canvas */}
      <PhaserHost />

      {/* Title Screen */}
      <TitleScreen />

      {/* 3D Unrolling Parchment Map Intro Cinematic (lazy-loaded & unmounted on finish) */}
      {screen === 'intro' && (
        <Suspense
          fallback={
            <div className="cinematic-loading">
              <span>Unrolling the Emberfall Parchment...</span>
            </div>
          }
        >
          <IntroCinematic3D onComplete={handleIntroComplete} />
        </Suspense>
      )}

      {/* Active Gameplay HUD & Interactive Overlays */}
      {screen === 'playing' && (
        <>
          <HudOverlay />
          <ObstacleChoiceOverlay />
          <FinaleOverlay />
          <MobileControls />
        </>
      )}

      {/* Full Interactive 3D Parchment Map (lazy-loaded & disposed on close) */}
      {screen === 'playing' && mapOpen && (
        <Suspense
          fallback={
            <div className="cinematic-loading">
              <span>Opening Parchment Chart...</span>
            </div>
          }
        >
          <ParchmentMapModal />
        </Suspense>
      )}

      {/* Native <dialog> Modals */}
      <ShopDialog />
      <ForkDialog />
      <NoteDialog />
      <PauseDialog />
      <HowToPlayDialog />
      <SettingsDialog />

      {/* Both Endings & Death/Respawn */}
      <EndingScreen />
    </div>
  );
}

export default App;
