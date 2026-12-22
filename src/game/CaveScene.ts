import Phaser from 'phaser';
import {
  LAYERS,
  OBSTACLES,
  SHOP_ITEMS,
  STORY,
  getLayerForX,
  worldXToDepth,
  type LayerId,
  type ObstacleDef,
} from '../data';
import { soundEngine } from '../audio/soundEngine';
import { prefetchCompanionOffer } from '../services/companionApi';
import { gameBus } from '../state/eventBus';
import { useGameStore } from '../state/gameStore';
import { LumiController } from './LumiController';
import { ObstacleRenderer } from './ObstacleRenderer';
import { ParallaxBackdrop } from './ParallaxBackdrop';
import { evaluateMilestones, resetMilestones } from './rewards';
import { generateProceduralTextures } from './textures';
import { buildWorldBlueprint, type WorldBlueprint } from './worldBlueprint';

interface DigBlockObj {
  sprite: Phaser.Physics.Arcade.Image;
  hp: number;
  maxHp: number;
  hasGem: boolean;
  crackText: Phaser.GameObjects.Text;
}

interface CheckpointVisual {
  id: string;
  x: number;
  sprite: Phaser.GameObjects.Image;
  glow: Phaser.GameObjects.Image;
  opened: boolean;
}

interface InteractiveSpot {
  id: string;
  kind: 'shop' | 'note' | 'minecart' | 'gem_node' | 'fork' | 'finale' | 'lumi_repair';
  x: number;
  used: boolean;
  sprite?: Phaser.GameObjects.GameObject;
  label: string;
  noteId?: string;
  forkId?: string;
}

export class CaveScene extends Phaser.Scene {
  private blueprint!: WorldBlueprint;
  private backdrop!: ParallaxBackdrop;
  private lumi!: LumiController;
  private obstacles!: ObstacleRenderer;

  private player!: Phaser.Physics.Arcade.Sprite;
  private playerLampGlow!: Phaser.GameObjects.Image;
  private floorGroup!: Phaser.Physics.Arcade.StaticGroup;
  private digGroup!: Phaser.Physics.Arcade.StaticGroup;
  private digBlocks: DigBlockObj[] = [];
  private checkpointVisuals: CheckpointVisual[] = [];
  private interactives: InteractiveSpot[] = [];
  private darknessOverlay!: Phaser.GameObjects.Graphics;
  private tunnelArt!: Phaser.GameObjects.Graphics;

  // Input state
  private cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  private keys!: {
    A: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
    W: Phaser.Input.Keyboard.Key;
    SPACE: Phaser.Input.Keyboard.Key;
    SHIFT: Phaser.Input.Keyboard.Key;
    J: Phaser.Input.Keyboard.Key;
    E: Phaser.Input.Keyboard.Key;
    ONE: Phaser.Input.Keyboard.Key;
    TWO: Phaser.Input.Keyboard.Key;
    THREE: Phaser.Input.Keyboard.Key;
    M: Phaser.Input.Keyboard.Key;
    ESC: Phaser.Input.Keyboard.Key;
    F1: Phaser.Input.Keyboard.Key;
    F2: Phaser.Input.Keyboard.Key;
    F3: Phaser.Input.Keyboard.Key;
    F4: Phaser.Input.Keyboard.Key;
  };
  private touchState = { moveX: 0, jump: false, sprint: false, dig: false, interact: false };
  private pointerDigging = false;

  // Gameplay timers
  private facing = 1;
  private digCooldown = 0;
  private streakDecayTimer = 0;
  private jumpWasDown = false;
  private interactWasDown = false;
  private lightFlickerUntil = 0;
  private triggeredAmbient = new Set<number>();
  private prefetchedObstacles = new Set<string>();
  private clearedForks = new Set<string>();
  private finaleTriggered = false;
  private lastLayerId: LayerId = 'soil';
  private unsubscribers: Array<() => void> = [];

  constructor() {
    super('CaveScene');
  }

  public create(): void {
    generateProceduralTextures(this);
    this.blueprint = buildWorldBlueprint();

    this.physics.world.setBounds(0, 0, this.blueprint.worldWidth, 620);
    this.backdrop = new ParallaxBackdrop(this);

    this.buildTerrainAndDecor();
    this.buildDigWalls();
    this.buildCheckpointsAndInteractives();
    this.buildFinaleChamber();

    this.obstacles = new ObstacleRenderer(this, this.blueprint.groundY);

    // Bram player sprite with Arcade physics
    this.player = this.physics.add
      .sprite(160, this.blueprint.groundY - 52, 'bram')
      .setDepth(20)
      .setCollideWorldBounds(true);

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    body.setSize(30, 56);
    body.setOffset(13, 8);
    body.setGravityY(1120);
    body.setMaxVelocity(420, 760);

    // Headlamp glow follows Bram
    this.playerLampGlow = this.add
      .image(this.player.x, this.player.y, 'glow_radial')
      .setTint(0xffd782)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setScale(1.1)
      .setAlpha(0.24)
      .setDepth(17);

    // Lumi companion starts cracked near the cave entrance
    this.lumi = new LumiController(this, this.blueprint.lumiIntroX, this.blueprint.groundY - 54);

    // Collisions
    this.physics.add.collider(this.player, this.floorGroup);
    this.physics.add.collider(this.player, this.digGroup);

    // Subtle atmospheric vignette overlay (adds quiet Limbo-like mood without hiding colorful art)
    this.darknessOverlay = this.add.graphics().setScrollFactor(0).setDepth(32);

    // Camera follow with cinematic deadzone, responsive full-viewport zoom & lookahead
    this.updateCameraFraming();
    this.cameras.main.startFollow(this.player, true, 0.1, 0.1, -70, 12);

    this.setupInputs();
    this.bindBusEvents();

    this.scale.on('resize', () => {
      this.backdrop.resize();
      this.updateCameraFraming();
    });
  }

  private updateCameraFraming(): void {
    const cam = this.cameras.main;
    const h = this.scale.height || 720;
    const zoom = Phaser.Math.Clamp(h / 560, 0.85, 1.9);
    cam.setZoom(zoom);
    cam.setBounds(0, 0, this.blueprint.worldWidth, 600);
  }

