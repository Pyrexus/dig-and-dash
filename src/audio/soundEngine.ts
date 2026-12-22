import { zzfx } from 'zzfx';
import { LAYERS, type LayerId } from '../data';
import { useGameStore } from '../state/gameStore';

/**
 * Rich hybrid Web Audio + ZzFX sound engine:
 * - ZzFX for punchy tactile dig, coin, jump, drill, chest, UI, and weapon SFX
 * - Real-time procedural Web Audio ambience per cave layer (drips, cave wind,
 *   water flow, bubbling lava, crystal chimes) with smooth crossfading
 * - Dynamic low-pass underwater muffling, cavernous feedback delay echo,
 *   adaptive ambient music arpeggiator, and low-health heartbeat pulse.
 */
class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private muffleFilter: BiquadFilterNode | null = null;
  private echoDelay: DelayNode | null = null;
  private echoFeedback: GainNode | null = null;
  private echoWet: GainNode | null = null;

  private noiseBuffer: AudioBuffer | null = null;
  private layerNodes = new Map<
    LayerId,
    { gain: GainNode; filter: BiquadFilterNode; droneOsc: OscillatorNode }
  >();

  private currentLayer: LayerId = 'soil';
  private started = false;
  private isUnderwater = false;
  private heartbeatTimer: number | null = null;
  private dripTimer: number | null = null;
  private musicTimer: number | null = null;
  private musicStep = 0;

  public unlock(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;

    // Master chain: layer/music/ambience -> muffleFilter -> masterGain -> destination
    const muffleFilter = ctx.createBiquadFilter();
    muffleFilter.type = 'lowpass';
    muffleFilter.frequency.value = 18000;
    muffleFilter.Q.value = 0.7;

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0.75;

    const ambienceGain = ctx.createGain();
    ambienceGain.gain.value = 0.65;

    const musicGain = ctx.createGain();
    musicGain.gain.value = 0.48;

    // Cave chamber echo send
    const echoDelay = ctx.createDelay(1.0);
    echoDelay.delayTime.value = 0.28;
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.value = 0.28;
    const echoWet = ctx.createGain();
    echoWet.gain.value = 0.22;

    echoDelay.connect(echoFeedback);
    echoFeedback.connect(echoDelay);
    echoDelay.connect(echoWet);
    echoWet.connect(muffleFilter);

    ambienceGain.connect(muffleFilter);
    musicGain.connect(muffleFilter);
    musicGain.connect(echoDelay);
    muffleFilter.connect(masterGain);
    masterGain.connect(ctx.destination);

    this.masterGain = masterGain;
    this.ambienceGain = ambienceGain;
    this.musicGain = musicGain;
    this.muffleFilter = muffleFilter;
    this.echoDelay = echoDelay;
    this.echoFeedback = echoFeedback;
    this.echoWet = echoWet;

    // Create 3-second looping pink-ish cave noise buffer
    const bufLen = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < bufLen; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = (b0 + b1 + b2 + white * 0.06) * 0.45;
    }
    this.noiseBuffer = buffer;

    // Build 4 crossfadeable ambient beds
    const configs: Record<LayerId, { filterFreq: number; droneFreq: number; q: number }> = {
      soil: { filterFreq: 340, droneFreq: 65.4, q: 1.4 },
      bedrock: { filterFreq: 520, droneFreq: 58.27, q: 2.2 },
      magma: { filterFreq: 210, droneFreq: 48.99, q: 1.1 },
      crystal: { filterFreq: 1150, droneFreq: 110, q: 3.4 },
    };

    for (const id of ['soil', 'bedrock', 'magma', 'crystal'] as LayerId[]) {
      const cfg = configs[id];
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = buffer;
      noiseSrc.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = cfg.filterFreq;
      filter.Q.value = cfg.q;

      const droneOsc = ctx.createOscillator();
      droneOsc.type = id === 'crystal' ? 'sine' : 'triangle';
      droneOsc.frequency.value = cfg.droneFreq;

      const droneGain = ctx.createGain();
      droneGain.gain.value = 0.08;

      const bedGain = ctx.createGain();
      bedGain.gain.value = id === this.currentLayer ? 0.36 : 0.0001;

      noiseSrc.connect(filter);
      filter.connect(bedGain);
      droneOsc.connect(droneGain);
      droneGain.connect(bedGain);
      bedGain.connect(ambienceGain);

      noiseSrc.start();
      droneOsc.start();

      this.layerNodes.set(id, { gain: bedGain, filter, droneOsc });
    }

    this.started = true;
    this.syncVolumes();
    this.startAmbientLoops();
  }

  public syncVolumes(): void {
    const { audio } = useGameStore.getState();
    if (!this.ctx || !this.masterGain || !this.ambienceGain || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const master = audio.muted ? 0 : audio.masterVolume;
    this.masterGain.gain.setTargetAtTime(master, now, 0.08);
    this.ambienceGain.gain.setTargetAtTime(audio.ambienceVolume * 0.7, now, 0.12);
    this.musicGain.gain.setTargetAtTime(audio.musicVolume * 0.55, now, 0.12);
  }

  public setLayer(layerId: LayerId): void {
    if (this.currentLayer === layerId) return;
    this.currentLayer = layerId;
    if (!this.ctx || !this.started) return;
    const now = this.ctx.currentTime;
    for (const [id, node] of this.layerNodes.entries()) {
      node.gain.gain.setTargetAtTime(id === layerId ? 0.38 : 0.0001, now, 0.85);
    }
    if (this.echoWet) {
      const wet = layerId === 'crystal' ? 0.36 : layerId === 'bedrock' ? 0.28 : 0.18;
      this.echoWet.gain.setTargetAtTime(wet, now, 0.5);
    }
  }

  public setUnderwater(active: boolean): void {
    if (this.isUnderwater === active) return;
    this.isUnderwater = active;
    if (!this.ctx || !this.muffleFilter) return;
    const now = this.ctx.currentTime;
    this.muffleFilter.frequency.setTargetAtTime(active ? 520 : 18000, now, 0.25);
  }

  public setChamberEcho(level: number): void {
    if (!this.ctx || !this.echoWet) return;
    this.echoWet.gain.setTargetAtTime(Math.max(0.08, Math.min(0.45, level)), this.ctx.currentTime, 0.25);
  }

  private startAmbientLoops(): void {
    if (this.dripTimer !== null) window.clearInterval(this.dripTimer);
    if (this.musicTimer !== null) window.clearInterval(this.musicTimer);
    if (this.heartbeatTimer !== null) window.clearInterval(this.heartbeatTimer);

    // Random cave foley: water drips, distant pebble rumbles, lava pops, crystal sparkles
    this.dripTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const state = useGameStore.getState();
      if (state.paused || state.audio.muted || state.screen === 'title') return;
      if (Math.random() > 0.55) return;

      if (this.currentLayer === 'soil' || this.currentLayer === 'bedrock') {
        this.playWaterDrip();
      } else if (this.currentLayer === 'magma') {
        this.playLavaBubble();
      } else {
        this.playCrystalChime();
      }
    }, 1700);

    // Atmospheric cave music motif (Limbo-meets-Hollow-Knight sparse melancholic notes)
    this.musicTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const state = useGameStore.getState();
      if (state.paused || state.audio.muted || state.audio.musicVolume <= 0.02) return;
      if (state.screen !== 'playing' && state.screen !== 'intro') return;

      const layer = LAYERS.find((l) => l.id === this.currentLayer) ?? LAYERS[0];
      const scale = layer.musicScale;
      // Sparse rhythm: play ~62% of beats
      if (Math.random() > 0.36) {
        const noteIdx = (this.musicStep * 2 + Math.floor(Math.random() * 2)) % scale.length;
        const freq = scale[noteIdx] * (Math.random() > 0.72 ? 2 : 1);
        this.playMusicTone(freq, this.currentLayer === 'crystal' ? 1.8 : 1.35);
      }
      this.musicStep++;
    }, 820);

    // Low-health heartbeat monitor
    this.heartbeatTimer = window.setInterval(() => {
      if (!this.ctx || this.ctx.state !== 'running') return;
      const state = useGameStore.getState();
      if (state.paused || state.screen !== 'playing' || state.audio.muted) return;
      if (state.health <= 32 && state.health > 0) {
        this.playHeartbeat();
      }
    }, 920);
  }

  private playWaterDrip(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const base = 700 + Math.random() * 650;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.09);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    if (this.echoDelay) gain.connect(this.echoDelay);
    osc.start(now);
    osc.stop(now + 0.16);
  }

  private playLavaBubble(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95 + Math.random() * 65, now);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.16);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  private playCrystalChime(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const now = this.ctx.currentTime;
    const notes = [880, 1046.5, 1174.66, 1318.5, 1567.98];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.04, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);

    osc.connect(gain);
    gain.connect(this.ambienceGain);
    if (this.echoDelay) gain.connect(this.echoDelay);
    osc.start(now);
    osc.stop(now + 1.25);
  }

  private playMusicTone(freq: number, duration: number): void {
    if (!this.ctx || !this.musicGain) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = this.currentLayer === 'magma' ? 'triangle' : 'sine';
    osc2.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 1.5, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.value = 0.14;

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    osc2.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.musicGain);

    osc.start(now);
    osc2.start(now);
    osc.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  private playHeartbeat(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const thump = (offset: number, peak: number) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(68, now + offset);
      osc.frequency.exponentialRampToValueAtTime(34, now + offset + 0.14);
      gain.gain.setValueAtTime(0.0001, now + offset);
      gain.gain.linearRampToValueAtTime(peak, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now + offset);
      osc.stop(now + offset + 0.2);
    };
    thump(0, 0.24);
    thump(0.22, 0.16);
  }

  private getSfxScale(): number {
    const { audio } = useGameStore.getState();
    if (audio.muted) return 0;
    return audio.masterVolume * audio.sfxVolume;
  }

  private safeZzfx(params: (number | undefined)[]): void {
    const vol = this.getSfxScale();
    if (vol <= 0.01) return;
    const adjusted = [...params];
    adjusted[0] = (adjusted[0] ?? 1) * vol;
    try {
      zzfx(...adjusted);
    } catch {
      // Ignore audio autoplay restrictions prior to gesture
    }
  }

  public playDig(hasDrill: boolean, streak = 1): void {
    const pitchBoost = Math.min(180, streak * 9);
    if (hasDrill) {
      this.safeZzfx([0.55, 0.08, 130 + pitchBoost, 0.01, 0.06, 0.07, 3, 1.9, -4, 0, 0, 0, 0, 0.6, 0, 0.2, 0, 0.72, 0.02]);
    } else {
      this.safeZzfx([0.65, 0.06, 170 + pitchBoost * 0.5, 0.005, 0.04, 0.08, 4, 1.4, -8, 0, 0, 0, 0, 0.7, 0, 0.15, 0, 0.65, 0.01]);
    }
  }

  public playBreakRock(): void {
    this.safeZzfx([0.75, 0.08, 95, 0.01, 0.07, 0.16, 4, 2.2, -5, 0, 0, 0, 0, 1.1, 0, 0.35, 0, 0.6, 0.04]);
  }

  public playCoin(streak = 1): void {
    const freq = 920 + Math.min(480, streak * 35);
    this.safeZzfx([0.48, 0.03, freq, 0.005, 0.05, 0.14, 0, 0.8, 0, 0, 260, 0.05, 0, 0, 0, 0, 0, 0.85, 0.02]);
  }

  public playGem(): void {
    this.safeZzfx([0.65, 0.02, 1180, 0.01, 0.12, 0.28, 0, 1.1, 0, 0, 420, 0.06, 0.04, 0, 0, 0, 0, 0.88, 0.05]);
  }

  public playJump(): void {
    this.safeZzfx([0.42, 0.05, 220, 0.01, 0.05, 0.09, 1, 0.7, 7, 0, 0, 0, 0, 0, 0, 0, 0, 0.7, 0.02]);
  }

  public playHurt(): void {
    this.safeZzfx([0.8, 0.05, 130, 0.01, 0.08, 0.22, 3, 2.4, -7, 0, 0, 0, 0, 0.9, 0, 0.25, 0.06, 0.55, 0.03]);
  }

  public playLumiChime(): void {
    this.safeZzfx([0.55, 0.02, 740, 0.02, 0.16, 0.34, 0, 0.7, 2, 0, 220, 0.09, 0.03, 0, 0, 0, 0, 0.82, 0.06]);
  }

  public playChest(): void {
    this.safeZzfx([0.75, 0.02, 520, 0.02, 0.22, 0.42, 1, 1.2, 2, 0, 320, 0.07, 0.06, 0, 0, 0, 0, 0.9, 0.08]);
  }

  public playObstacleAction(type: string): void {
    if (type === 'flamethrower' || type === 'dynamite') {
      this.safeZzfx([0.9, 0.08, 110, 0.02, 0.25, 0.45, 4, 2.6, -2, 0, 0, 0, 0, 1.3, 0, 0.4, 0.05, 0.65, 0.06]);
    } else if (type === 'shotgun') {
      this.safeZzfx([0.95, 0.05, 160, 0.005, 0.09, 0.24, 4, 3.1, -9, 0, 0, 0, 0, 1.5, 0, 0.45, 0.02, 0.6, 0.02]);
    } else if (type === 'lightning' || type === 'prism' || type === 'resonance') {
      this.safeZzfx([0.8, 0.04, 620, 0.01, 0.22, 0.38, 2, 1.7, 5, 0, 180, 0.05, 0.04, 0.3, 0, 0.1, 0, 0.85, 0.05]);
    } else {
      this.safeZzfx([0.7, 0.05, 310, 0.01, 0.14, 0.26, 1, 1.3, 4, 0, 120, 0.06, 0, 0.2, 0, 0.1, 0, 0.78, 0.04]);
    }
  }

  public playUiClick(): void {
    this.safeZzfx([0.38, 0.02, 580, 0.004, 0.02, 0.05, 0, 0.9, 0, 0, 120, 0.02, 0, 0, 0, 0, 0, 0.8, 0.01]);
  }

  public playRumble(): void {
    this.safeZzfx([0.7, 0.05, 65, 0.05, 0.35, 0.45, 4, 1.8, -1, 0, 0, 0, 0, 0.9, 0, 0.5, 0.05, 0.5, 0.08]);
  }
}

export const soundEngine = new SoundEngine();
