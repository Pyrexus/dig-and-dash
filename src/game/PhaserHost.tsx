import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { CaveScene } from './CaveScene';
import { useGameStore } from '../state/gameStore';

export function PhaserHost() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<Phaser.Game | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || gameRef.current) return;

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: el,
      width: el.clientWidth || window.innerWidth,
      height: el.clientHeight || window.innerHeight,
      backgroundColor: '#080c12',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.CENTER_BOTH,
      },
      physics: {
        default: 'arcade',
        arcade: {
          gravity: { x: 0, y: 0 },
          debug: false,
        },
      },
      scene: [CaveScene],
    };

    const game = new Phaser.Game(config);
    gameRef.current = game;

    // Auto-pause when tab is hidden
    const onVisibility = () => {
      const store = useGameStore.getState();
      if (document.hidden && store.screen === 'playing' && !store.paused) {
        store.setPaused(true);
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      game.destroy(true);
      gameRef.current = null;
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="phaser-canvas-host"
      aria-label="Dig and Dash subterranean game world"
    />
  );
}
