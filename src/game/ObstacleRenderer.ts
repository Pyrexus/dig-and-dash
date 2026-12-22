import Phaser from 'phaser';
import { OBSTACLES, type ObstacleDef } from '../data';
import { soundEngine } from '../audio/soundEngine';

interface ObstacleVisual {
  def: ObstacleDef;
  container: Phaser.GameObjects.Container;
  cleared: boolean;
  actors: Phaser.GameObjects.GameObject[];
}

/**
 * Renders interactive set-piece obstacles in the 2D Phaser world and plays
 * bespoke animated resolutions when the player selects an option or fallback.
 */
export class ObstacleRenderer {
  private readonly scene: Phaser.Scene;
  private readonly groundY: number;
  private readonly visuals = new Map<string, ObstacleVisual>();
  private readonly fxGraphics: Phaser.GameObjects.Graphics;
  private time = 0;

  constructor(scene: Phaser.Scene, groundY: number) {
    this.scene = scene;
    this.groundY = groundY;
    this.fxGraphics = scene.add.graphics().setDepth(28);
    this.buildAll();
  }

  private buildAll(): void {
    for (const def of OBSTACLES) {
      const container = this.scene.add.container(def.worldX, this.groundY).setDepth(14);
      const actors: Phaser.GameObjects.GameObject[] = [];

      if (def.id === 'swamp') {
        const pool = this.scene.add.rectangle(0, 6, 220, 32, 0x1a3023, 0.96).setStrokeStyle(2, 0x52c47c, 0.6);
        const glow = this.scene.add.image(0, -10, 'glow_radial').setTint(0x4ade80).setScale(1.1, 0.45).setAlpha(0.28).setBlendMode(Phaser.BlendModes.ADD);
        container.add([glow, pool]);
        for (let i = -3; i <= 3; i++) {
          const bub = this.scene.add.circle(i * 28, -4, 4 + (Math.abs(i) % 3) * 2, 0x73e29a, 0.72);
          container.add(bub);
          actors.push(bub);
        }
      } else if (def.id === 'bats') {
        for (let i = 0; i < 11; i++) {
          const b = this.scene.add.image(-60 + (i % 5) * 32, -165 + Math.floor(i / 5) * 42, 'bat').setScale(0.95 + (i % 3) * 0.16);
          container.add(b);
          actors.push(b);
        }
      } else if (def.id === 'spiders') {
        const web = this.scene.add.graphics();
        web.lineStyle(2, 0xc7e6ff, 0.55);
        for (let i = -90; i <= 90; i += 30) {
          web.lineBetween(i, -340, i * 0.5, 0);
        }
        for (let y = -280; y <= -40; y += 50) {
          web.lineBetween(-90, y, 90, y);
        }
        container.add(web);
        for (let i = 0; i < 4; i++) {
          const sp = this.scene.add.circle(-55 + i * 38, -210 + (i % 2) * 55, 13, 0x101828, 1).setStrokeStyle(2, 0x67e8f9, 0.8);
          container.add(sp);
          actors.push(sp);
        }
      } else if (def.id === 'flooded') {
        const water = this.scene.add.rectangle(0, -110, 260, 235, 0x16537e, 0.56).setStrokeStyle(2, 0x67e8f9, 0.75);
        container.add(water);
        for (let i = 0; i < 10; i++) {
          const bub = this.scene.add.circle(-95 + i * 21, -20 - (i * 23) % 180, 4 + (i % 3), 0xbae6fd, 0.7);
          container.add(bub);
          actors.push(bub);
        }
      } else if (def.id === 'cavein') {
        for (let i = 0; i < 9; i++) {
          const boulder = this.scene.add
            .polygon(
              -55 + (i % 3) * 48,
              -28 - Math.floor(i / 3) * 44,
              [0, -24, 24, -14, 28, 16, 4, 26, -24, 18, -26, -12],
              0x3d2825,
              1,
            )
            .setStrokeStyle(2, 0xff7b42, 0.55);
          container.add(boulder);
          actors.push(boulder);
        }
      } else if (def.id === 'gas') {
        for (let i = 0; i < 9; i++) {
          const cloud = this.scene.add
            .image(-70 + i * 18, -50 - (i % 3) * 48, 'glow_radial')
            .setTint(0xa3e635)
            .setScale(0.7 + (i % 3) * 0.25)
            .setAlpha(0.55)
            .setBlendMode(Phaser.BlendModes.ADD);
          container.add(cloud);
          actors.push(cloud);
        }
      } else if (def.id === 'magma_river') {
        const lava = this.scene.add.rectangle(0, -10, 260, 62, 0xff4d1a, 0.92).setStrokeStyle(3, 0xffd166, 0.85);
        const lavaGlow = this.scene.add.image(0, -55, 'glow_radial').setTint(0xff6b2b).setScale(1.8, 0.75).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD);
        container.add([lavaGlow, lava]);
        for (let i = 0; i < 8; i++) {
          const spark = this.scene.add.circle(-95 + i * 28, -32, 4, 0xffe066, 0.9);
          container.add(spark);
          actors.push(spark);
        }
      } else if (def.id === 'guardian') {
        // Towering amethyst & granite Stone Guardian
        const body = this.scene.add.rectangle(0, -125, 118, 220, 0x22163b, 1).setStrokeStyle(3, 0x7df9ff, 0.8);
        const head = this.scene.add.rectangle(0, -255, 76, 62, 0x2c1b4d, 1).setStrokeStyle(2, 0xc084fc, 0.9);
        const eyeL = this.scene.add.circle(-16, -255, 8, 0x5ef2ff, 1);
        const eyeR = this.scene.add.circle(16, -255, 8, 0x5ef2ff, 1);
        const core = this.scene.add.image(0, -135, 'glow_radial').setTint(0x5ef2ff).setScale(0.85).setAlpha(0.75).setBlendMode(Phaser.BlendModes.ADD);
        container.add([body, head, core, eyeL, eyeR]);
        actors.push(body, head, core, eyeL, eyeR);
      }

      // Danger beacon text above obstacle
      const label = this.scene.add
        .text(0, -295, `▲ ${def.name.toUpperCase()}`, {
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: '12px',
          fontStyle: '700',
          color: '#ffd699',
          backgroundColor: 'rgba(10, 14, 22, 0.72)',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5);
      container.add(label);

      this.visuals.set(def.id, { def, container, cleared: false, actors });
    }
  }

