import * as THREE from 'three';
import { LAYERS, OBSTACLES } from '../data';

/**
 * Procedurally paints a rich coffee-brown parchment map texture onto an HTML5 Canvas
 * with scorched borders, compass rose, Mount Veyra contour lines, subterranean depth shafts,
 * and Bram's live explored progress.
 */
export function createParchmentTexture(
  exploredSegments: number[],
  currentDepth: number,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return new THREE.CanvasTexture(canvas);
  }

  // Coffee-brown parchment base gradient
  const baseGrad = ctx.createRadialGradient(512, 320, 60, 512, 320, 560);
  baseGrad.addColorStop(0, '#cfa97a');
  baseGrad.addColorStop(0.55, '#a87d4e');
  baseGrad.addColorStop(0.88, '#7a5230');
  baseGrad.addColorStop(1, '#4c2e19');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle parchment grain & coffee-stain rings
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * canvas.width;
    const y = Math.random() * canvas.height;
    const r = 1 + Math.random() * 2.5;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(65,36,15,0.08)' : 'rgba(255,236,204,0.06)';
    ctx.fillRect(x, y, r, r);
  }
  ctx.strokeStyle = 'rgba(72, 40, 16, 0.14)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(820, 140, 74, 0, Math.PI * 2);
  ctx.stroke();

  // Ornate inked map frame
  ctx.strokeStyle = '#3a2110';
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, canvas.width - 48, canvas.height - 48);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(34, 34, canvas.width - 68, canvas.height - 68);

  // Title banner
  ctx.fillStyle = '#2d180a';
  ctx.font = '700 30px Cinzel, Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MOUNT VEYRA — THE HOLLOW CROWN', 512, 78);
  ctx.font = 'italic 15px Georgia, serif';
  ctx.fillStyle = '#4a2914';
  ctx.fillText('Charted from the Soot Hollows of Emberfall · Depth 0m to 1,000m', 512, 102);

  // Compass rose (top-left)
  ctx.save();
  ctx.translate(116, 130);
  ctx.strokeStyle = '#3a2110';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 34, 0, Math.PI * 2);
  ctx.stroke();
  for (let a = 0; a < 8; a++) {
    ctx.rotate(Math.PI / 4);
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.lineTo(5, -6);
    ctx.lineTo(0, 0);
    ctx.lineTo(-5, -6);
    ctx.closePath();
    ctx.fillStyle = a % 2 === 0 ? '#3a2110' : '#7b4d27';
    ctx.fill();
  }
  ctx.restore();

  // Draw Emberfall village sketch & Mount Veyra silhouette on left
  ctx.strokeStyle = '#3c2211';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(74, 310);
  ctx.lineTo(140, 215);
  ctx.lineTo(195, 255);
  ctx.lineTo(250, 175);
  ctx.lineTo(315, 285);
  ctx.stroke();

  // Cave mouth inked emblem
  ctx.fillStyle = '#1b0f08';
  ctx.beginPath();
  ctx.arc(248, 282, 22, Math.PI, 0);
  ctx.lineTo(270, 298);
  ctx.lineTo(226, 298);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#2d180a';
  ctx.font = '700 13px Cinzel, serif';
  ctx.textAlign = 'center';
  ctx.fillText('EMBERFALL', 118, 336);
  ctx.fillText('CAVE MOUTH', 248, 322);

  // Subterranean winding descent chart across 4 layers
  const pathPoints = [
    { x: 248, y: 298, depth: 0 },
    { x: 350, y: 345, depth: 120 },
    { x: 465, y: 375, depth: 250 },
    { x: 585, y: 405, depth: 400 },
    { x: 695, y: 448, depth: 560 },
    { x: 785, y: 486, depth: 740 },
    { x: 878, y: 525, depth: 920 },
    { x: 920, y: 552, depth: 1000 },
  ];

  // Unexplored dotted cartographer rumor path
  ctx.save();
  ctx.setLineDash([7, 7]);
  ctx.strokeStyle = 'rgba(58, 33, 16, 0.42)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  pathPoints.forEach((pt, idx) => {
    if (idx === 0) ctx.moveTo(pt.x, pt.y);
    else ctx.lineTo(pt.x, pt.y);
  });
  ctx.stroke();
  ctx.restore();

  // Explored glowing golden-ink path up to max explored segment
  const maxSeg = exploredSegments.length ? Math.max(...exploredSegments) : 0;
  const exploredDepth = Math.min(1000, Math.round((maxSeg / 176) * 1000));

  ctx.strokeStyle = '#621d0e';
  ctx.lineWidth = 5;
  ctx.beginPath();
  let started = false;
  for (let i = 0; i < pathPoints.length - 1; i++) {
    const a = pathPoints[i];
    const b = pathPoints[i + 1];
    if (exploredDepth >= a.depth) {
      if (!started) {
        ctx.moveTo(a.x, a.y);
        started = true;
      }
      if (exploredDepth >= b.depth) {
        ctx.lineTo(b.x, b.y);
      } else {
        const frac = (exploredDepth - a.depth) / Math.max(1, b.depth - a.depth);
        ctx.lineTo(a.x + (b.x - a.x) * frac, a.y + (b.y - a.y) * frac);
      }
    }
  }
  ctx.stroke();

  // Layer labels & obstacle skulls / markers along the route
  const interpAtDepth = (d: number) => {
    for (let i = 0; i < pathPoints.length - 1; i++) {
      const a = pathPoints[i];
      const b = pathPoints[i + 1];
      if (d >= a.depth && d <= b.depth) {
        const f = (d - a.depth) / Math.max(1, b.depth - a.depth);
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
    }
    return pathPoints[pathPoints.length - 1];
  };

  LAYERS.forEach((layer) => {
    const midD = (layer.depthStart + layer.depthEnd) / 2;
    const pos = interpAtDepth(midD);
    ctx.fillStyle = '#2d180a';
    ctx.font = '700 13px Space Grotesk, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(layer.name.toUpperCase(), pos.x, pos.y - 34);
    ctx.font = '11px JetBrains Mono, monospace';
    ctx.fillStyle = '#5c3417';
    ctx.fillText(`${layer.depthStart}m – ${layer.depthEnd}m`, pos.x, pos.y - 19);
  });

  OBSTACLES.forEach((obs) => {
    const pos = interpAtDepth(obs.depth);
    const revealed = obs.depth <= exploredDepth + 80;
    ctx.fillStyle = revealed ? '#8b1e16' : 'rgba(58,33,16,0.35)';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
    ctx.fill();
  });

  // Hollow Crown seal at 1000m
  const crownPos = pathPoints[pathPoints.length - 1];
  ctx.fillStyle = '#f59e0b';
  ctx.strokeStyle = '#3a2110';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(crownPos.x, crownPos.y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#2d180a';
  ctx.font = '700 13px Cinzel, serif';
  ctx.fillText('HOLLOW CROWN', crownPos.x - 18, crownPos.y + 30);

  // Bram's live glowing marker
  const bramPos = interpAtDepth(currentDepth);
  ctx.fillStyle = '#22d3ee';
  ctx.strokeStyle = '#0c1520';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(bramPos.x, bramPos.y, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}
