import { useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';

/**
 * Mobile & tablet controls:
 * - Left virtual thumbstick for smooth movement
 * - Right Dig, Jump, Sprint, and Use action buttons
 * - Gentle rotate-to-landscape prompt on portrait phones
 */
export function MobileControls() {
  const screen = useGameStore((s) => s.screen);
  const paused = useGameStore((s) => s.paused);
  const activeObstacle = useGameStore((s) => s.activeObstacle);
  const mapOpen = useGameStore((s) => s.mapOpen);
  const shopOpen = useGameStore((s) => s.shopOpen);

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isPortraitPhone, setIsPortraitPhone] = useState(false);
  const [stickX, setStickX] = useState(0);

  const stateRef = useRef({ moveX: 0, jump: false, sprint: false, dig: false, interact: false });
  const padOriginX = useRef<number | null>(null);

  useEffect(() => {
    const check = () => {
      const coarse =
        window.matchMedia('(pointer: coarse)').matches ||
        'ontouchstart' in window ||
        navigator.maxTouchPoints > 0;
      setIsTouchDevice(coarse);
      setIsPortraitPhone(coarse && window.innerHeight > window.innerWidth && window.innerWidth < 760);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  const emitState = () => {
    gameBus.emit('game:touch-input', { ...stateRef.current });
  };

  if (!isTouchDevice || screen !== 'playing' || paused || mapOpen || shopOpen || activeObstacle) {
    return null;
  }

  return (
    <>
      {isPortraitPhone && (
        <div className="rotate-prompt" role="status">
          <RotateCw size={22} />
          <span>Rotate phone to landscape for the best cave view</span>
        </div>
      )}

      <div className="mobile-controls" aria-label="Touch game controls">
        {/* Left Joystick */}
        <div
          className="joystick-zone"
          onPointerDown={(e) => {
            soundEngine.unlock();
            e.currentTarget.setPointerCapture(e.pointerId);
            padOriginX.current = e.clientX;
          }}
          onPointerMove={(e) => {
            if (padOriginX.current === null) return;
            const delta = Math.max(-44, Math.min(44, e.clientX - padOriginX.current));
            const norm = Math.abs(delta) < 6 ? 0 : delta / 44;
            setStickX(delta);
            stateRef.current.moveX = norm;
            emitState();
          }}
          onPointerUp={() => {
            padOriginX.current = null;
            setStickX(0);
            stateRef.current.moveX = 0;
            emitState();
          }}
          onPointerCancel={() => {
            padOriginX.current = null;
            setStickX(0);
            stateRef.current.moveX = 0;
            emitState();
          }}
        >
          <div className="joystick-base">
            <div className="joystick-knob" style={{ transform: `translateX(${stickX}px)` }} />
          </div>
        </div>

        {/* Right Action Cluster */}
        <div className="touch-actions">
          <button
            type="button"
            className="touch-btn touch-dig"
            onPointerDown={() => {
              soundEngine.unlock();
              stateRef.current.dig = true;
              emitState();
            }}
            onPointerUp={() => {
              stateRef.current.dig = false;
              emitState();
            }}
            onPointerCancel={() => {
              stateRef.current.dig = false;
              emitState();
            }}
          >
            DIG
          </button>
          <button
            type="button"
            className="touch-btn touch-jump"
            onPointerDown={() => {
              soundEngine.unlock();
              stateRef.current.jump = true;
              emitState();
            }}
            onPointerUp={() => {
              stateRef.current.jump = false;
              emitState();
            }}
            onPointerCancel={() => {
              stateRef.current.jump = false;
              emitState();
            }}
          >
            JUMP
          </button>
          <button
            type="button"
            className="touch-btn touch-sprint"
            onPointerDown={() => {
              soundEngine.unlock();
              stateRef.current.sprint = true;
              emitState();
            }}
            onPointerUp={() => {
              stateRef.current.sprint = false;
              emitState();
            }}
            onPointerCancel={() => {
              stateRef.current.sprint = false;
              emitState();
            }}
          >
            DASH
          </button>
          <button
            type="button"
            className="touch-btn touch-use"
            onPointerDown={() => {
              soundEngine.unlock();
              gameBus.emit('game:interact');
            }}
          >
            USE
          </button>
        </div>
      </div>
    </>
  );
}