  public update(dt: number): void {
    this.time += dt;
    for (const vis of this.visuals.values()) {
      if (vis.cleared) continue;

      if (vis.def.id === 'bats') {
        vis.actors.forEach((a, idx) => {
          const img = a as Phaser.GameObjects.Image;
          img.x = Math.cos(this.time * 3.4 + idx) * 72;
          img.y = -155 + Math.sin(this.time * 4.8 + idx * 0.9) * 52;
        });
      } else if (vis.def.id === 'spiders') {
        vis.actors.forEach((a, idx) => {
          const c = a as Phaser.GameObjects.Arc;
          c.y = -170 + Math.sin(this.time * 2.3 + idx * 1.4) * 48;
        });
      } else if (vis.def.id === 'swamp' || vis.def.id === 'flooded') {
        vis.actors.forEach((a, idx) => {
          const c = a as Phaser.GameObjects.Arc;
          c.y -= dt * (28 + (idx % 3) * 14);
          if (c.y < (vis.def.id === 'swamp' ? -30 : -215)) {
            c.y = -4;
          }
        });
      } else if (vis.def.id === 'gas') {
        vis.actors.forEach((a, idx) => {
          const img = a as Phaser.GameObjects.Image;
          img.y = -65 - (idx % 3) * 44 + Math.sin(this.time * 1.8 + idx) * 14;
          img.alpha = 0.38 + Math.sin(this.time * 2.2 + idx) * 0.2;
        });
      } else if (vis.def.id === 'magma_river') {
        vis.actors.forEach((a, idx) => {
          const c = a as Phaser.GameObjects.Arc;
          c.y -= dt * (45 + (idx % 4) * 15);
          if (c.y < -150) c.y = -16;
        });
      } else if (vis.def.id === 'guardian') {
        vis.container.y = this.groundY + Math.sin(this.time * 2.1) * 4;
      }
    }
  }

  public isCleared(id: string): boolean {
    return this.visuals.get(id)?.cleared ?? true;
  }

