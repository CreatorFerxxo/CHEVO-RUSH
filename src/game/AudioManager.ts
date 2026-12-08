export type MusicTrack = 'none' | 'lobby' | 'gameplay';

export class AudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;

  private musicEnabled = true;
  private sfxEnabled = true;
  private masterVolume = 0.75;

  private currentTrack: MusicTrack = 'none';
  private desiredTrack: MusicTrack = 'lobby';
  private schedulerId: number | null = null;
  private stepIndex = 0;

  configure(musicEnabled: boolean, sfxEnabled: boolean, masterVolume: number): void {
    this.musicEnabled = musicEnabled;
    this.sfxEnabled = sfxEnabled;
    this.masterVolume = Math.min(1, Math.max(0, masterVolume));
    this.applyVolumes();

    if (!this.musicEnabled) {
      this.stopMusicLoop();
    } else if (this.ctx && this.currentTrack !== this.desiredTrack) {
      this.startMusicLoop(this.desiredTrack);
    }
  }

  setTrack(track: MusicTrack): void {
    this.desiredTrack = track;
    if (!this.musicEnabled || track === 'none') {
      this.stopMusicLoop();
      return;
    }
    if (this.ctx && this.currentTrack !== track) {
      this.startMusicLoop(track);
    }
  }

  unlockFromGesture(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    if (this.musicEnabled && this.desiredTrack !== 'none' && this.currentTrack !== this.desiredTrack) {
      this.startMusicLoop(this.desiredTrack);
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();
      this.musicGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this.applyVolumes();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private applyVolumes(): void {
    if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
    const now = this.ctx.currentTime;
    this.masterGain.gain.setTargetAtTime(this.masterVolume, now, 0.03);
    this.musicGain.gain.setTargetAtTime(this.musicEnabled ? 0.34 : 0, now, 0.04);
    this.sfxGain.gain.setTargetAtTime(this.sfxEnabled ? 0.85 : 0, now, 0.02);
  }

  private stopMusicLoop(): void {
    if (this.schedulerId !== null) {
      window.clearInterval(this.schedulerId);
      this.schedulerId = null;
    }
    this.currentTrack = 'none';
  }

  private startMusicLoop(track: MusicTrack): void {
    this.stopMusicLoop();
    if (track === 'none' || !this.musicEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.currentTrack = track;
    this.stepIndex = 0;

    // Lobby: relaxed ~106 BPM groovy arcade lounge (16th-note step = ~141ms)
    // Gameplay: energetic ~140 BPM electronic runner (16th-note step = ~107ms)
    const stepMs = track === 'lobby' ? 142 : 107;
    this.triggerMusicStep(track);
    this.schedulerId = window.setInterval(() => {
      if (!this.musicEnabled || this.currentTrack !== track) return;
      this.triggerMusicStep(track);
    }, stepMs);
  }

  private triggerMusicStep(track: MusicTrack): void {
    const ctx = this.ctx;
    const musicOut = this.musicGain;
    if (!ctx || !musicOut || ctx.state !== 'running') return;

    const now = ctx.currentTime + 0.01;
    const step = this.stepIndex % 16;
    this.stepIndex++;

    if (track === 'lobby') {
      // Original cheerful school-arcade lobby progression (C9 - Fmaj7 - Am7 - G6)
      const bassPattern = [130.81, 0, 130.81, 164.81, 174.61, 0, 174.61, 196.0, 220.0, 0, 220.0, 196.0, 196.0, 0, 164.81, 146.83];
      const melodyPattern = [523.25, 0, 659.25, 0, 587.33, 659.25, 698.46, 0, 659.25, 0, 523.25, 0, 587.33, 0, 493.88, 0];

      const bassFreq = bassPattern[step];
      if (bassFreq > 0) {
        this.playSynthNote(musicOut, bassFreq, 'triangle', now, 0.16, 0.24);
      }
      const melFreq = melodyPattern[step];
      if (melFreq > 0) {
        this.playSynthNote(musicOut, melFreq, 'sine', now, 0.19, 0.16);
      }
      if (step % 4 === 2) {
        this.playNoiseTick(musicOut, now, 0.04, 0.06);
      }
    } else {
      // Original high-tempo electronic gameplay runner track (Em - C - D - Bm drive)
      const bassNotes = [82.41, 164.81, 82.41, 164.81, 65.41, 130.81, 65.41, 130.81, 73.42, 146.83, 73.42, 146.83, 61.74, 123.47, 73.42, 146.83];
      const leadArp = [329.63, 392.0, 493.88, 659.25, 523.25, 392.0, 329.63, 523.25, 587.33, 440.0, 369.99, 587.33, 493.88, 392.0, 329.63, 659.25];

      this.playSynthNote(musicOut, bassNotes[step], 'sawtooth', now, 0.09, 0.22);
      if (step % 2 === 0 || step === 15) {
        this.playSynthNote(musicOut, leadArp[step], 'square', now, 0.095, 0.11);
      }
      // Four-on-the-floor kick & offbeat hi-hat
      if (step % 4 === 0) {
        this.playKick(musicOut, now);
      }
      if (step % 2 === 1) {
        this.playNoiseTick(musicOut, now, 0.03, 0.09);
      }
    }
  }

  private playSynthNote(
    dest: AudioNode,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playKick(dest: AudioNode, startTime: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.085);
    gain.gain.setValueAtTime(0.32, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.095);
    osc.connect(gain).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + 0.1);
  }

  private playNoiseTick(dest: AudioNode, startTime: number, duration: number, level: number): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(4200, startTime);
    osc.frequency.exponentialRampToValueAtTime(1600, startTime + duration);
    gain.gain.setValueAtTime(level, startTime);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(gain).connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.01);
  }

  // --- SFX ---
  private ensureSfxOut(): { ctx: AudioContext; out: AudioNode } | null {
    if (!this.sfxEnabled) return null;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return null;
    return { ctx, out: this.sfxGain };
  }

  playJump(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    const jitter = 0.94 + Math.random() * 0.12;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(540 * jitter, now + 0.14);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  playSlide(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(115, now + 0.18);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  playLaneSwitch(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(310 + Math.random() * 45, now);
    osc.frequency.exponentialRampToValueAtTime(430, now + 0.055);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  playCoin(doubleBonus = false): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const baseFreq = doubleBonus ? 1046 : 880;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq * (0.96 + Math.random() * 0.08), now);
    osc.frequency.setValueAtTime(baseFreq * 1.48, now + 0.05);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playPowerBank(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [330, 440, 660, 880].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.1, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.19);
    });
  }

  playExamen(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.065);
      gain.gain.setValueAtTime(0.15, now + i * 0.065);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.065 + 0.22);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.065);
      osc.stop(now + i * 0.065 + 0.24);
    });
  }

  playUnlockOrBuy(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [587.33, 739.99, 880, 1174.66].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.16, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.24);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.26);
    });
  }

  playSmash(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(60, now + 0.12);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  playCrash(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(165, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.36);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  playEl100(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.16, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.25);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.27);
    });
  }

  playBuildUpgrade(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.15, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.22);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.24);
    });
  }

  playZoneUnlock(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1567.98].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.18, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.34);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.36);
    });
  }

  playStumble(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(240, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.16);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.19);
  }

  playExtraTriggered(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [320, 220, 145].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.16, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.24);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.26);
    });
  }

  playGlassesRecover(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [523.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.13, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.18);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.2);
    });
  }

  playResultsSticker(score: number): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const chord = score >= 60 ? [523.25, 659.25, 783.99, 1046.5] : [392.0, 440.0, 349.23];
    chord.forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.075);
      gain.gain.setValueAtTime(0.14, now + i * 0.075);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.28);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.075);
      osc.stop(now + i * 0.075 + 0.3);
    });
  }

  playMagnet(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [392, 523.25, 783.99].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.055);
      gain.gain.setValueAtTime(0.14, now + i * 0.055);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.2);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.22);
    });
  }

  playShieldBreak(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [680, 420, 210].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(freq, now + i * 0.045);
      gain.gain.setValueAtTime(0.14, now + i * 0.045);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.16);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.045);
      osc.stop(now + i * 0.045 + 0.18);
    });
  }

  playInitialBoost(): void {
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    [440, 587.33, 880, 1174.66].forEach((freq, i) => {
      const osc = res.ctx.createOscillator();
      const gain = res.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.05);
      gain.gain.setValueAtTime(0.15, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.22);
      osc.connect(gain).connect(res.out);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.24);
    });
  }

  playClick(): void {
    this.unlockFromGesture();
    const res = this.ensureSfxOut();
    if (!res) return;
    const now = res.ctx.currentTime;
    const osc = res.ctx.createOscillator();
    const gain = res.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain).connect(res.out);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  dispose(): void {
    this.stopMusicLoop();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
    }
  }
}