  private buildTerrainAndDecor(): void {
    this.floorGroup = this.physics.add.staticGroup();
    this.tunnelArt = this.add.graphics().setDepth(5);

    const gY = this.blueprint.groundY;
    const cY = this.blueprint.ceilingY;

    // Draw continuous sculpted cavern ceiling & floor themed per layer
    for (const layer of LAYERS) {
      const rockBase = Phaser.Display.Color.HexStringToColor(layer.palette.rockBase).color;
      const rockDark = Phaser.Display.Color.HexStringToColor(layer.palette.rockDark).color;
      const rockHi = Phaser.Display.Color.HexStringToColor(layer.palette.rockHighlight).color;
      const accent = Phaser.Display.Color.HexStringToColor(layer.palette.accent).color;

      const x0 = layer.worldStartX;
      const w = layer.worldEndX - layer.worldStartX;

      // Floor body + highlight lip (extends deep below groundY so no empty seam ever shows)
      this.tunnelArt.fillStyle(rockDark, 1);
      this.tunnelArt.fillRect(x0, gY, w, 420);
      this.tunnelArt.fillStyle(rockBase, 1);
      this.tunnelArt.fillRect(x0, gY, w, 40);
      this.tunnelArt.fillStyle(rockHi, 0.8);
      this.tunnelArt.fillRect(x0, gY, w, 7);

      // Subtle volumetric light shafts descending from cavern fissures
      this.tunnelArt.fillStyle(accent, 0.06);
      for (let x = x0 + 260; x < layer.worldEndX - 180; x += 540) {
        this.tunnelArt.fillTriangle(x, cY, x + 55, cY, x - 40, gY);
        this.tunnelArt.fillTriangle(x + 55, cY, x + 120, gY, x - 40, gY);
      }

      // Ceiling rock mass + jagged stalactites
      this.tunnelArt.fillStyle(rockDark, 1);
      this.tunnelArt.fillRect(x0, 0, w, cY);
      this.tunnelArt.fillStyle(rockBase, 0.9);
      for (let x = x0; x < layer.worldEndX; x += 110) {
        const drop = 16 + ((x * 37) % 44);
        this.tunnelArt.fillTriangle(x, cY, x + 55, cY + drop, x + 110, cY);
      }

      // Layer accent veins along rock floor
      this.tunnelArt.lineStyle(2, accent, 0.35);
      for (let x = x0 + 80; x < layer.worldEndX; x += 210) {
        this.tunnelArt.lineBetween(x, gY + 12, x + 65, gY + 28);
      }

      // Wooden mine timber arches periodically
      for (let x = x0 + 360; x < layer.worldEndX - 240; x += 640) {
        this.tunnelArt.fillStyle(0x231710, 0.85);
        this.tunnelArt.fillRect(x, cY, 16, gY - cY);
        this.tunnelArt.fillRect(x + 120, cY, 16, gY - cY);
        this.tunnelArt.fillRect(x - 10, cY + 4, 156, 16);
      }

      // Invisible static floor physics slab for this layer
      const floorRect = this.add.rectangle(x0 + w / 2, gY + 40, w, 80, 0x000000, 0);
      this.physics.add.existing(floorRect, true);
      this.floorGroup.add(floorRect);
    }

    // Layer boundary arch markers
    for (const layer of LAYERS) {
      if (layer.index === 0) continue;
      this.add
        .text(layer.worldStartX + 40, cY + 55, `▼ ${layer.name.toUpperCase()} · ${layer.depthStart}m`, {
          fontFamily: 'Cinzel, serif',
          fontSize: '18px',
          fontStyle: '700',
          color: layer.palette.accent,
          stroke: '#05070b',
          strokeThickness: 4,
        })
        .setDepth(12);
    }
  }

  private buildDigWalls(): void {
    this.digGroup = this.physics.add.staticGroup();
    this.digBlocks = [];

    const tileSize = 48;
    for (const wall of this.blueprint.digWalls) {
      const layer = LAYERS.find((l) => l.id === wall.layerId) ?? LAYERS[0];
      const baseColor = Phaser.Display.Color.HexStringToColor(layer.palette.rockHighlight).color;
      const gemColor = Phaser.Display.Color.HexStringToColor(layer.palette.accent).color;
      const maxHp = 2 + layer.digHardness * 2;

      for (let col = 0; col < wall.columns; col++) {
        for (let row = 0; row < wall.rows; row++) {
          const bx = wall.x + col * tileSize;
          const by = this.blueprint.groundY - 24 - row * tileSize;
          const hasGem = wall.hasGemVein && ((col + row) % 3 === 0);

          const block = this.digGroup.create(bx, by, 'dig_block') as Phaser.Physics.Arcade.Image;
          block.setTint(hasGem ? gemColor : baseColor);
          block.setDepth(13);
          block.refreshBody();

          const crackText = this.add
            .text(bx, by, hasGem ? '◆' : '', {
              fontFamily: 'Space Grotesk, sans-serif',
              fontSize: '15px',
              color: '#ffffff',
            })
            .setOrigin(0.5)
            .setAlpha(hasGem ? 0.72 : 0)
            .setDepth(14);

          this.digBlocks.push({
            sprite: block,
            hp: maxHp,
            maxHp,
            hasGem,
            crackText,
          });
        }
      }
    }
  }

  private buildCheckpointsAndInteractives(): void {
    const gY = this.blueprint.groundY;
    const store = useGameStore.getState();

    // Lumi repair interaction spot near entrance
    this.interactives.push({
      id: 'lumi_repair',
      kind: 'lumi_repair',
      x: this.blueprint.lumiIntroX,
      used: false,
      label: '[E] Repair Lumi\'s Cracked Light',
    });

    // Checkpoints with treasure chests (1,000–10,000 random coins!)
    this.checkpointVisuals = store.checkpoints.map((cp) => {
      const glow = this.add
        .image(cp.worldX, gY - 34, 'glow_radial')
        .setTint(0xffd260)
        .setScale(0.9)
        .setAlpha(0.35)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(10);
      const sprite = this.add.image(cp.worldX, gY - 22, 'chest_closed').setDepth(12);
      this.add
        .text(cp.worldX, gY - 68, `CHECKPOINT · ${cp.depth}m`, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '11px',
          color: '#ffe08a',
          backgroundColor: 'rgba(8,12,18,0.72)',
          padding: { x: 6, y: 2 },
        })
        .setOrigin(0.5)
        .setDepth(12);
      return { id: cp.id, x: cp.worldX, sprite, glow, opened: false };
    });

