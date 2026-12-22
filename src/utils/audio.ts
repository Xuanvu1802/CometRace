const COMET_IMPACT_AUDIO_URL = '/assets/aistudio/cartoon_music-cartoon-bomb-impact-517342_5628394a.mp3';
// Waveform profile of the uploaded MP3: 0.00-2.95s silence, 3.15-4.18s falling whoosh, 4.20s peak impact boom.
const COMET_AUDIO_START_SEC = 3.15;
const COMET_AUDIO_DURATION_SEC = 3.35;

const MAX_COMET_VOLUME = 0.85;

class SoundManager {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private cometVolume = 0.5;
  private cometAudio: HTMLAudioElement | null = null;
  private cometBuffer: AudioBuffer | null = null;
  private cometBufferPromise: Promise<AudioBuffer | null> | null = null;
  private activeCometSource: AudioBufferSourceNode | null = null;
  private activeCometGain: GainNode | null = null;

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
    if (enabled) {
      this.preloadCometAudio();
    } else {
      this.stopCometAudio();
    }
  }

  public setCometVolume(volume01: number) {
    const clamped = Number.isFinite(volume01) ? Math.max(0, Math.min(1, volume01)) : 0.5;
    this.cometVolume = clamped;
    const effective = clamped * MAX_COMET_VOLUME;
    if (this.cometAudio) {
      this.cometAudio.volume = effective;
    }
    if (this.activeCometGain && this.ctx) {
      this.activeCometGain.gain.setValueAtTime(effective, this.ctx.currentTime);
    }
  }

  private getCometAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined') return null;
    if (!this.cometAudio) {
      this.cometAudio = new Audio(COMET_IMPACT_AUDIO_URL);
      this.cometAudio.preload = 'auto';
      this.cometAudio.volume = this.cometVolume * MAX_COMET_VOLUME;
      this.cometAudio.load();
    }
    return this.cometAudio;
  }

  private stopCometAudio() {
    if (this.activeCometSource) {
      try {
        this.activeCometSource.stop();
      } catch {
        // already stopped
      }
      this.activeCometSource = null;
    }
    this.activeCometGain = null;
    if (this.cometAudio && !this.cometAudio.paused) {
      this.cometAudio.pause();
    }
  }

  public preloadCometAudio() {
    if (typeof window === 'undefined') return;
    this.getCometAudio();
    if (this.cometBuffer || this.cometBufferPromise) return;
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    const ctx = this.ctx;
    this.cometBufferPromise = fetch(COMET_IMPACT_AUDIO_URL)
      .then((res) => {
        if (!res.ok) throw new Error('Failed to fetch comet audio');
        return res.arrayBuffer();
      })
      .then((buf) => ctx.decodeAudioData(buf))
      .then((decoded) => {
        this.cometBuffer = decoded;
        return decoded;
      })
      .catch(() => null)
      .finally(() => {
        this.cometBufferPromise = null;
      });
  }

  private getContext(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    volume = 0.08,
    delay = 0,
    freqEnd?: number
  ) {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick() {
    this.tone(540, 0.06, 'triangle', 0.05, 0, 680);
  }

  public playDiceRoll() {
    for (let i = 0; i < 6; i++) {
      this.tone(240 + Math.random() * 280, 0.045, 'square', 0.035, i * 0.065);
    }
    this.tone(660, 0.14, 'triangle', 0.07, 0.42, 880);
  }

  public playStep() {
    this.tone(360, 0.09, 'sine', 0.07, 0, 520);
  }

  public playDrawCard() {
    this.tone(420, 0.11, 'triangle', 0.06, 0, 740);
  }

  public playPlayCard(isRed: boolean) {
    if (isRed) {
      this.tone(520, 0.12, 'sawtooth', 0.05, 0, 780);
      this.tone(780, 0.15, 'triangle', 0.06, 0.08, 1040);
    } else {
      this.tone(440, 0.14, 'sine', 0.06, 0, 660);
      this.tone(660, 0.18, 'sine', 0.06, 0.08, 880);
    }
  }

  public playCollectCrate() {
    this.tone(523.25, 0.12, 'triangle', 0.09, 0);
    this.tone(659.25, 0.12, 'triangle', 0.09, 0.09);
    this.tone(783.99, 0.22, 'triangle', 0.09, 0.18);
  }

  public playSteal() {
    this.tone(620, 0.1, 'sawtooth', 0.055, 0, 320);
    this.tone(380, 0.14, 'triangle', 0.07, 0.09, 760);
  }

  public playPush() {
    this.tone(180, 0.16, 'sawtooth', 0.09, 0, 85);
    this.tone(320, 0.09, 'square', 0.04, 0.04, 180);
  }

  public playBusStop() {
    this.tone(392, 0.16, 'triangle', 0.07, 0);
    this.tone(523.25, 0.24, 'triangle', 0.07, 0.12);
  }

  public playLose() {
    this.tone(340, 0.16, 'sawtooth', 0.055, 0, 170);
    this.tone(220, 0.24, 'triangle', 0.06, 0.12, 120);
  }

  public playCometStrike() {
    if (!this.enabled || this.cometVolume <= 0) return;
    this.stopCometAudio();
    const effective = this.cometVolume * MAX_COMET_VOLUME;
    const synthScale = this.cometVolume * 2;

    const playSynthFallback = () => {
      // Timed to match 1500ms meteor animation with impact at 1050ms.
      this.tone(420, 1.0, 'sawtooth', 0.04 * synthScale, 0, 960);
      this.tone(110, 0.65, 'triangle', 0.14 * synthScale, 1.02, 42);
      this.tone(75, 0.5, 'square', 0.06 * synthScale, 1.04, 38);
    };

    const ctx = this.getContext();
    if (ctx && this.cometBuffer) {
      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = this.cometBuffer;
        gain.gain.setValueAtTime(effective, ctx.currentTime);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.onended = () => {
          if (this.activeCometSource === source) {
            this.activeCometSource = null;
            this.activeCometGain = null;
          }
        };
        this.activeCometSource = source;
        this.activeCometGain = gain;
        source.start(0, COMET_AUDIO_START_SEC, COMET_AUDIO_DURATION_SEC);
        return;
      } catch {
        // fall through to HTMLAudio fallback
      }
    }

    // Kick off decoding in the background for next strikes
    if (!this.cometBuffer && !this.cometBufferPromise) {
      this.preloadCometAudio();
    }

    const audio = this.getCometAudio();
    if (audio) {
      try {
        audio.volume = effective;
        audio.currentTime = COMET_AUDIO_START_SEC;
        const p = audio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(playSynthFallback);
        }
        return;
      } catch {
        // fall through to synthesized tone
      }
    }
    playSynthFallback();
  }

  public playSkill() {
    this.tone(523, 0.1, 'sine', 0.07, 0);
    this.tone(659, 0.1, 'sine', 0.07, 0.07);
    this.tone(784, 0.1, 'sine', 0.07, 0.14);
    this.tone(1046, 0.28, 'triangle', 0.08, 0.21);
  }

  public playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    const delays = [0, 0.11, 0.22, 0.34, 0.5, 0.62];
    const durs = [0.14, 0.14, 0.14, 0.24, 0.14, 0.45];
    notes.forEach((n, i) => this.tone(n, durs[i], 'triangle', 0.09, delays[i]));
  }
}

export const soundFX = new SoundManager();
