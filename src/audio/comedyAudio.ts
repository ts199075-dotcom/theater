// Zero-dependency Web Audio API procedural comedy music & SFX engine.
// Includes:
//  - "penguin": Bouncy Letkiss / Penguin Dance-inspired polka melody with tuba bass & funny honks
//  - "christmas": Playful comedic Jingle Bells-style sleigh-bell remix
//  - "fanfare": Theatrical comedy march / grand entrance brass fanfare

export type MusicTrackId = 'penguin' | 'christmas' | 'fanfare';

export interface MusicTrackMeta {
  id: MusicTrackId;
  label: string;
  subtitle: string;
  bpm: number;
}

export const MUSIC_TRACKS: MusicTrackMeta[] = [
  {
    id: 'penguin',
    label: 'رقصة البطريق',
    subtitle: 'إيقاع مضحك وحماسي',
    bpm: 132,
  },
  {
    id: 'christmas',
    label: 'كريسماس كوميدي',
    subtitle: 'أجراس العيد بروح مرحة',
    bpm: 142,
  },
  {
    id: 'fanfare',
    label: 'مارش النجوم',
    subtitle: 'موسيقى تقديم الأبطال',
    bpm: 118,
  },
];

// MIDI helper
function midiToFreq(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

// Note step: [midi note (0 = rest), duration in beats]
type Step = [number, number];

// Cheerful bouncy Letkiss / Penguin-dance inspired polka progression
const PENGUIN_MELODY: Step[] = [
  [60, 0.5], [64, 0.5], [67, 0.5], [64, 0.5],
  [69, 0.5], [69, 0.5], [67, 1.0],
  [65, 0.5], [64, 0.5], [62, 0.5], [60, 0.5],
  [67, 0.5], [67, 0.5], [64, 1.0],
  [60, 0.5], [64, 0.5], [67, 0.5], [72, 0.5],
  [71, 0.5], [69, 0.5], [67, 0.5], [65, 0.5],
  [64, 0.5], [67, 0.5], [62, 0.5], [65, 0.5],
  [60, 0.75], [0, 0.25], [60, 0.5], [0, 0.5],
  // Funny jump-hop phrase
  [72, 0.5], [72, 0.5], [69, 0.5], [72, 0.5],
  [74, 0.5], [72, 0.5], [71, 0.5], [67, 0.5],
  [69, 0.5], [69, 0.5], [65, 0.5], [69, 0.5],
  [67, 1.0], [64, 0.5], [67, 0.5],
  [72, 0.5], [67, 0.5], [76, 0.5], [72, 0.5],
  [74, 0.5], [71, 0.5], [67, 0.5], [62, 0.5],
  [64, 0.5], [65, 0.5], [67, 0.5], [71, 0.5],
  [72, 0.5], [0, 0.25], [72, 0.25], [72, 0.5], [0, 0.5],
];

const PENGUIN_BASS: Step[] = [
  [48, 0.5], [0, 0.5], [43, 0.5], [0, 0.5],
  [48, 0.5], [0, 0.5], [43, 0.5], [0, 0.5],
  [41, 0.5], [0, 0.5], [43, 0.5], [0, 0.5],
  [48, 0.5], [0, 0.5], [43, 0.5], [0, 0.5],
];

// Upbeat comedic Jingle-Bells style festive phrase
const CHRISTMAS_MELODY: Step[] = [
  [64, 0.5], [64, 0.5], [64, 1.0],
  [64, 0.5], [64, 0.5], [64, 1.0],
  [64, 0.5], [67, 0.5], [60, 0.75], [62, 0.25],
  [64, 1.5], [0, 0.5],
  [65, 0.5], [65, 0.5], [65, 0.75], [65, 0.25],
  [65, 0.5], [64, 0.5], [64, 0.5], [64, 0.25], [64, 0.25],
  [64, 0.5], [62, 0.5], [62, 0.5], [64, 0.5],
  [62, 1.0], [67, 1.0],
  [64, 0.5], [64, 0.5], [64, 1.0],
  [64, 0.5], [64, 0.5], [64, 1.0],
  [64, 0.5], [67, 0.5], [60, 0.75], [62, 0.25],
  [64, 1.5], [0, 0.5],
  [65, 0.5], [65, 0.5], [65, 0.75], [65, 0.25],
  [65, 0.5], [64, 0.5], [64, 0.5], [64, 0.25], [64, 0.25],
  [67, 0.5], [67, 0.5], [65, 0.5], [62, 0.5],
  [60, 1.25], [0, 0.75],
];

const FANFARE_MELODY: Step[] = [
  [60, 0.5], [60, 0.5], [67, 1.0],
  [64, 0.5], [67, 0.5], [72, 1.0],
  [71, 0.5], [69, 0.5], [67, 0.5], [65, 0.5],
  [64, 0.75], [62, 0.25], [60, 1.0],
  [65, 0.5], [65, 0.5], [69, 1.0],
  [67, 0.5], [64, 0.5], [60, 1.0],
  [62, 0.5], [65, 0.5], [67, 0.5], [71, 0.5],
  [72, 1.0], [72, 0.5], [0, 0.5],
];

class ComedyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private isPlaying = false;
  private muted = false;
  private volume = 0.7;
  private trackId: MusicTrackId = 'penguin';
  private timerId: number | null = null;
  private melodyIndex = 0;
  private bassIndex = 0;
  private beatCount = 0;
  private onBeat: ((beat: number) => void) | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay rejection before gesture
      });
    }
    return this.ctx;
  }

  public setOnBeat(cb: ((beat: number) => void) | null) {
    this.onBeat = cb;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public getTrack(): MusicTrackId {
    return this.trackId;
  }

  public setTrack(id: MusicTrackId) {
    this.trackId = id;
    this.melodyIndex = 0;
    this.bassIndex = 0;
    if (this.isPlaying) {
      this.stopLoop();
      this.startLoop();
    }
  }

  public start(trackId?: MusicTrackId) {
    if (trackId) {
      this.trackId = trackId;
    }
    const ctx = this.ensureContext();
    if (ctx && this.masterGain) {
      this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, ctx.currentTime, 0.02);
    }
    if (this.isPlaying) return;
    this.isPlaying = true;
    this.melodyIndex = 0;
    this.bassIndex = 0;
    this.beatCount = 0;
    this.startLoop();
  }

  public stop() {
    this.isPlaying = false;
    this.stopLoop();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.masterGain.gain.setValueAtTime(0, this.ctx.currentTime);
    }
  }

  private prepareSfx(): { ctx: AudioContext; gain: GainNode } | null {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return null;
    this.masterGain.gain.cancelScheduledValues(ctx.currentTime);
    this.masterGain.gain.setValueAtTime(this.muted ? 0 : this.volume, ctx.currentTime);
    return { ctx, gain: this.masterGain };
  }

  private stopLoop() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
  }

  private startLoop() {
    const meta = MUSIC_TRACKS.find((t) => t.id === this.trackId) ?? MUSIC_TRACKS[0];
    const beatSec = 60 / meta.bpm;
    const melody =
      this.trackId === 'penguin'
        ? PENGUIN_MELODY
        : this.trackId === 'christmas'
          ? CHRISTMAS_MELODY
          : FANFARE_MELODY;

    const scheduleStep = () => {
      if (!this.isPlaying) return;
      const ctx = this.ensureContext();
      const [note, beats] = melody[this.melodyIndex % melody.length];
      const durSec = beats * beatSec;

      if (ctx && this.masterGain) {
        const now = ctx.currentTime + 0.01;
        // Lead melody voice
        if (note > 0) {
          this.playLeadNote(ctx, this.masterGain, midiToFreq(note), now, durSec * 0.78);
        }

        // Oom-pah bass & rhythmic percussion
        const bassStep = PENGUIN_BASS[this.bassIndex % PENGUIN_BASS.length];
        if (this.melodyIndex % 2 === 0 && bassStep[0] > 0) {
          this.playTubaBass(ctx, this.masterGain, midiToFreq(bassStep[0]), now, beatSec * 0.42);
        }

        // Percussion accent
        if (this.trackId === 'christmas') {
          if (this.melodyIndex % 2 === 0) {
            this.playBellShimmer(ctx, this.masterGain, now, 0.09);
          }
        } else if (this.melodyIndex % 2 === 1) {
          this.playWoodblock(ctx, this.masterGain, now, this.trackId === 'penguin' ? 880 : 620);
        }

        // Playful comic quack accent every 16 melody steps on Penguin Dance!
        if (this.trackId === 'penguin' && this.melodyIndex % 16 === 15) {
          this.playMiniQuack(ctx, this.masterGain, now + durSec * 0.25);
        }
      }

      if (this.melodyIndex % 2 === 0 && this.onBeat) {
        this.beatCount += 1;
        this.onBeat(this.beatCount);
      }

      this.melodyIndex = (this.melodyIndex + 1) % melody.length;
      this.bassIndex = (this.bassIndex + 1) % PENGUIN_BASS.length;

      this.timerId = window.setTimeout(scheduleStep, durSec * 1000);
    };

    scheduleStep();
  }

  private playLeadNote(ctx: AudioContext, dest: AudioNode, freq: number, start: number, dur: number) {
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    if (this.trackId === 'penguin') {
      // Accordion / cheeky comedy horn feel
      osc.type = 'sawtooth';
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(freq * 1.005, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(2200, start);
    } else if (this.trackId === 'christmas') {
      // Bright glockenspiel / toy keyboard
      osc.type = 'triangle';
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(freq * 2, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(4200, start);
    } else {
      // Theatrical warm brass fanfare
      osc.type = 'sawtooth';
      osc2.type = 'square';
      osc2.frequency.setValueAtTime(freq * 0.5, start);
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1600, start);
      filter.frequency.exponentialRampToValueAtTime(2800, start + 0.08);
    }

    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    osc.start(start);
    osc2.start(start);
    osc.stop(start + dur + 0.03);
    osc2.stop(start + dur + 0.03);
  }

  private playTubaBass(ctx: AudioContext, dest: AudioNode, freq: number, start: number, dur: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.96, start + dur);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.18, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  private playWoodblock(ctx: AudioContext, dest: AudioNode, start: number, freq: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.6, start + 0.055);
    gain.gain.setValueAtTime(0.09, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.06);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + 0.07);
  }

  private playBellShimmer(ctx: AudioContext, dest: AudioNode, start: number, peak = 0.07) {
    const bufferSize = Math.floor(ctx.sampleRate * 0.09);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5200;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(peak, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.09);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(start);
  }

  private playMiniQuack(ctx: AudioContext, dest: AudioNode, start: number) {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(340, start);
    osc.frequency.exponentialRampToValueAtTime(210, start + 0.14);
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1100, start);
    filter.Q.value = 4.5;
    gain.gain.setValueAtTime(0.001, start);
    gain.gain.linearRampToValueAtTime(0.14, start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.16);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + 0.18);
  }

  // --- LIVE ONE-SHOT COMEDY SOUND EFFECTS ---

  public playDuckHonk() {
    const ready = this.prepareSfx();
    if (!ready) return;
    const { ctx, gain: master } = ready;
    const now = ctx.currentTime;
    [0, 0.17].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const base = idx === 0 ? 410 : 470;
      osc.frequency.setValueAtTime(base, now + offset);
      osc.frequency.exponentialRampToValueAtTime(base * 0.56, now + offset + 0.13);
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1250, now + offset);
      filter.Q.value = 3.8;
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.28, now + offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
      osc.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      osc.start(now + offset);
      osc.stop(now + offset + 0.16);
    });
  }

  public playBaDumTss() {
    const ready = this.prepareSfx();
    if (!ready) return;
    const { ctx, gain: master } = ready;
    const now = ctx.currentTime;
    // Ba
    this.playTom(ctx, master, 175, now, 0.16);
    // Dum
    this.playTom(ctx, master, 125, now + 0.22, 0.22);
    // Tss
    const dur = 0.7;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 3400;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, now + 0.44);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44 + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now + 0.44);
  }

  private playTom(ctx: AudioContext, dest: AudioNode, freq: number, start: number, dur: number) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 1.4, start);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.65, start + dur);
    gain.gain.setValueAtTime(0.32, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  public playSlideWhistle() {
    const ready = this.prepareSfx();
    if (!ready) return;
    const { ctx, gain: master } = ready;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(1650, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.56);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 0.62);
  }

  public playSleighBells() {
    const ready = this.prepareSfx();
    if (!ready) return;
    const { ctx, gain: master } = ready;
    const now = ctx.currentTime;
    const notes = [1046, 1318, 1568, 2093];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + 0.48);
    });
    this.playBellShimmer(ctx, master, now + 0.04, 0.14);
    this.playBellShimmer(ctx, master, now + 0.18, 0.12);
  }

  public playApplause() {
    const ready = this.prepareSfx();
    if (!ready) return;
    const { ctx, gain: master } = ready;
    const now = ctx.currentTime;
    const dur = 1.65;
    const bufferSize = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      const t = i / ctx.sampleRate;
      const flutter = 0.6 + 0.4 * Math.sin(t * 28) * Math.sin(t * 41);
      const env = Math.min(1, t / 0.12) * Math.exp(-Math.max(0, t - 0.55) * 2.1);
      data[i] = (Math.random() * 2 - 1) * flutter * env;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1400;
    filter.Q.value = 0.7;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.28, now);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    noise.start(now);
  }
}

export const comedyAudio = new ComedyAudioEngine();