  public markClearedSilent(id: string): void {
    const vis = this.visuals.get(id);
    if (!vis) return;
    vis.cleared = true;
    vis.container.setVisible(false);
  }

  public resetAll(): void {
    for (const vis of this.visuals.values()) {
      vis.cleared = false;
      vis.container.setVisible(true);
      vis.container.setAlpha(1);
      vis.container.setScale(1);
    }
  }

  /**
   * Plays a punchy, memorable resolution animation right in the Phaser world!
   */
  public playResolutionAnimation(
    obstacleId: string,
    animationType: string,
    bramX: number,
    bramY: number,
    onDone: () => void,
  ): void {
    const vis = this.visuals.get(obstacleId);
    if (!vis) {
      onDone();
      return;
    }

    soundEngine.playObstacleAction(animationType);
    const targetX = vis.def.worldX;
    const targetY = this.groundY - 105;

    // Dramatic beam/effect drawing over 900ms
    const fxTimer = this.scene.time.addEvent({
      delay: 32,
      repeat: 26,
      callback: () => {
        this.fxGraphics.clear();
        if (animationType === 'flamethrower') {
          this.fxGraphics.fillStyle(0xff6b2b, 0.78);
          this.fxGraphics.fillTriangle(bramX + 20, bramY - 8, targetX + 120, targetY - 80, targetX + 120, targetY + 40);
          this.fxGraphics.fillStyle(0xffe066, 0.85);
          this.fxGraphics.fillTriangle(bramX + 24, bramY - 8, targetX + 65, targetY - 40, targetX + 65, targetY + 15);
        } else if (animationType === 'shotgun') {
          this.fxGraphics.lineStyle(4, 0xffef9f, 0.9);
          for (let i = 0; i < 7; i++) {
            const spread = -55 + i * 18 + (Math.random() - 0.5) * 14;
            this.fxGraphics.lineBetween(bramX + 22, bramY - 8, targetX + 110, targetY + spread);
          }
        } else if (animationType === 'lightning' || animationType === 'prism' || animationType === 'resonance') {
          const color = animationType === 'prism' ? 0xf0abfc : 0x5ef2ff;
          this.fxGraphics.lineStyle(6, color, 0.92);
          this.fxGraphics.beginPath();
          this.fxGraphics.moveTo(bramX + 16, bramY - 22);
          for (let s = 1; s <= 5; s++) {
            const px = Phaser.Math.Linear(bramX + 16, targetX + 40, s / 5);
            const py = Phaser.Math.Linear(bramY - 22, targetY, s / 5) + (Math.random() - 0.5) * 34;
            this.fxGraphics.lineTo(px, py);
          }
          this.fxGraphics.strokePath();
        } else if (animationType === 'icebridge' || animationType === 'zipline' || animationType === 'grapple' || animationType === 'winch') {
          const color = animationType === 'icebridge' ? 0x7dd3fc : 0xfacc15;
          this.fxGraphics.lineStyle(5, color, 0.92);
          this.fxGraphics.lineBetween(bramX + 10, bramY - 12, targetX + 140, targetY - 50);
        } else if (animationType === 'acid' || animationType === 'wind' || animationType === 'mask') {
          const color = animationType === 'acid' ? 0x84cc16 : 0x38bdf8;
          this.fxGraphics.fillStyle(color, 0.48);
          this.fxGraphics.fillCircle(targetX + (Math.random() - 0.5) * 90, targetY + (Math.random() - 0.5) * 50, 36 + Math.random() * 26);
        } else {
          // Explosion / fallback dust burst
          this.fxGraphics.fillStyle(0xff9f43, 0.65);
          this.fxGraphics.fillCircle(targetX, targetY, 50 + Math.random() * 45);
        }
      },
    });

    // Shake camera & dissolve obstacle cleanly
    this.scene.cameras.main.shake(520, 0.008);
    this.scene.tweens.add({
      targets: vis.container,
      alpha: 0,
      scaleY: 0.25,
      y: this.groundY + 35,
      duration: 950,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        fxTimer.remove(false);
        this.fxGraphics.clear();
        vis.cleared = true;
        vis.container.setVisible(false);
        onDone();
      },
    });
  }
}