    // Props: shops, camp notes, mine carts, glowing mushrooms, hidden gem veins, fossils
    for (const p of this.blueprint.props) {
      if (p.kind === 'shop') {
        const sp = this.add.image(p.x, gY - 32, 'shop_stall').setDepth(11);
        this.add
          .image(p.x, gY - 40, 'glow_radial')
          .setTint(0xffb85c)
          .setScale(1.1)
          .setAlpha(0.24)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(9);
        this.add
          .text(p.x, gY - 82, '⛏ CAVERN SHOP [E]', {
            fontFamily: 'Space Grotesk, sans-serif',
            fontSize: '12px',
            fontStyle: '700',
            color: '#ffd68a',
            backgroundColor: 'rgba(12,10,16,0.78)',
            padding: { x: 7, y: 3 },
          })
          .setOrigin(0.5)
          .setDepth(12);
        this.interactives.push({
          id: p.id,
          kind: 'shop',
          x: p.x,
          used: false,
          sprite: sp,
          label: '[E] Open Cavern Shop',
        });
      } else if (p.kind === 'note') {
        const sp = this.add.image(p.x, gY - 22, 'camp_note').setDepth(11);
        this.interactives.push({
          id: p.id,
          kind: 'note',
          x: p.x,
          used: false,
          sprite: sp,
          noteId: p.noteId,
          label: '[E] Read Abandoned Miner\'s Note',
        });
      } else if (p.kind === 'minecart') {
        const sp = this.add.image(p.x, gY - 22, 'minecart').setDepth(11);
        this.interactives.push({
          id: p.id,
          kind: 'minecart',
          x: p.x,
          used: false,
          sprite: sp,
          label: '[E] Loot Abandoned Mine Cart',
        });
      } else if (p.kind === 'gem_node') {
        const sp = this.add.image(p.x, gY - 24, 'gem').setDepth(11);
        this.add
          .image(p.x, gY - 24, 'glow_radial')
          .setTint(0x63f5ff)
          .setScale(0.45)
          .setAlpha(0.32)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(10);
        this.interactives.push({
          id: p.id,
          kind: 'gem_node',
          x: p.x,
          used: false,
          sprite: sp,
          label: '[E] Pry Loose Gem Vein',
        });
      } else if (p.kind === 'mushroom') {
        this.add.image(p.x, gY - 16, 'mushroom').setDepth(9).setScale(0.85 + (p.x % 3) * 0.14);
        this.add
          .image(p.x, gY - 20, 'glow_radial')
          .setTint(0x63f0c8)
          .setScale(0.55)
          .setAlpha(0.22)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setDepth(8);
      } else if (p.kind === 'fossil') {
        this.add
          .text(p.x, gY + 14, '✺', { fontSize: '20px', color: '#a89f91' })
          .setOrigin(0.5)
          .setAlpha(0.45)
          .setDepth(8);
      }
    }

