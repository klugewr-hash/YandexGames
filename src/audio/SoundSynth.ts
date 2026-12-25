import type { GameSettings, WeatherBiome } from '../engine/types';

export class SoundSynth {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private voiceGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainFilter: BiquadFilterNode | null = null;
  private staticGain: GainNode | null = null;
  private dreadGain: GainNode | null = null;
  private currentBiome: WeatherBiome = 'rain';
  private muted = false;
  private suspended = false;
  private staticActive = false;
  private dreadActive = false;
  private rainStarted = false;
  private masterVolume = 80;
  private ambienceVolume = 75;
  private sfxVolume = 85;
  private voiceVolume = 85;
  private radioVoiceEnabled = true;

  constructor(initialMuted = false) {
    this.muted = initialMuted;
  }

  private computeMasterLevel(): number {
    return this.muted ? 0 : (this.masterVolume / 100) * 0.56;
  }

  private computeVoiceLevel(): number {
    return this.radioVoiceEnabled ? this.voiceVolume / 100 : 0;
  }

  applySettings(settings: Pick<GameSettings, 'masterVolume' | 'ambienceVolume' | 'sfxVolume' | 'voiceVolume' | 'radioVoiceEnabled'>): void {
    this.masterVolume = Math.min(100, Math.max(0, settings.masterVolume));
    this.ambienceVolume = Math.min(100, Math.max(0, settings.ambienceVolume));
    this.sfxVolume = Math.min(100, Math.max(0, settings.sfxVolume));
    this.voiceVolume = Math.min(100, Math.max(0, settings.voiceVolume));
    this.radioVoiceEnabled = settings.radioVoiceEnabled;

    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.masterGain) {
      this.masterGain.gain.setTargetAtTime(this.computeMasterLevel(), now, 0.03);
    }
    if (this.ambienceGain) {
      this.ambienceGain.gain.setTargetAtTime(this.ambienceVolume / 100, now, 0.04);
    }
    if (this.sfxGain) {
      this.sfxGain.gain.setTargetAtTime(this.sfxVolume / 100, now, 0.03);
    }
    if (this.voiceGain) {
      this.voiceGain.gain.setTargetAtTime(this.computeVoiceLevel(), now, 0.03);
    }
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.computeMasterLevel();
      this.masterGain.connect(this.ctx.destination);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.ambienceVolume / 100;
      this.ambienceGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume / 100;
      this.sfxGain.connect(this.masterGain);

      this.voiceGain = this.ctx.createGain();
      this.voiceGain.gain.value = this.computeVoiceLevel();
      this.voiceGain.connect(this.masterGain);

