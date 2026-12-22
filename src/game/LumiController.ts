import Phaser from 'phaser';
import { getLayerForX } from '../data';
import { useGameStore } from '../state/gameStore';

type LumiBehavior =
  | 'waiting_cracked'
  | 'trailing_distant'
  | 'shoulder_perch'
  | 'scout_ahead'
  | 'peek_tunnel'
  | 'hide_scared'
  | 'celebrate';

/**
 * Autonomous, expressive steering for Lumi so the little ghost feels alive:
 * perches on Bram's shoulder, darts ahead to illuminate dark tunnels, hides behind
 * Bram when rocks fall or monsters ambush, and spins joyfully over treasure.
 */
export class LumiController {
  public readonly sprite: Phaser.GameObjects.Image;
  public readonly glowOuter: Phaser.GameObjects.Image;
  public readonly glowInner: Phaser.GameObjects.Image;
  private readonly crackGraphics: Phaser.GameObjects.Graphics;

  private behavior: LumiBehavior = 'waiting_cracked';
  private behaviorTimer = 0;
  private bobPhase = 0;
  private celebrateUntil = 0;
  private scaredUntil = 0;
  private targetX = 460;
  private targetY = 400;

  constructor(scene: Phaser.Scene, startX: number, startY: number) {
    this.glowOuter = scene.add
      .image(startX, startY, 'glow_radial')
      .setScale(2.15)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(18);

    this.glowInner = scene.add
      .image(startX, startY, 'glow_radial')
      .setScale(0.95)
      .setAlpha(0.55)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(19);

    this.sprite = scene.add.image(startX, startY, 'lumi').setDepth(21);
    this.crackGraphics = scene.add.graphics().setDepth(22);
    this.targetX = startX;
    this.targetY = startY;
  }

  public triggerCelebrate(durationMs = 2400): void {
    this.celebrateUntil = Date.now() + durationMs;
  }

  public triggerScared(durationMs = 2600): void {
    this.scaredUntil = Date.now() + durationMs;
  }

  public teleportNear(x: number, y: number): void {
    this.sprite.setPosition(x + 48, y - 48);
    this.glowOuter.setPosition(x + 48, y - 48);
    this.glowInner.setPosition(x + 48, y - 48);
  }

  public update(
    dt: number,
    playerX: number,
    playerY: number,
    facingDir: number,
    lightFlickerFactor: number,
  ): void {
    const state = useGameStore.getState();
    const now = Date.now();
    this.bobPhase += dt * 3.1;

    // Select organic behavior mode
    if (!state.lumiRepaired) {
      this.behavior = 'waiting_cracked';
    } else if (!state.lumiTrusted) {
      this.behavior = 'trailing_distant';
    } else if (now < this.celebrateUntil) {
      this.behavior = 'celebrate';
    } else if (now < this.scaredUntil || state.activeObstacle) {
      this.behavior = 'hide_scared';
    } else {
      this.behaviorTimer -= dt;
      if (this.behaviorTimer <= 0) {
        const roll = Math.random();
        if (roll < 0.34) this.behavior = 'scout_ahead';
        else if (roll < 0.64) this.behavior = 'shoulder_perch';
        else this.behavior = 'peek_tunnel';
        this.behaviorTimer = 2.6 + Math.random() * 2.8;
      }
    }

    // Compute desired world position based on behavior
    switch (this.behavior) {
      case 'waiting_cracked':
        this.targetX = 460;
        this.targetY = 415 + Math.sin(this.bobPhase * 1.4) * 5;
        break;
      case 'trailing_distant':
        // Follows cautiously behind Bram until the swamp trust scene
        this.targetX = Math.max(460, playerX - 135);
        this.targetY = playerY - 48 + Math.sin(this.bobPhase) * 14;
        break;
      case 'shoulder_perch':
        this.targetX = playerX - facingDir * 24;
        this.targetY = playerY - 38 + Math.sin(this.bobPhase * 1.3) * 4;
        break;
      case 'scout_ahead':
        this.targetX = playerX + facingDir * 115 + Math.cos(this.bobPhase * 0.7) * 24;
        this.targetY = playerY - 56 + Math.sin(this.bobPhase) * 18;
        break;
      case 'peek_tunnel':
        this.targetX = playerX + facingDir * 155;
        this.targetY = playerY - 22 + Math.sin(this.bobPhase * 1.8) * 12;
        break;
      case 'hide_scared':
        this.targetX = playerX - facingDir * 44;
        this.targetY = playerY - 20 + Math.sin(this.bobPhase * 5.2) * 5;
        break;
      case 'celebrate':
        this.targetX = playerX + Math.cos(this.bobPhase * 3.4) * 58;
        this.targetY = playerY - 68 + Math.sin(this.bobPhase * 6.8) * 18;
        break;
    }

    // Smooth critically-damped lerp
    const speed = this.behavior === 'celebrate' ? 8.5 : 4.2;
    const t = Math.min(1, dt * speed);
    this.sprite.x += (this.targetX - this.sprite.x) * t;
    this.sprite.y += (this.targetY - this.sprite.y) * t;

    // Gentle tilt into motion
    const dx = this.targetX - this.sprite.x;
    this.sprite.rotation = Phaser.Math.Clamp(dx * 0.004, -0.24, 0.24);
    this.sprite.setFlipX(dx < -14);

    // Layer-reactive colorful glow
    const layer = getLayerForX(playerX);
    const glowHex = Phaser.Display.Color.HexStringToColor(layer.palette.lumiGlow).color;
    const crackedScale = state.lumiRepaired ? 1 : 0.42 + Math.sin(this.bobPhase * 4.5) * 0.14;
    const headlampBoost = state.hasHeadlamp ? 1.28 : 1.0;
    const pulse = (1 + Math.sin(this.bobPhase * 1.6) * 0.07) * crackedScale * lightFlickerFactor;

    this.glowOuter
      .setPosition(this.sprite.x, this.sprite.y)
      .setTint(glowHex)
      .setScale(2.55 * pulse * headlampBoost)
      .setAlpha((state.lumiRepaired ? 0.34 : 0.15) * lightFlickerFactor);

    this.glowInner
      .setPosition(this.sprite.x, this.sprite.y)
      .setTint(glowHex)
      .setScale(1.05 * pulse)
      .setAlpha((state.lumiRepaired ? 0.58 : 0.28) * lightFlickerFactor);

    this.sprite.setAlpha(state.lumiRepaired ? 0.96 : 0.65 + Math.sin(this.bobPhase * 5) * 0.2);

    // Draw dark cracks over Lumi's chest before repair
    this.crackGraphics.clear();
    if (!state.lumiRepaired) {
      this.crackGraphics.lineStyle(2, 0x101820, 0.9);
      this.crackGraphics.beginPath();
      this.crackGraphics.moveTo(this.sprite.x - 6, this.sprite.y - 4);
      this.crackGraphics.lineTo(this.sprite.x + 1, this.sprite.y + 3);
      this.crackGraphics.lineTo(this.sprite.x + 7, this.sprite.y - 2);
      this.crackGraphics.moveTo(this.sprite.x + 1, this.sprite.y + 3);
      this.crackGraphics.lineTo(this.sprite.x - 2, this.sprite.y + 10);
      this.crackGraphics.strokePath();
    }
  }
}
