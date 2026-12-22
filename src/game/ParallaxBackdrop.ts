import Phaser from 'phaser';
import { LAYERS, type LayerDef } from '../data';

interface AmbientMote {
  sprite: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

/**
 * Five-layer atmospheric parallax backdrop:
 *  Layer 0: Sky/cavern vertical gradient + depth fog glow
 *  Layer 1: Far distant jagged stalactite & cavern arches (0.12x scroll)
 *  Layer 2: Mid subterranean pillars, roots, magma vents & crystal spires (0.28x scroll)
 *  Layer 3: Soft depth-colored fog band + drifting dust/ember/spore motes (0.52x scroll)
 *  Layer 4: Pitch-dark foreground Limbo-inspired silhouettes framing the screen (1.28x scroll)
 */
export class ParallaxBackdrop {
  private readonly scene: Phaser.Scene;
  private readonly bgGrad: Phaser.GameObjects.Graphics;
  private readonly farLayer: Phaser.GameObjects.Graphics;
  private readonly midLayer: Phaser.GameObjects.Graphics;
  private readonly fogLayer: Phaser.GameObjects.Graphics;
  private readonly foreLayer: Phaser.GameObjects.Graphics;
  private readonly motes: AmbientMote[] = [];
  private activeLayerId = '';
  private lastCamX = -9999;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.bgGrad = scene.add.graphics().setScrollFactor(0).setDepth(-40);
    this.farLayer = scene.add.graphics().setScrollFactor(0).setDepth(-30);
    this.midLayer = scene.add.graphics().setScrollFactor(0).setDepth(-20);
    this.fogLayer = scene.add.graphics().setScrollFactor(0).setDepth(-10);
    this.foreLayer = scene.add.graphics().setScrollFactor(0).setDepth(35);