    // Tunnel fork crossroads markers
    for (const fork of STORY.forkHints) {
      this.add
        .text(fork.worldX, gY - 140, '⑂ TUNNEL FORK AHEAD', {
          fontFamily: 'Space Grotesk, sans-serif',
          fontSize: '13px',
          fontStyle: '700',
          color: '#a5f3fc',
          backgroundColor: 'rgba(10, 18, 28, 0.78)',
          padding: { x: 8, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(12);
      this.interactives.push({
        id: fork.id,
        kind: 'fork',
        x: fork.worldX,
        used: false,
        forkId: fork.id,
        label: '[E] Inspect Tunnel Fork',
      });
    }
  }

  private buildFinaleChamber(): void {
    const x = this.blueprint.finaleDoorX;
    const gY = this.blueprint.groundY;

    // Two monumental doors at 1,000m: Peaceful Ascent vs The Hollow Crown
    const g = this.add.graphics().setDepth(11);
    // Left door — Safe Ascent (emerald-cyan starlight)
    g.fillStyle(0x162c38, 1);
    g.fillRoundedRect(x - 130, gY - 180, 96, 180, 12);
    g.lineStyle(4, 0x6ee7b7, 0.95);
    g.strokeRoundedRect(x - 130, gY - 180, 96, 180, 12);
    // Right door — The Hollow Crown (blinding mythic gold)
    g.fillStyle(0x2c1b0e, 1);
    g.fillRoundedRect(x + 34, gY - 196, 108, 196, 14);
    g.lineStyle(4, 0xffd166, 1);
    g.strokeRoundedRect(x + 34, gY - 196, 108, 196, 14);

    this.add
      .image(x - 82, gY - 95, 'glow_radial')
      .setTint(0x6ee7b7)
      .setScale(1.2)
      .setAlpha(0.32)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(10);

    this.add
      .image(x + 88, gY - 102, 'glow_radial')
      .setTint(0xffcf56)
      .setScale(1.45)
      .setAlpha(0.45)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(10);

    this.add
      .text(x - 82, gY - 205, 'ASCENT DOOR\n(Go Home Safe)', {
        fontFamily: 'Cinzel, serif',
        fontSize: '12px',
        align: 'center',
        color: '#a7f3d0',
      })
      .setOrigin(0.5)
      .setDepth(12);

    this.add
      .text(x + 88, gY - 222, 'HOLLOW CROWN\n(The Jackpot)', {
        fontFamily: 'Cinzel, serif',
        fontSize: '13px',
        fontStyle: '700',
        align: 'center',
        color: '#fde68a',
      })
      .setOrigin(0.5)
      .setDepth(12);
  }

  private setupInputs(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    this.cursors = kb.createCursorKeys();
    this.keys = {
      A: kb.addKey(Phaser.Input.Keyboard.KeyCodes.A),
      D: kb.addKey(Phaser.Input.Keyboard.KeyCodes.D),
      W: kb.addKey(Phaser.Input.Keyboard.KeyCodes.W),
      SPACE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE),
      SHIFT: kb.addKey(Phaser.Input.Keyboard.KeyCodes.SHIFT),
      J: kb.addKey(Phaser.Input.Keyboard.KeyCodes.J),
      E: kb.addKey(Phaser.Input.Keyboard.KeyCodes.E),
      ONE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ONE),
      TWO: kb.addKey(Phaser.Input.Keyboard.KeyCodes.TWO),
      THREE: kb.addKey(Phaser.Input.Keyboard.KeyCodes.THREE),
      M: kb.addKey(Phaser.Input.Keyboard.KeyCodes.M),
      ESC: kb.addKey(Phaser.Input.Keyboard.KeyCodes.ESC),
      F1: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F1),
      F2: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F2),
      F3: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F3),
      F4: kb.addKey(Phaser.Input.Keyboard.KeyCodes.F4),
    };

    // Mouse hold to dig
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      soundEngine.unlock();
      if (pointer.leftButtonDown() && useGameStore.getState().screen === 'playing') {
        this.pointerDigging = true;
      }
    });
    this.input.on('pointerup', () => {
      this.pointerDigging = false;
    });

    // Hotkeys for Map, Pause, Obstacle choices (1/2/3), and Judge Demo Layer Jump (F1-F4)
    kb.on('keydown', (event: KeyboardEvent) => {
      soundEngine.unlock();
      const s = useGameStore.getState();
      if (s.screen !== 'playing') return;

      if (event.code === 'KeyM' && !s.activeObstacle && !s.shopOpen && !s.finaleOpen) {
        soundEngine.playUiClick();
        s.setMapOpen(!s.mapOpen);
      } else if (event.code === 'Escape') {
        if (s.mapOpen) s.setMapOpen(false);
        else if (s.shopOpen) s.setShopOpen(false);
        else if (s.activeNote) s.patchState({ activeNote: null });
        else if (!s.activeObstacle && !s.finaleOpen) {
          soundEngine.playUiClick();
          s.setPaused(!s.paused);
        }
      } else if (s.activeObstacle && !s.resolvingObstacle) {
        if (event.key === '1') {
          this.handleObstacleChoice(s.activeObstacle.id, 'option0');
        } else if (event.key === '2') {
          this.handleObstacleChoice(s.activeObstacle.id, 'option1');
        } else if (event.key === '3') {
          this.handleObstacleChoice(s.activeObstacle.id, 'free');
        }
      } else if (event.code === 'F1') {
        event.preventDefault();
        this.jumpToLayer('soil');
      } else if (event.code === 'F2') {
        event.preventDefault();
        this.jumpToLayer('bedrock');
      } else if (event.code === 'F3') {
        event.preventDefault();
        this.jumpToLayer('magma');
      } else if (event.code === 'F4') {
        event.preventDefault();
        this.jumpToLayer('crystal');
      }
    });
  }

  private bindBusEvents(): void {
    this.unsubscribers.push(
      gameBus.on('game:restart', () => this.resetScene()),
      gameBus.on('game:jump-layer', ({ layerId }) => this.jumpToLayer(layerId)),
      gameBus.on('game:repair-lumi', () => this.repairLumi()),
      gameBus.on('game:obstacle-choice', ({ obstacleId, choice }) =>
        this.handleObstacleChoice(obstacleId, choice),
      ),
      gameBus.on('game:fork-choice', ({ forkId, branchId }) =>
        this.handleForkChoice(forkId, branchId),
      ),
      gameBus.on('game:shop-buy', ({ itemId }) => this.handleShopBuy(itemId)),
      gameBus.on('game:finale-choice', ({ door }) => this.handleFinaleChoice(door)),
      gameBus.on('game:respawn-checkpoint', () => this.respawnAtCheckpoint()),
      gameBus.on('game:interact', () => this.tryInteract()),
      gameBus.on('game:touch-input', (input) => {
        this.touchState = input;
      }),
    );

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      for (const unsub of this.unsubscribers) unsub();
      this.unsubscribers = [];
    });
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(0.05, deltaMs / 1000);
    const state = useGameStore.getState();

    const layer = getLayerForX(this.player.x);
    if (layer.id !== this.lastLayerId) {
      this.lastLayerId = layer.id;
      soundEngine.setLayer(layer.id);
      state.patchState({ layerId: layer.id });
      state.addToast(`Entered ${layer.name} (${layer.depthStart}m)`, 'info');
    }

    // Update backdrop & obstacle ambience even on pause for visual richness, except physics freeze
    const camX = this.cameras.main.scrollX;
    this.backdrop.update(dt, camX, layer);

    const freezeMotion =
      state.screen !== 'playing' ||
      state.paused ||
      state.mapOpen ||
      state.shopOpen ||
      Boolean(state.activeFork) ||
      Boolean(state.activeNote) ||
      state.finaleOpen;

    const body = this.player.body as Phaser.Physics.Arcade.Body;
    if (freezeMotion) {
      body.setVelocityX(0);
      this.lumi.update(dt, this.player.x, this.player.y, this.facing, 1);
      this.drawAtmosphereVignette(layer.palette.fog, 1);
      return;
    }

    this.obstacles.update(dt);

    // Handle active obstacle ongoing danger drain (rewards fast thinking!)
    if (state.activeObstacle) {
      body.setVelocityX(0);
      if (!state.resolvingObstacle) {
        const hpLoss = state.activeObstacle.hpDrainPerSec * dt;
        const o2Loss = state.activeObstacle.oxygenDrainPerSec * dt;
        const nextHp = Math.max(0, state.health - hpLoss);
        const nextO2 = Math.max(0, state.oxygen - o2Loss);
        state.patchState({ health: nextHp, oxygen: nextO2 });
        if (nextHp <= 0) {
          this.triggerDeath('Overwhelmed by ' + state.activeObstacle.name);
        }
      }
      this.lumi.update(dt, this.player.x, this.player.y, this.facing, 1);
      this.drawAtmosphereVignette(layer.palette.fog, 1);
      return;
    }

    // Movement controls (Desktop + Mobile virtual joystick)
    let moveDir = this.touchState.moveX;
    if (this.cursors?.left.isDown || this.keys?.A.isDown) moveDir = -1;
    else if (this.cursors?.right.isDown || this.keys?.D.isDown) moveDir = 1;

    const wantsSprint = (this.keys?.SHIFT.isDown || this.touchState.sprint) && Math.abs(moveDir) > 0.1;
    const canSprint = wantsSprint && state.stamina > 2;
    const speed = canSprint ? 320 : 205;

    if (Math.abs(moveDir) > 0.1) {
      this.facing = moveDir > 0 ? 1 : -1;
      this.player.setFlipX(this.facing < 0);
      body.setVelocityX(moveDir * speed);
      // Subtle squash & stretch stride bob
      const bob = Math.sin(_time * (canSprint ? 0.02 : 0.014));
      this.player.setScale(1 + bob * 0.04, 1 - bob * 0.04);
    } else {
      body.setVelocityX(body.velocity.x * 0.72);
      this.player.setScale(1, 1);
    }

    // Jump
    const jumpDown = Boolean(this.keys?.SPACE.isDown || this.cursors?.up.isDown || this.keys?.W.isDown || this.touchState.jump);
    if (jumpDown && !this.jumpWasDown && body.blocked.down) {
      body.setVelocityY(-465);
      soundEngine.playJump();
      this.tweens.add({
        targets: this.player,
        scaleX: 0.86,
        scaleY: 1.18,
        duration: 120,
        yoyo: true,
      });
    }
    this.jumpWasDown = jumpDown;

    // Stamina & Oxygen survival loop
    let nextStamina = state.stamina;
    if (canSprint) {
      nextStamina = Math.max(0, nextStamina - 22 * dt);
    } else {
      nextStamina = Math.min(100, nextStamina + 14 * dt);
    }

    // Depth-scaled passive oxygen consumption (slow, tense, refillable at shop/checkpoints)
    const depthO2Drain = (0.38 + (state.depth / 1000) * 0.85) * dt;
    let nextOxygen = Math.max(0, state.oxygen - depthO2Drain);
    let nextHealth = state.health;
    if (nextOxygen <= 0.1) {
      nextHealth = Math.max(0, nextHealth - 4.5 * dt);
    }

    // Digging (Hold Left Click, J, or Mobile Dig)
    this.digCooldown = Math.max(0, this.digCooldown - dt);
    if (this.streakDecayTimer > 0) {
      this.streakDecayTimer -= dt;
      if (this.streakDecayTimer <= 0 && state.digStreak > 0) {
        state.patchState({ digStreak: 0, digMultiplier: 1 });
      }
    }

    const wantsDig = Boolean(this.pointerDigging || this.keys?.J.isDown || this.touchState.dig);
    if (wantsDig && this.digCooldown <= 0) {
      this.performDigStrike();
    }

    // Interact key [E]
    const interactDown = Boolean(this.keys?.E.isDown || this.touchState.interact);
    if (interactDown && !this.interactWasDown) {
      this.tryInteract();
    }
    this.interactWasDown = interactDown;

    // Update position, depth, exploration minimap segments
    const depth = worldXToDepth(this.player.x);
    const segment = Math.floor(this.player.x / 100);
    if (!state.exploredSegments.includes(segment)) {
      state.markExplored(segment);
    }

    // Checkpoints auto-save & treasure chest pop!
    this.checkCheckpoints();
    // Pre-fetch AI companion offers 600px before each obstacle & trigger obstacle arrival
    this.checkObstacles();
    // Ambient events (light flicker, falling rocks, echoes, ground cracks)
    this.checkAmbientEvents();
    // Proximity prompt for shops, notes, Lumi repair, mine carts, forks
    this.updateNearbyPrompt();
    // Check 1,000m Finale doors
    this.checkFinale();

    // Dynamic lighting & flicker
    const flickering = Date.now() < this.lightFlickerUntil;
    const flickerFactor = flickering ? (state.hasHeadlamp ? 0.65 : 0.25 + Math.random() * 0.45) : 1;

    this.playerLampGlow
      .setPosition(this.player.x + this.facing * 26, this.player.y - 12)
      .setScale((state.hasHeadlamp ? 2.15 : 1.05) * flickerFactor)
      .setAlpha((state.hasHeadlamp ? 0.36 : 0.2) * flickerFactor);

    this.lumi.update(dt, this.player.x, this.player.y, this.facing, flickerFactor);
    this.drawAtmosphereVignette(layer.palette.fog, flickerFactor);

    // Sync HUD state
    state.patchState({
      stamina: nextStamina,
      oxygen: nextOxygen,
      health: nextHealth,
      depth,
      worldX: this.player.x,
      worldY: this.player.y,
      playerHeading: this.facing,
      lightFlickering: flickering,
    });

    evaluateMilestones();

    if (nextHealth <= 0) {
      this.triggerDeath('Ran out of breath in the deep dark');
    }
  }

  private performDigStrike(): void {
    const state = useGameStore.getState();
    const reach = state.hasDrill ? 108 : 88;
    const candidates: Array<{ blk: DigBlockObj; dist: number }> = [];

    for (const blk of this.digBlocks) {
      if (!blk.sprite.active) continue;
      const dx = blk.sprite.x - this.player.x;
      const dy = blk.sprite.y - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist < reach && dx * this.facing > -20) {
        candidates.push({ blk, dist });
      }
    }

    candidates.sort((a, b) => a.dist - b.dist);
    const hitList = candidates.slice(0, state.hasDrill ? 3 : 2).map((c) => c.blk);
    const target = hitList[0] ?? null;

    this.digCooldown = state.hasDrill ? 0.13 : 0.24;

    // Tactile shovel/drill swing squash
    this.tweens.add({
      targets: this.player,
      scaleX: 1.15,
      scaleY: 0.9,
      duration: 85,
      yoyo: true,
    });

    if (!target) {
      // Swinging at cave floor still kicks dust and gives subtle tactile feedback
      soundEngine.playDig(state.hasDrill, 1);
      return;
    }

    const nextStreak = state.digStreak + 1;
    const mult = nextStreak >= 20 ? 3 : nextStreak >= 10 ? 2 : 1;
    this.streakDecayTimer = 2.6;

    // Each dig strike earns at least 1 coin, boosted by shovel/drill upgrades and streak combo!
    const earned = Math.max(1, state.coinPerDig * mult);

    soundEngine.playDig(state.hasDrill, nextStreak);
    soundEngine.playCoin(nextStreak);

    if (!state.audio.reducedShake) {
      this.cameras.main.shake(75, state.hasDrill ? 0.003 : 0.002);
    }

    // Floating +coin popup & stone chips
    this.spawnFloatingText(target.sprite.x, target.sprite.y - 16, `+${earned} 🪙`, mult > 1 ? '#fde047' : '#fbbf24');
    this.spawnBurstParticles(target.sprite.x, target.sprite.y, target.hasGem ? 0x63f5ff : 0xd6b48c, 8);

    let extraGemCoins = 0;
    let blocksDugInc = 0;
    let gemsInc = 0;

    for (const blk of hitList) {
      blk.hp -= state.digPower;
      if (blk.hp <= 0) {
        blocksDugInc += 1;
        soundEngine.playBreakRock();
        if (blk.hasGem) {
          gemsInc += 1;
          extraGemCoins += 120 + Math.floor(state.depth * 0.45);
          soundEngine.playGem();
          this.spawnFloatingText(blk.sprite.x, blk.sprite.y - 38, `GEM VEIN +${120 + Math.floor(state.depth * 0.45)}!`, '#67e8f9');
          this.lumi.triggerCelebrate(1400);
        }
        blk.crackText.destroy();
        blk.sprite.destroy();
      } else {
        blk.sprite.setAlpha(0.45 + (blk.hp / blk.maxHp) * 0.55);
        blk.crackText.setText(blk.hasGem ? '✦' : '╳').setAlpha(0.8);
      }
    }

    state.patchState({
      coins: state.coins + earned + extraGemCoins,
      totalCoinsEarned: state.totalCoinsEarned + earned + extraGemCoins,
      digStreak: nextStreak,
      digMultiplier: mult,
      blocksDug: state.blocksDug + blocksDugInc,
      gemsFound: state.gemsFound + gemsInc,
    });
  }

  private checkCheckpoints(): void {
    const state = useGameStore.getState();
    for (const cp of this.checkpointVisuals) {
      if (!cp.opened && Math.abs(this.player.x - cp.x) < 62) {
        cp.opened = true;
        cp.sprite.setTexture('chest_open');
        cp.glow.setScale(1.45).setAlpha(0.6);

        // Random 1,000 to 10,000 coins treasure chest (skewed higher with Prospector's Lodestone!)
        const luck = state.chestLuckBonus;
        const roll = Math.min(1, Math.pow(Math.random(), 1 - luck * 0.55));
        const reward = Math.round((1000 + roll * 9000) / 50) * 50;

        soundEngine.playChest();
        this.lumi.triggerCelebrate(2800);
        this.spawnBurstParticles(cp.x, this.blueprint.groundY - 26, 0xffd257, 22);
        this.spawnFloatingText(cp.x, this.blueprint.groundY - 75, `CHEST +${reward.toLocaleString()} 🪙!`, '#fde047');

        const updatedCps = state.checkpoints.map((c) =>
          c.id === cp.id ? { ...c, opened: true, rewardCoins: reward } : c,
        );

        state.patchState({
          coins: state.coins + reward,
          totalCoinsEarned: state.totalCoinsEarned + reward,
          oxygen: Math.min(100, state.oxygen + 35),
          health: Math.min(100, state.health + 20),
          checkpoints: updatedCps,
          lastCheckpointX: cp.x,
          lastCheckpointDepth: worldXToDepth(cp.x),
        });
        state.addToast(`Checkpoint saved! Treasure Chest yielded ${reward.toLocaleString()} coins!`, 'gold');
        state.showLumiLine(`Whoa! ${reward.toLocaleString()} gold coins and fresh air! Progress saved!`, 4200, 'joyful');
      }
    }
  }

  private checkObstacles(): void {
    const state = useGameStore.getState();
    for (const obs of OBSTACLES) {
      if (this.obstacles.isCleared(obs.id)) continue;

      const dist = obs.worldX - this.player.x;
      // Pre-fetch AI companion dialogue 620px ahead so it's ready instantly when Bram arrives!
      if (dist < 620 && dist > 110 && !this.prefetchedObstacles.has(obs.id)) {
        this.prefetchedObstacles.add(obs.id);
        void prefetchCompanionOffer(obs);
      }

      // Trigger obstacle when Bram reaches it
      if (Math.abs(dist) < 95 && !state.activeObstacle) {
        void prefetchCompanionOffer(obs);
        this.lumi.triggerScared(4000);
        if (obs.isUnderwater) {
          soundEngine.setUnderwater(true);
        }
        soundEngine.playRumble();
        state.patchState({
          activeObstacle: obs,
          resolvingObstacle: false,
          isUnderwater: Boolean(obs.isUnderwater),
          lumiMood: 'scared',
        });
        break;
      }
    }
  }

  private handleObstacleChoice(obstacleId: string, choice: 'option0' | 'option1' | 'free'): void {
    const state = useGameStore.getState();
    const obs: ObstacleDef | null = state.activeObstacle;
    if (!obs || obs.id !== obstacleId || state.resolvingObstacle) return;

    let price = 0;
    let hpCost = 0;
    let staminaCost = 0;
    let oxygenCost = 0;
    let bonusCoins = 0;
    let animationType = 'fallback';
    let label = obs.freeFallback.name;

    if (choice === 'option0' || choice === 'option1') {
      const opt = choice === 'option0' ? obs.options[0] : obs.options[1];
      if (state.coins < opt.price) {
        state.addToast(`Not enough coins for ${opt.name} (${opt.price} needed)! Try the other option or free route.`, 'danger');
        return;
      }
      price = opt.price;
      hpCost = opt.hpCost;
      staminaCost = opt.staminaCost;
      oxygenCost = opt.oxygenCost;
      bonusCoins = opt.bonusCoins;
      animationType = opt.animationType;
      label = opt.name;
    } else {
      hpCost = obs.freeFallback.hpCost;
      staminaCost = obs.freeFallback.staminaCost;
      oxygenCost = obs.freeFallback.oxygenCost;
      bonusCoins = obs.freeFallback.bonusCoins;
    }

    state.patchState({
      resolvingObstacle: true,
      coins: state.coins - price,
    });
    state.addToast(`Using ${label}...`, 'lumi');

    this.obstacles.playResolutionAnimation(obs.id, animationType, this.player.x, this.player.y, () => {
      const fresh = useGameStore.getState();
      const nextHp = Math.max(1, Math.min(100, fresh.health - hpCost));
      const nextStamina = Math.max(0, Math.min(100, fresh.stamina - staminaCost));
      const nextO2 = Math.max(5, Math.min(100, fresh.oxygen - oxygenCost));

      // Move Bram cleanly past the cleared obstacle
      this.player.setX(obs.worldX + 125);
      soundEngine.setUnderwater(false);

      const becameTrusted = Boolean(obs.isTrustScene && !fresh.lumiTrusted);
      this.lumi.triggerCelebrate(2600);

      fresh.patchState({
        activeObstacle: null,
        resolvingObstacle: false,
        isUnderwater: false,
        health: nextHp,
        stamina: nextStamina,
        oxygen: nextO2,
        coins: fresh.coins + bonusCoins,
        totalCoinsEarned: fresh.totalCoinsEarned + bonusCoins,
        obstaclesCleared: fresh.obstaclesCleared + 1,
        lumiTrusted: becameTrusted ? true : fresh.lumiTrusted,
        lumiMood: 'joyful',
      });

      if (bonusCoins > 0) {
        this.spawnFloatingText(this.player.x, this.player.y - 52, `+${bonusCoins} 🪙 Salvage!`, '#fde047');
      }

      if (becameTrusted) {
        fresh.showLumiLine(STORY.trustMoment.afterSwamp, 6500, 'joyful');
        fresh.addToast('Bram now trusts Lumi! They travel together.', 'lumi');
      } else {
        fresh.showLumiLine(`Cleared ${obs.name}! Keep moving, Bram—the Hollow Crown awaits!`, 3800, 'joyful');
      }
    });
  }

  private checkAmbientEvents(): void {
    const state = useGameStore.getState();
    for (const ev of this.blueprint.ambientEventXs) {
      if (this.triggeredAmbient.has(ev.x)) continue;
      if (Math.abs(this.player.x - ev.x) < 60) {
        this.triggeredAmbient.add(ev.x);
        if (ev.kind === 'flicker') {
          this.lightFlickerUntil = Date.now() + 3600;
          soundEngine.playRumble();
          this.lumi.triggerScared(2800);
          state.showLumiLine(
            state.hasHeadlamp
              ? 'Whoa, a cold draft shook my glow! Good thing you bought that headlamp!'
              : 'Eep! Something cold just brushed my light—hold tight for a second!',
            3600,
            'scared',
          );
          state.addToast('The cave shadows surge—Lumi\'s light flickers!', 'danger');
        } else if (ev.kind === 'rockfall') {
          soundEngine.playRumble();
          if (!state.audio.reducedShake) this.cameras.main.shake(450, 0.007);
          this.spawnBurstParticles(this.player.x + 110, this.blueprint.ceilingY + 20, 0x9ca3af, 16);
          this.lumi.triggerScared(2000);
          state.showLumiLine('Loose shale overhead! Watch your boots, Bram!', 3200, 'scared');
        } else if (ev.kind === 'crack') {
          soundEngine.playBreakRock();
          if (!state.audio.reducedShake) this.cameras.main.shake(300, 0.005);
          state.addToast('The cavern floor groans and cracks beneath you...', 'info');
        } else if (ev.kind === 'echo') {
          soundEngine.setChamberEcho(0.42);
          soundEngine.playLumiChime();
          state.showLumiLine('Hear that echo? This chamber goes down miles...', 3600, 'curious');
          this.time.delayedCall(4000, () => soundEngine.setChamberEcho(0.22));
        }
      }
    }
  }

  private updateNearbyPrompt(): void {
    const state = useGameStore.getState();
    let prompt: string | null = null;
    let showRepair = false;

    for (const spot of this.interactives) {
      if (spot.used) continue;
      if (Math.abs(this.player.x - spot.x) < 92) {
        if (spot.kind === 'lumi_repair' && !state.lumiRepaired) {
          prompt = spot.label;
          showRepair = true;
          break;
        }
        if (spot.kind !== 'lumi_repair') {
          prompt = spot.label;
          break;
        }
      }
    }

    if (state.nearbyPrompt !== prompt || state.repairPromptVisible !== showRepair) {
      state.patchState({ nearbyPrompt: prompt, repairPromptVisible: showRepair });
    }
  }

  private tryInteract(): void {
    const state = useGameStore.getState();
    if (state.screen !== 'playing' || state.activeObstacle || state.finaleOpen) return;

    for (const spot of this.interactives) {
      if (spot.used) continue;
      if (Math.abs(this.player.x - spot.x) < 105) {
        if (spot.kind === 'lumi_repair' && !state.lumiRepaired) {
          this.repairLumi();
          return;
        }
        if (spot.kind === 'shop') {
          soundEngine.playUiClick();
          state.setShopOpen(true);
          return;
        }
        if (spot.kind === 'note' && spot.noteId) {
          const note = STORY.minerNotes.find((n) => n.id === spot.noteId);
          if (note) {
            soundEngine.playUiClick();
            state.patchState({ activeNote: note });
          }
          return;
        }
        if (spot.kind === 'minecart') {
          spot.used = true;
          const loot = 220 + Math.floor(Math.random() * 280);
          soundEngine.playChest();
          this.spawnBurstParticles(spot.x, this.blueprint.groundY - 28, 0xffd257, 14);
          this.spawnFloatingText(spot.x, this.blueprint.groundY - 54, `+${loot} 🪙`, '#fde047');
          this.lumi.triggerCelebrate(1500);
          state.patchState({
            coins: state.coins + loot,
            totalCoinsEarned: state.totalCoinsEarned + loot,
          });
          state.addToast(`Salvaged ${loot} coins from an old mine cart!`, 'gold');
          return;
        }
        if (spot.kind === 'gem_node') {
          spot.used = true;
          if (spot.sprite) spot.sprite.destroy();
          const loot = 180 + Math.floor(state.depth * 0.6);
          soundEngine.playGem();
          this.spawnBurstParticles(spot.x, this.blueprint.groundY - 28, 0x67e8f9, 16);
          this.spawnFloatingText(spot.x, this.blueprint.groundY - 56, `GEM +${loot} 🪙`, '#67e8f9');
          state.patchState({
            coins: state.coins + loot,
            totalCoinsEarned: state.totalCoinsEarned + loot,
            gemsFound: state.gemsFound + 1,
          });
          return;
        }
        if (spot.kind === 'fork' && spot.forkId && !this.clearedForks.has(spot.forkId)) {
          const fork = STORY.forkHints.find((f) => f.id === spot.forkId);
          if (fork) {
            soundEngine.playLumiChime();
            state.patchState({ activeFork: fork, forkResult: null });
          }
          return;
        }
      }
    }
  }

  private repairLumi(): void {
    const state = useGameStore.getState();
    if (state.lumiRepaired) return;

    const repairSpot = this.interactives.find((i) => i.id === 'lumi_repair');
    if (repairSpot) repairSpot.used = true;

    soundEngine.playLumiChime();
    this.lumi.triggerCelebrate(2200);
    this.spawnBurstParticles(this.lumi.sprite.x, this.lumi.sprite.y, 0x8affc1, 24);

    state.patchState({
      lumiRepaired: true,
      repairPromptVisible: false,
      nearbyPrompt: null,
      lumiMood: 'eager',
      coins: state.coins + 150,
      totalCoinsEarned: state.totalCoinsEarned + 150,
    });
    state.showLumiLine(STORY.lumiMeeting.afterRepair, 7000, 'eager');
    state.addToast('Lumi\'s light restored! (+150 gratitude coins)', 'lumi');
  }

  private handleForkChoice(forkId: string, branchId: string): void {
    const state = useGameStore.getState();
    const fork = STORY.forkHints.find((f) => f.id === forkId);
    if (!fork) return;
    const branch = fork.branches.find((b) => b.id === branchId);
    if (!branch) return;

    this.clearedForks.add(forkId);
    const spot = this.interactives.find((i) => i.forkId === forkId);
    if (spot) spot.used = true;

    if (branch.outcome === 'safe') {
      soundEngine.playChest();
      this.lumi.triggerCelebrate(2000);
    } else {
      soundEngine.playHurt();
      if (!state.audio.reducedShake) this.cameras.main.shake(420, 0.008);
    }

    const nextHp = Math.max(5, Math.min(100, state.health + branch.hpDelta));
    const nextStamina = Math.max(5, Math.min(100, state.stamina + branch.staminaDelta));
    const nextCoins = Math.max(0, state.coins + branch.coinsDelta);

    // Move Bram past the fork cleanly
    this.player.setX(fork.worldX + 140);

    state.patchState({
      health: nextHp,
      stamina: nextStamina,
      coins: nextCoins,
      totalCoinsEarned: state.totalCoinsEarned + Math.max(0, branch.coinsDelta),
      forkResult: {
        title: branch.title,
        text: branch.text,
        outcome: branch.outcome,
        coinsDelta: branch.coinsDelta,
      },
    });
  }

  private handleShopBuy(itemId: string): void {
    const state = useGameStore.getState();
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return;

    if (!item.repeatable && state.ownedItems.includes(item.id)) {
      state.addToast(`${item.name} already owned!`, 'info');
      return;
    }
    if (state.coins < item.price) {
      state.addToast(`Need ${item.price.toLocaleString()} coins for ${item.name}.`, 'danger');
      return;
    }

    soundEngine.playChest();
    const patch: Partial<typeof state> = {
      coins: state.coins - item.price,
      ownedItems: item.repeatable ? state.ownedItems : [...state.ownedItems, item.id],
    };

    if (typeof item.effect.digPower === 'number') {
      patch.digPower = Math.max(state.digPower, item.effect.digPower);
    }
    if (typeof item.effect.coinPerDig === 'number') {
      patch.coinPerDig = Math.max(state.coinPerDig, item.effect.coinPerDig);
    }
    if (item.effect.hasDrill) patch.hasDrill = true;
    if (item.effect.hasHeadlamp) patch.hasHeadlamp = true;
    if (item.effect.hasMagnet) patch.hasMagnet = true;
    if (typeof item.effect.chestLuckBonus === 'number') {
      patch.chestLuckBonus = state.chestLuckBonus + item.effect.chestLuckBonus;
    }
    if (typeof item.effect.oxygenRestore === 'number') {
      patch.oxygen = Math.min(100, state.oxygen + item.effect.oxygenRestore);
    }
    if (typeof item.effect.healthRestore === 'number') {
      patch.health = Math.min(100, state.health + item.effect.healthRestore);
    }
    if (typeof item.effect.staminaRestore === 'number') {
      patch.stamina = Math.min(100, state.stamina + item.effect.staminaRestore);
    }

    state.patchState(patch);
    this.lumi.triggerCelebrate(1200);
    state.addToast(`Purchased ${item.name}!`, 'gold');
  }

  private checkFinale(): void {
    if (this.finaleTriggered) return;
    if (this.player.x >= this.blueprint.finaleDoorX - 165) {
      this.finaleTriggered = true;
      soundEngine.playLumiChime();
      useGameStore.getState().patchState({
        stamina: 20,
        oxygen: 10,
        depth: 1000,
        finaleOpen: true,
        lumiMood: 'pleading',
      });
    }
  }

  private handleFinaleChoice(door: 'exit' | 'jackpot'): void {
    const state = useGameStore.getState();
    soundEngine.playLumiChime();
    state.patchState({
      finaleOpen: false,
      screen: door === 'exit' ? 'ending_exit' : 'ending_jackpot',
    });
  }

  private triggerDeath(reason: string): void {
    soundEngine.playHurt();
    const state = useGameStore.getState();
    state.patchState({
      activeObstacle: null,
      resolvingObstacle: false,
      isUnderwater: false,
      screen: 'dead',
    });
    state.addToast(reason, 'danger');
  }

  private respawnAtCheckpoint(): void {
    const state = useGameStore.getState();
    this.player.setPosition(state.lastCheckpointX, this.blueprint.groundY - 52);
    this.lumi.teleportNear(this.player.x, this.player.y);
    soundEngine.setUnderwater(false);
    state.patchState({
      health: 85,
      stamina: 100,
      oxygen: 90,
      activeObstacle: null,
      resolvingObstacle: false,
      isUnderwater: false,
      screen: 'playing',
    });
    state.addToast(`Returned to checkpoint (${state.lastCheckpointDepth}m).`, 'info');
  }

  /**
   * Demo key for judges (F1-F4) or map fast-jump: teleports cleanly into any cave layer,
   * automatically marking earlier story beats & obstacles cleared so every layer can be showcased!
   */
  private jumpToLayer(layerId: LayerId): void {
    const layer = LAYERS.find((l) => l.id === layerId);
    if (!layer) return;

    const targetX = layer.worldStartX + 190;
    this.player.setPosition(targetX, this.blueprint.groundY - 52);
    this.lumi.teleportNear(targetX, this.blueprint.groundY - 52);
    soundEngine.setLayer(layerId);
    soundEngine.setUnderwater(false);

    // Silently clear earlier obstacles so judge demo feels seamless
    for (const obs of OBSTACLES) {
      if (obs.worldX < targetX - 50) {
        this.obstacles.markClearedSilent(obs.id);
      }
    }

    const state = useGameStore.getState();
    const seg = Math.floor(targetX / 100);
    const explored = Array.from(new Set([...state.exploredSegments, seg - 1, seg, seg + 1])).filter((n) => n >= 0);

    state.patchState({
      layerId,
      worldX: targetX,
      depth: worldXToDepth(targetX),
      lumiRepaired: layer.index > 0 ? true : state.lumiRepaired,
      lumiTrusted: layer.index > 0 ? true : state.lumiTrusted,
      activeObstacle: null,
      resolvingObstacle: false,
      finaleOpen: false,
      exploredSegments: explored,
      health: Math.max(state.health, 80),
      oxygen: Math.max(state.oxygen, 80),
      coins: Math.max(state.coins, 1500 + layer.index * 1200),
    });

    state.addToast(`Demo Jump → ${layer.name} (${layer.depthStart}m)`, 'lumi');
  }

  private resetScene(): void {
    resetMilestones();
    this.finaleTriggered = false;
    this.triggeredAmbient.clear();
    this.prefetchedObstacles.clear();
    this.clearedForks.clear();
    this.obstacles.resetAll();

    // Rebuild dig walls cleanly
    for (const blk of this.digBlocks) {
      if (blk.sprite.active) blk.sprite.destroy();
      if (blk.crackText.active) blk.crackText.destroy();
    }
    this.buildDigWalls();

    for (const cp of this.checkpointVisuals) {
      cp.opened = false;
      cp.sprite.setTexture('chest_closed');
      cp.glow.setScale(0.9).setAlpha(0.35);
    }
    for (const spot of this.interactives) {
      spot.used = false;
    }

    this.player.setPosition(160, this.blueprint.groundY - 52);
    this.lumi.teleportNear(this.blueprint.lumiIntroX, this.blueprint.groundY - 54);
    soundEngine.setLayer('soil');
    soundEngine.setUnderwater(false);
  }

  private spawnFloatingText(x: number, y: number, text: string, color: string): void {
    const t = this.add
      .text(x, y, text, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '15px',
        fontStyle: '700',
        color,
        stroke: '#070a10',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(30);

    this.tweens.add({
      targets: t,
      y: y - 48,
      alpha: 0,
      duration: 950,
      ease: 'Cubic.easeOut',
      onComplete: () => t.destroy(),
    });
  }

  private spawnBurstParticles(x: number, y: number, tint: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const p = this.add
        .image(x, y, 'particle_soft')
        .setTint(tint)
        .setScale(0.35 + Math.random() * 0.45)
        .setDepth(27);
      const angle = Math.random() * Math.PI * 2;
      const dist = 24 + Math.random() * 68;
      this.tweens.add({
        targets: p,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist - 14,
        alpha: 0,
        scale: 0.08,
        duration: 420 + Math.random() * 280,
        ease: 'Quad.easeOut',
        onComplete: () => p.destroy(),
      });
    }
  }

  private drawAtmosphereVignette(fogHex: string, lightFactor: number): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.darknessOverlay.clear();
    const edgeAlpha = Phaser.Math.Clamp(0.42 + (1 - lightFactor) * 0.45, 0.35, 0.88);
    const fogColor = Phaser.Display.Color.HexStringToColor(fogHex).color;

    // Subtle colored top & bottom framing bands for Limbo-inspired depth
    this.darknessOverlay.fillGradientStyle(0x05070c, 0x05070c, fogColor, fogColor, edgeAlpha, edgeAlpha, 0, 0);
    this.darknessOverlay.fillRect(0, 0, w, h * 0.22);

    this.darknessOverlay.fillGradientStyle(fogColor, fogColor, 0x04060a, 0x04060a, 0, 0, edgeAlpha, edgeAlpha);
    this.darknessOverlay.fillRect(0, h * 0.78, w, h * 0.22);
  }
}
