import type { MusicMood, SfxType } from '../types/studio';

const MOOD_SCALES: Record<Exclude<MusicMood, 'none'>, { notes: number[]; tempoMs: number; wave: OscillatorType }> = {
  cheerful: {
    notes: [523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 587.33],
    tempoMs: 260,
    wave: 'triangle',
  },
  adventure: {
    notes: [392.0, 440.0, 523.25, 587.33, 659.25, 587.33, 523.25, 493.88],
    tempoMs: 230,
    wave: 'sawtooth',
  },
  mystery: {
    notes: [293.66, 349.23, 329.63, 277.18, 293.66, 440.0, 392.0, 349.23],
    tempoMs: 420,
    wave: 'sine',
  },
  calm: {
    notes: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88, 440.0, 392.0],
    tempoMs: 380,
    wave: 'sine',
  },
};

export function scheduleSfxOnContext(
  ctx: BaseAudioContext,
  destination: AudioNode,
  sfx: SfxType,
  startTime: number,
) {
  if (sfx === 'none') return;

  if (sfx === 'pop') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, startTime);
    osc.frequency.exponentialRampToValueAtTime(760, startTime + 0.08);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.38, startTime + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.12);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.14);
  } else if (sfx === 'whoosh') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, startTime);
    osc.frequency.exponentialRampToValueAtTime(520, startTime + 0.16);
    osc.frequency.exponentialRampToValueAtTime(140, startTime + 0.36);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.32, startTime + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.38);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.4);
  } else if (sfx === 'footsteps') {
    [0, 0.24, 0.48].forEach((offset) => {
      const t = startTime + offset;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(130, t);
      osc.frequency.exponentialRampToValueAtTime(58, t + 0.09);
      gain.gain.setValueAtTime(0.32, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + 0.12);
    });
  } else if (sfx === 'horn') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(440, startTime);
    osc.frequency.setValueAtTime(554.37, startTime + 0.12);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(0.24, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.32);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(startTime);
    osc.stop(startTime + 0.35);
  } else if (sfx === 'cheer') {
    const chord = [523.25, 659.25, 783.99, 1046.5];
    chord.forEach((freq, idx) => {
      const t = startTime + idx * 0.06;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.exponentialRampToValueAtTime(0.22, t + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
      osc.connect(gain);
      gain.connect(destination);
      osc.start(t);
      osc.stop(t + 0.42);
    });
  }
}

/**
 * Procedural Web Audio cartoon music + SFX + WAV/Mic/Custom Audio mixer.
 * Routes audio to speakers and a MediaStreamAudioDestinationNode for video export.
 */
export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private streamDest: MediaStreamAudioDestinationNode | null = null;
  private loopTimer: number | null = null;
  private noteIndex = 0;
  private activeVoiceSource: AudioBufferSourceNode | null = null;
  private customMusicBuffer: AudioBuffer | null = null;
  private customMusicArrayBuffer: ArrayBuffer | null = null;
  private customMusicSource: AudioBufferSourceNode | null = null;
  private customMusicName: string | null = null;

  public ensureContext(): AudioContext {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const master = ctx.createGain();
      master.gain.value = 0.92;

      const music = ctx.createGain();
      music.gain.value = 0.16;

      const voice = ctx.createGain();
      voice.gain.value = 1.0;

      const sfx = ctx.createGain();
      sfx.gain.value = 0.72;

      const dest = ctx.createMediaStreamDestination();

      music.connect(master);
      voice.connect(master);
      sfx.connect(master);
      master.connect(ctx.destination);
      master.connect(dest);

      this.ctx = ctx;
      this.masterGain = master;
      this.musicGain = music;
      this.voiceGain = voice;
      this.sfxGain = sfx;
      this.streamDest = dest;
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  public getOutputMediaStream(): MediaStream | null {
    this.ensureContext();
    return this.streamDest?.stream ?? null;
  }

  public async loadCustomMusicFile(file: File): Promise<string> {
    const ctx = this.ensureContext();
    const raw = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(raw.slice(0));
    this.customMusicArrayBuffer = raw;
    this.customMusicBuffer = decoded;
    this.customMusicName = file.name;
    return file.name;
  }

  public clearCustomMusic() {
    this.stopCustomMusic();
    this.customMusicBuffer = null;
    this.customMusicArrayBuffer = null;
    this.customMusicName = null;
  }

  public getCustomMusicInfo(): { name: string | null; rawBuffer: ArrayBuffer | null } {
    return {
      name: this.customMusicName,
      rawBuffer: this.customMusicArrayBuffer,
    };
  }

  public startMusic(mood: MusicMood) {
    this.stopMusic();

    if (this.customMusicBuffer && mood !== 'none') {
      const ctx = this.ensureContext();
      if (this.musicGain) {
        const src = ctx.createBufferSource();
        src.buffer = this.customMusicBuffer;
        src.loop = true;
        src.connect(this.musicGain);
        src.start();
        this.customMusicSource = src;
        return;
      }
    }

    if (mood === 'none') return;

    const ctx = this.ensureContext();
    const cfg = MOOD_SCALES[mood];
    this.noteIndex = 0;

    const playStep = () => {
      if (!this.ctx || !this.musicGain) return;
      const now = ctx.currentTime;
      const freq = cfg.notes[this.noteIndex % cfg.notes.length];
      this.noteIndex += 1;

      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.type = cfg.wave;
      osc.frequency.setValueAtTime(freq, now);

      const dur = (cfg.tempoMs / 1000) * 0.85;
      env.gain.setValueAtTime(0.001, now);
      env.gain.exponentialRampToValueAtTime(cfg.wave === 'sawtooth' ? 0.18 : 0.32, now + 0.025);
      env.gain.exponentialRampToValueAtTime(0.001, now + dur);

      osc.connect(env);
      env.connect(this.musicGain);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    };

    playStep();
    this.loopTimer = window.setInterval(playStep, cfg.tempoMs);
  }

  private stopCustomMusic() {
    if (this.customMusicSource) {
      try {
        this.customMusicSource.stop();
      } catch {
        // Ignore already stopped
      }
      this.customMusicSource.disconnect();
      this.customMusicSource = null;
    }
  }

  public stopMusic() {
    this.stopCustomMusic();
    if (this.loopTimer !== null) {
      window.clearInterval(this.loopTimer);
      this.loopTimer = null;
    }
  }

  public playSfx(sfx: SfxType) {
    if (sfx === 'none') return;
    const ctx = this.ensureContext();
    if (!this.sfxGain) return;
    scheduleSfxOnContext(ctx, this.sfxGain, sfx, ctx.currentTime);
  }

  public async playWavBase64(base64: string): Promise<void> {
    this.stopVoice();
    const ctx = this.ensureContext();
    if (!this.voiceGain) return;

    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }

    const decoded = await ctx.decodeAudioData(bytes.buffer.slice(0));
    const src = ctx.createBufferSource();
    src.buffer = decoded;
    src.connect(this.voiceGain);
    src.start();
    this.activeVoiceSource = src;
  }

  public stopVoice() {
    if (this.activeVoiceSource) {
      try {
        this.activeVoiceSource.stop();
      } catch {
        // Ignore already stopped
      }
      this.activeVoiceSource.disconnect();
      this.activeVoiceSource = null;
    }
  }

  public stopAll() {
    this.stopMusic();
    this.stopVoice();
  }

  public dispose() {
    this.stopAll();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.voiceGain = null;
      this.sfxGain = null;
      this.streamDest = null;
    }
  }
}