    // Floating dust / embers / crystal sparkles
    const w = scene.scale.width;
    const h = scene.scale.height;
    for (let i = 0; i < 42; i++) {
      const sprite = scene.add
        .image(Math.random() * w, Math.random() * h, 'particle_soft')
        .setScrollFactor(0)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setScale(0.25 + Math.random() * 0.55)
        .setDepth(26);
      this.motes.push({
        sprite,
        vx: -10 - Math.random() * 18,
        vy: -8 + Math.random() * 16,
        baseAlpha: 0.14 + Math.random() * 0.34,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  public update(dt: number, camX: number, layer: LayerDef): void {
    const w = this.scene.scale.width;
    const h = this.scene.scale.height;

    const layerChanged = this.activeLayerId !== layer.id;
    if (layerChanged) {
      this.activeLayerId = layer.id;
      this.redrawGradientAndFog(w, h, layer);
      const particleHex = Phaser.Display.Color.HexStringToColor(layer.palette.particle).color;
      for (const m of this.motes) {
        m.sprite.setTint(particleHex);
      }
    }

    if (layerChanged || Math.abs(camX - this.lastCamX) > 1.5) {
      this.lastCamX = camX;
      this.redrawParallaxSilhouettes(w, h, camX, layer);
    }

    // Drift motes
    const upwardBias = layer.id === 'magma' ? -28 : layer.id === 'crystal' ? -10 : 0;
    for (const m of this.motes) {
      m.phase += dt * 1.8;
      m.sprite.x += m.vx * dt;
      m.sprite.y += (m.vy + upwardBias) * dt;
      m.sprite.alpha = m.baseAlpha * (0.65 + Math.sin(m.phase) * 0.35);
      if (m.sprite.x < -20) m.sprite.x = w + 20;
      if (m.sprite.x > w + 20) m.sprite.x = -20;
      if (m.sprite.y < -20) m.sprite.y = h + 20;
      if (m.sprite.y > h + 20) m.sprite.y = -20;
    }
  }

  private redrawGradientAndFog(w: number, h: number, layer: LayerDef): void {
    const top = Phaser.Display.Color.HexStringToColor(layer.palette.skyTop).color;
    const bot = Phaser.Display.Color.HexStringToColor(layer.palette.skyBottom).color;
    const fog = Phaser.Display.Color.HexStringToColor(layer.palette.fog).color;
    const accent = Phaser.Display.Color.HexStringToColor(layer.palette.accent).color;

    this.bgGrad.clear();
    this.bgGrad.fillGradientStyle(top, top, bot, bot, 1);
    this.bgGrad.fillRect(0, 0, w, h);

    this.fogLayer.clear();
    this.fogLayer.fillGradientStyle(fog, fog, accent, accent, 0.04, 0.04, layer.palette.fogAlpha * 0.55, layer.palette.fogAlpha * 0.55);
    this.fogLayer.fillRect(0, h * 0.32, w, h * 0.68);
  }

  private redrawParallaxSilhouettes(w: number, h: number, camX: number, layer: LayerDef): void {
    const farColor = Phaser.Display.Color.HexStringToColor(layer.palette.rockDark).color;
    const midColor = Phaser.Display.Color.HexStringToColor(layer.palette.rockBase).color;
    const accentColor = Phaser.Display.Color.HexStringToColor(layer.palette.accent).color;
    const silColor = Phaser.Display.Color.HexStringToColor(layer.palette.silhouette).color;

    // Layer 1: Far distant vaulted cavern arches & stalactites (0.12x)
    this.farLayer.clear();
    this.farLayer.fillStyle(farColor, 0.72);
    const farSpan = 260;
    const farOffset = -((camX * 0.12) % farSpan);
    for (let x = farOffset - farSpan; x < w + farSpan; x += farSpan) {
      // Ceiling stalactite
      this.farLayer.fillTriangle(x, 0, x + 130, 0, x + 65, 110 + ((Math.abs(Math.floor(x)) * 13) % 55));
      // Distant rock ridge
      this.farLayer.fillTriangle(x + 20, h, x + 165, h - 190, x + 280, h);
    }

    // Layer 2: Mid pillars, hanging roots / crystal needles / lava vents (0.28x)
    this.midLayer.clear();
    const midSpan = 340;
    const midOffset = -((camX * 0.28) % midSpan);
    for (let x = midOffset - midSpan; x < w + midSpan; x += midSpan) {
      this.midLayer.fillStyle(midColor, 0.52);
      this.midLayer.fillRect(x + 40, 0, 38, h);
      this.midLayer.fillTriangle(x + 150, h, x + 215, h - 250, x + 290, h);

      // Layer-themed luminous accents in mid-ground
      if (layer.id === 'crystal') {
        this.midLayer.fillStyle(accentColor, 0.28);
        this.midLayer.fillTriangle(x + 185, h - 90, x + 205, h - 220, x + 228, h - 90);
      } else if (layer.id === 'magma') {
        this.midLayer.fillStyle(accentColor, 0.24);
        this.midLayer.fillRect(x + 54, h - 260, 8, 260);
      } else if (layer.id === 'soil') {
        this.midLayer.lineStyle(3, accentColor, 0.18);
        this.midLayer.lineBetween(x + 110, 0, x + 98, 165);
        this.midLayer.lineBetween(x + 124, 0, x + 132, 130);
      } else {
        this.midLayer.fillStyle(accentColor, 0.16);
        this.midLayer.fillCircle(x + 210, h - 180, 18);
      }
    }

    // Layer 4: Foreground Limbo-style dark silhouettes framing top & bottom edges (1.28x)
    this.foreLayer.clear();
    this.foreLayer.fillStyle(silColor, 0.92);
    const foreSpan = 460;
    const foreOffset = -((camX * 1.28) % foreSpan);
    for (let x = foreOffset - foreSpan; x < w + foreSpan; x += foreSpan) {
      // Top foreground rocky overhang silhouette
      this.foreLayer.fillTriangle(x, 0, x + 155, 0, x + 70, 56);
      // Bottom foreground jagged rock silhouette
      this.foreLayer.fillTriangle(x + 210, h, x + 290, h - 54, x + 390, h);
    }
  }

  public resize(): void {
    const layer = LAYERS.find((l) => l.id === this.activeLayerId) ?? LAYERS[0];
    this.redrawGradientAndFog(this.scene.scale.width, this.scene.scale.height, layer);
    this.lastCamX = -9999;
  }
}
