import { useEffect, useRef } from 'react';
import { LAYERS, OBSTACLES } from '../data';
import { soundEngine } from '../audio/soundEngine';
import { useGameStore } from '../state/gameStore';

/**
 * Rotating circular parchment minimap in the top-left corner:
 * rotates gently with Bram's heading, reveals cave terrain as segments are explored,
 * marks checkpoints and obstacles, and clicks open into the full 3D parchment map.
 */
export function RotatingMinimap() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const depth = useGameStore((s) => s.depth);
  const worldX = useGameStore((s) => s.worldX);
  const playerHeading = useGameStore((s) => s.playerHeading);
  const exploredSegments = useGameStore((s) => s.exploredSegments);
  const checkpoints = useGameStore((s) => s.checkpoints);
  const setMapOpen = useGameStore((s) => s.setMapOpen);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 104;
    const r = size / 2;
    ctx.clearRect(0, 0, size, size);

    ctx.save();
    // Circular parchment clip
    ctx.beginPath();
    ctx.arc(r, r, r - 3, 0, Math.PI * 2);
    ctx.clip();

    const grad = ctx.createRadialGradient(r, r, 6, r, r, r);
    grad.addColorStop(0, '#c89d6b');
    grad.addColorStop(0.75, '#8c6137');
    grad.addColorStop(1, '#4c2f18');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle rotation responding to Bram's heading & depth
    ctx.translate(r, r);
    const rot = (playerHeading >= 0 ? -0.18 : 0.18) + (depth / 1000) * 0.35;
    ctx.rotate(rot);

    // Draw cave line centered on Bram
    const scale = 0.045;
    ctx.strokeStyle = 'rgba(42, 22, 10, 0.35)';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-worldX * scale, 0);
    ctx.lineTo((17600 - worldX) * scale, 0);
    ctx.stroke();

    // Draw explored segments brightly
    ctx.strokeStyle = '#3a1a08';
    ctx.lineWidth = 7;
    for (const seg of exploredSegments) {
      const sx = (seg * 100 - worldX) * scale;
      if (sx < -60 || sx > 60) continue;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 100 * scale + 1, 0);
      ctx.stroke();
    }

    // Checkpoints (gold dots)
    for (const cp of checkpoints) {
      const cx = (cp.worldX - worldX) * scale;
      if (Math.abs(cx) > 54) continue;
      ctx.fillStyle = cp.opened ? '#86efac' : '#fde047';
      ctx.beginPath();
      ctx.arc(cx, 0, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Obstacles (crimson triangles)
    for (const obs of OBSTACLES) {
      const ox = (obs.worldX - worldX) * scale;
      if (Math.abs(ox) > 54) continue;
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(ox, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Layer color ring ticks
    const layer = LAYERS.find((l) => depth >= l.depthStart && depth <= l.depthEnd) ?? LAYERS[0];
    ctx.strokeStyle = layer.palette.accent;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, r - 6, -Math.PI * 0.7, Math.PI * 0.25);
    ctx.stroke();

    // Bram center dot
    ctx.fillStyle = '#5ef2ff';
    ctx.strokeStyle = '#091018';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }, [depth, worldX, playerHeading, exploredSegments, checkpoints]);

  return (
    <button
      type="button"
      className="minimap-btn"
      onClick={() => {
        soundEngine.unlock();
        soundEngine.playUiClick();
        setMapOpen(true);
      }}
      title="Open Full 3D Parchment Map (M)"
      aria-label={`Open full parchment map. Depth ${depth} meters`}
    >
      <canvas ref={canvasRef} width={104} height={104} />
      <span className="minimap-compass-n">N</span>
      <span className="minimap-key">MAP [M]</span>
    </button>
  );
}