      this.startAmbience();
    }

    if (this.ctx.state === 'suspended' && !this.suspended) {
      void this.ctx.resume().catch((error: unknown) => {
        console.warn('[KPP9:SoundSynth] AudioContext resume failed during unlock:', error);
      });
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.computeMasterLevel(), this.ctx.currentTime, 0.03);
    }
  }

  setSuspended(suspended: boolean): void {
    this.suspended = suspended;
    if (!this.ctx) return;
    if (suspended) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend().catch((error: unknown) => {
          console.warn('[KPP9:SoundSynth] AudioContext suspend failed:', error);
        });
      }
    } else if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch((error: unknown) => {
        console.warn('[KPP9:SoundSynth] AudioContext resume failed:', error);
      });
    }
  }

  setRadioStatic(active: boolean): void {
    this.staticActive = active;
    if (this.staticGain && this.ctx) {
      this.staticGain.gain.setTargetAtTime(
        active ? 0.14 : 0,
        this.ctx.currentTime,
        0.06
      );
    }
  }

  setWeatherBiome(biome: WeatherBiome): void {
    if (this.currentBiome === biome) return;
    this.currentBiome = biome;
    if (!this.ctx || !this.rainFilter || !this.rainGain) return;
    const now = this.ctx.currentTime;
    const profile: Record<WeatherBiome, { freq: number; gain: number; q: number }> = {
      rain: { freq: 620, gain: 0.08, q: 0.8 },
      fog: { freq: 380, gain: 0.05, q: 1.1 },
      storm: { freq: 920, gain: 0.11, q: 0.7 },
      snow: { freq: 460, gain: 0.075, q: 3.4 },
      ash: { freq: 290, gain: 0.065, q: 2.2 },
      blackout: { freq: 180, gain: 0.045, q: 4.0 }
    };
    const p = profile[biome];
    this.rainFilter.frequency.setTargetAtTime(p.freq, now, 0.35);
    this.rainFilter.Q.setTargetAtTime(p.q, now, 0.35);
    if (!this.dreadActive) {
      this.rainGain.gain.setTargetAtTime(p.gain, now, 0.35);
    }
  }

  playTapeClick(): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [180, 420, 260].forEach((freq, idx) => {
      const t = now + idx * 0.05;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.05);
    });
  }

  playTestTone(channel: 'sfx' | 'voice'): void {
    this.unlock();
    if (channel === 'voice') {
      this.playRadioVoice('КПП-9 проверка связи', 'dispatch');
    } else {
      this.playDispatchRing();
    }
  }

  /**
   * Psychological dread contrast: when a paranormal anomaly arrives,
   * rain fades into eerie near-silence while a low beating sub-drone swells.
   */
  setDreadMode(active: boolean): void {
    if (this.dreadActive === active) return;
    this.dreadActive = active;
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(active ? 0.012 : 0.08, now, 0.55);
    }
    if (this.dreadGain) {
      this.dreadGain.gain.setTargetAtTime(active ? 0.075 : 0, now, 0.65);
    }
  }

  playClick(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(160, ctx.currentTime + 0.045);
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.05);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.055);
  }

  playCamSwitch(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * 0.045);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 2600;
    const gain = ctx.createGain();
    gain.gain.value = 0.2;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    source.start();
  }

  playSpotlight(on: boolean): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(on ? 190 : 280, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(on ? 340 : 120, ctx.currentTime + 0.09);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.11);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.12);
  }

  playOverheatTrip(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(78, now + 0.28);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  playHorn(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [350, 440].forEach((freq) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now);
      filter.type = 'bandpass';
      filter.frequency.value = 820;
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.setValueAtTime(0.11, now + 0.22);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  playGlassKnock(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [0, 0.16, 0.33].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(240, now + offset);
      osc.frequency.exponentialRampToValueAtTime(88, now + offset + 0.06);
      gain.gain.setValueAtTime(0.28, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.075);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.08);
    });
  }

  playThunder(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * 1.4);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.pow(1 - i / length, 1.8);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(160, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + 1.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.38);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    source.start(now);
  }

  playPaper(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const length = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    const gain = ctx.createGain();
    gain.gain.value = 0.25;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    source.start();
  }

  playBarrierUp(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(520, ctx.currentTime + 0.22);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.28);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.3);
  }

  playGateClose(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(150, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(52, ctx.currentTime + 0.26);
    gain.gain.setValueAtTime(0.24, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.29);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start();
    osc.stop(ctx.currentTime + 0.31);
  }

  playError(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [210, 145].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.24, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.18);
    });
  }

  playEngineArrive(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(64, now);
    osc.frequency.linearRampToValueAtTime(92, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.88);
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.35);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.92);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.95);
  }

  playEngineDepart(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(58, now);
    osc.frequency.exponentialRampToValueAtTime(125, now + 0.45);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.95);
    filter.type = 'lowpass';
    filter.frequency.value = 210;
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 1.0);
  }

  playCashChime(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.16, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.14);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.16);
    });
  }

  playHallucinationCue(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * 0.6);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const env = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650, now);
    filter.frequency.exponentialRampToValueAtTime(680, now + 0.58);
    filter.Q.value = 5.5;
    const gain = ctx.createGain();
    gain.gain.value = 0.16;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    source.start(now);
  }

  playUvClick(on: boolean): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(on ? 540 : 410, now);
    osc.frequency.exponentialRampToValueAtTime(on ? 1120 : 240, now + 0.08);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  playOscilloscopePing(isLoop: boolean): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const freqs = isLoop ? [680, 680] : [520];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.11;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isLoop ? 'square' : 'sine';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(isLoop ? 0.08 : 0.1, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.09);
    });
  }

  playHeadlightsSwitch(): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [320, 640].forEach((f, idx) => {
      const t = now + idx * 0.045;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.08);
    });
  }

  /**
   * Low-bitrate garbled radio voice with bandpass radio filter & soft hiss bed.
   * No mechanical typewriter clicks — pure muffled walkie-talkie syllable cadence.
   */
  playRadioVoice(
    text: string,
    profile:
      | 'dispatch'
      | 'trucker'
      | 'engineer'
      | 'medic'
      | 'courier'
      | 'veteran'
      | 'inspector'
      | 'eerie' = 'dispatch'
  ): void {
    if (!this.canPlay() || !this.radioVoiceEnabled || !this.voiceGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;

    const basePitchMap: Record<typeof profile, number> = {
      dispatch: 172,
      trucker: 112,
      engineer: 158,
      medic: 218,
      courier: 146,
      veteran: 104,
      inspector: 165,
      eerie: 84
    };
    const basePitch = basePitchMap[profile];
    const clean = text.replace(/\s+/g, ' ').trim();
    const syllableCount = Math.min(11, Math.max(5, Math.ceil(clean.length / 7)));
    const totalDur = syllableCount * 0.085 + 0.14;

    // Subtle radio carrier hiss bed underneath the speech
    const hissLen = Math.floor(ctx.sampleRate * totalDur);
    const hissBuf = ctx.createBuffer(1, hissLen, ctx.sampleRate);
    const hissData = hissBuf.getChannelData(0);
    for (let i = 0; i < hissLen; i += 1) {
      const p = i / hissLen;
      const env = p < 0.08 ? p / 0.08 : p > 0.9 ? (1 - p) / 0.1 : 1;
      hissData[i] = (Math.random() * 2 - 1) * env;
    }
    const hissSrc = ctx.createBufferSource();
    hissSrc.buffer = hissBuf;
    const hissFilter = ctx.createBiquadFilter();
    hissFilter.type = 'bandpass';
    hissFilter.frequency.value = 1850;
    hissFilter.Q.value = 1.8;
    const hissGain = ctx.createGain();
    hissGain.gain.value = 0.055;
    hissSrc.connect(hissFilter);
    hissFilter.connect(hissGain);
    hissGain.connect(this.voiceGain);
    hissSrc.start(now);

    // Garbled vocal formant bursts through tight radio bandpass
    const radioBand = ctx.createBiquadFilter();
    radioBand.type = 'bandpass';
    radioBand.frequency.value = profile === 'medic' ? 1280 : profile === 'eerie' ? 620 : 960;
    radioBand.Q.value = 3.2;
    radioBand.connect(this.voiceGain);

    for (let i = 0; i < syllableCount; i += 1) {
      const chCode = clean.charCodeAt((i * 5) % Math.max(1, clean.length)) || 65;
      const stepOffset = 0.035 + i * 0.082;
      const dur = 0.055 + (chCode % 3) * 0.012;
      const pitchJitter = 0.86 + ((chCode % 9) / 9) * 0.28;
      const freq = basePitch * pitchJitter;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = profile === 'eerie' ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + stepOffset);
      osc.frequency.linearRampToValueAtTime(
        freq * (i % 2 === 0 ? 1.08 : 0.91),
        now + stepOffset + dur
      );
      gain.gain.setValueAtTime(0.001, now + stepOffset);
      gain.gain.linearRampToValueAtTime(0.11, now + stepOffset + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + stepOffset + dur);
      osc.connect(gain);
      gain.connect(radioBand);
      osc.start(now + stepOffset);
      osc.stop(now + stepOffset + dur + 0.01);
    }
  }

  playXRayScan(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.linearRampToValueAtTime(520, now + 0.55);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.95);
    lfo.frequency.value = 26;
    lfoGain.gain.value = 18;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    lfo.start(now);
    osc.stop(now + 1.0);
    lfo.stop(now + 1.0);
  }

  playFuseTrip(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playBreakerReset(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(95, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.14);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.sfxGain!);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playDispatchRing(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [740, 980].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, now + idx * 0.11);
      gain.gain.setValueAtTime(0.09, now + idx * 0.11);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.11 + 0.09);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.11);
      osc.stop(now + idx * 0.11 + 0.1);
    });
  }

  playRejectSignal(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [310, 220].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + idx * 0.13);
      gain.gain.setValueAtTime(0.16, now + idx * 0.13);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.13 + 0.12);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + idx * 0.13);
      osc.stop(now + idx * 0.13 + 0.13);
    });
  }

  playBreachScratch(): void {
    if (!this.canPlay()) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const length = Math.floor(ctx.sampleRate * 0.42);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const p = i / length;
      const env = Math.sin(p * Math.PI) * (0.65 + 0.35 * Math.sin(p * 34));
      data[i] = (Math.random() * 2 - 1) * env;
    }
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(2900, now);
    filter.frequency.exponentialRampToValueAtTime(1150, now + 0.4);
    filter.Q.value = 6.5;
    const gain = ctx.createGain();
    gain.gain.value = 0.2;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGain!);
    source.start(now);
  }

  playDoorKnock(): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    [0, 0.24, 0.52].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118 - idx * 8, now + offset);
      osc.frequency.exponentialRampToValueAtTime(38, now + offset + 0.14);
      gain.gain.setValueAtTime(0.36, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });
  }

  playDoorBolt(locked: boolean): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const freqs = locked ? [160, 440] : [360, 140];
    freqs.forEach((f, idx) => {
      const t = now + idx * 0.065;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(f, t);
      osc.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.055);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(this.sfxGain!);
      osc.start(t);
      osc.stop(t + 0.065);
    });
  }

  playSpoofRadioCue(): void {
    if (!this.canPlay() || !this.sfxGain) return;
    const ctx = this.ctx!;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.setValueAtTime(880, now + 0.22);
    osc.frequency.linearRampToValueAtTime(876, now + 0.34);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.38);
  }

  private canPlay(): boolean {
    return Boolean(this.ctx && this.masterGain && !this.muted && !this.suspended);
  }

  private startAmbience(): void {
    if (this.rainStarted || !this.ctx || !this.ambienceGain) return;
    this.rainStarted = true;
    const ctx = this.ctx;
    const bufferSize = ctx.sampleRate * 2;
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      output[i] = Math.random() * 2 - 1;
    }

    // Rain / wind low-pass bed
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;
    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 620;
    this.rainFilter = rainFilter;
    this.rainGain = ctx.createGain();
    this.rainGain.gain.value = this.dreadActive ? 0.012 : 0.08;
    rainSource.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.ambienceGain);
    rainSource.start();
    const initialBiome = this.currentBiome;
    this.currentBiome = 'rain';
    this.setWeatherBiome(initialBiome);

    // Radio static channel
    const staticSource = ctx.createBufferSource();
    staticSource.buffer = noiseBuffer;
    staticSource.loop = true;
    const staticFilter = ctx.createBiquadFilter();
    staticFilter.type = 'bandpass';
    staticFilter.frequency.value = 2400;
    staticFilter.Q.value = 2.4;
    this.staticGain = ctx.createGain();
    this.staticGain.gain.value = this.staticActive ? 0.14 : 0;
    staticSource.connect(staticFilter);
    staticFilter.connect(this.staticGain);
    this.staticGain.connect(this.ambienceGain);
    staticSource.start();

    // Sub-bass psychological dread drone (detuned beating 54Hz + 56.5Hz)
    this.dreadGain = ctx.createGain();
    this.dreadGain.gain.value = this.dreadActive ? 0.075 : 0;
    const dreadFilter = ctx.createBiquadFilter();
    dreadFilter.type = 'lowpass';
    dreadFilter.frequency.value = 140;
    dreadFilter.connect(this.dreadGain);
    this.dreadGain.connect(this.ambienceGain);

    [54, 56.5].forEach((freq) => {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.value = freq;
      osc.connect(dreadFilter);
      osc.start();
    });
  }
}
