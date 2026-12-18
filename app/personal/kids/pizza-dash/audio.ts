export type Sound =
  | "tap"
  | "go"
  | "lane"
  | "jump"
  | "slide"
  | "coin"
  | "slice"
  | "pizza"
  | "hit"
  | "shield"
  | "over"
  | "record"
  | "zone"
  | "tick";

const pitch = (midi: number) => 440 * 2 ** ((midi - 69) / 12);
const slices = [62, 64, 66, 67, 69, 71, 73, 74];
const coins = [74, 78, 81, 83, 86, 83, 81, 78];

// Each bar has a bass note, three upper voices, and [sixteenth, MIDI note]
// pairs for the melody. The same little call gets a new answer in each world.
const bars = [
  {
    bass: 38,
    chord: [57, 62, 66],
    tune: [
      [0, 69],
      [3, 71],
      [6, 74],
      [10, 69],
      [12, 66],
    ],
  },
  {
    bass: 35,
    chord: [59, 62, 66],
    tune: [
      [2, 62],
      [4, 66],
      [8, 71],
      [14, 69],
    ],
  },
  {
    bass: 43,
    chord: [59, 62, 67],
    tune: [
      [0, 67],
      [3, 71],
      [6, 74],
      [10, 76],
      [12, 74],
    ],
  },
  {
    bass: 45,
    chord: [57, 61, 64],
    tune: [
      [2, 73],
      [4, 69],
      [8, 64],
    ],
  },
  {
    bass: 38,
    chord: [57, 62, 66],
    tune: [
      [0, 69],
      [3, 71],
      [6, 74],
      [8, 76],
      [12, 78],
    ],
  },
  {
    bass: 43,
    chord: [59, 62, 67],
    tune: [
      [0, 79],
      [6, 78],
      [10, 74],
      [12, 71],
    ],
  },
  {
    bass: 40,
    chord: [59, 64, 67],
    tune: [
      [0, 67],
      [3, 71],
      [6, 76],
      [10, 74],
      [12, 71],
    ],
  },
  {
    bass: 45,
    chord: [57, 61, 64],
    tune: [
      [0, 69],
      [4, 64],
      [6, 66],
      [8, 69],
      [14, 73],
    ],
  },
];

class Instrument {
  constructor(
    private ctx: AudioContext,
    private noise: AudioBuffer,
    readonly output: GainNode,
  ) {}

  private envelope(at: number, length: number, volume: number, attack: number) {
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(volume, at + attack);
    amp.gain.exponentialRampToValueAtTime(volume * 0.14, at + length * 0.62);
    amp.gain.linearRampToValueAtTime(0, at + length);
    amp.connect(this.output);
    return amp;
  }

  tone(
    wave: OscillatorType,
    hz: number,
    at: number,
    length: number,
    volume: number,
    to = hz,
    attack = 0.004,
  ) {
    const osc = this.ctx.createOscillator();
    osc.type = wave;
    osc.frequency.setValueAtTime(hz, at);
    if (to !== hz) osc.frequency.exponentialRampToValueAtTime(to, at + length * 0.82);
    osc.connect(this.envelope(at, length, volume, attack));
    osc.start(at);
    osc.stop(at + length);
  }

  hiss(at: number, length: number, volume: number, hz: number, to = hz, attack = 0.004) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 0.75;
    filter.frequency.setValueAtTime(hz, at);
    filter.frequency.exponentialRampToValueAtTime(to, at + length);
    source.connect(filter).connect(this.envelope(at, length, volume, attack));
    source.start(at, Math.random() * 0.25, length);
  }

  bell(midi: number, at: number, length: number, volume: number) {
    const f = pitch(midi);
    this.tone("sine", f, at, length, volume);
    this.tone("sine", f * 2.01, at, length * 0.52, volume * 0.38);
    this.tone("sine", f * 3.98, at, length * 0.18, volume * 0.16);
  }
}

function musicStep(band: Instrument, zone: number, step: number, at: number) {
  const bar = Math.floor(step / 16);
  const i = step % 16;
  const { bass, chord, tune } = bars[bar % bars.length];
  const snow = zone === 1,
    space = zone === 2;
  const fill = bar % 4 === 3 && i >= 12;
  const variation = bar % 16 >= 8;
  const strong = i % 4 === 0;

  // Pocket drums, with a small pickup going into the next phrase.
  if (i === 0 || i === 8 || (space && strong) || (i === 6 && bar % 2)) {
    band.tone("sine", 152, at, 0.14, 0.105, 42);
  }
  if (i === 4 || i === 12 || (fill && i === 15)) {
    band.hiss(at, 0.12, snow ? 0.047 : 0.029, 3000, 1200);
    band.tone("sine", snow ? 230 : 440, at, 0.076, 0.033, 154);
  }
  if (i % 4 === 2 || (bar >= 2 && !strong && i % 2)) {
    band.hiss(at, i % 2 ? 0.04 : 0.084, i % 2 ? 0.009 : 0.02, 7300);
  }
  if (i === 0 || i === 6 || i === 10 || (variation && i === 14)) {
    const note = i === 6 ? bass + 7 : i === 14 ? bass + 12 : bass;
    band.tone("triangle", pitch(note), at, i === 0 ? 0.47 : 0.32, 0.084);
  }

  // Offbeat ukulele strums, glistening ice chords, then rolling synth arpeggios.
  if (space) {
    if (i % 2 === 0) {
      const arpeggio = [0, 1, 2, 1, 2, 0, 1, 2];
      band.tone("triangle", pitch(chord[arpeggio[i / 2]]), at, 0.32, 0.028);
    }
  } else if (i === 2 || i === 10 || (!snow && i === 14 && !fill)) {
    chord.forEach((note, voice) => {
      band.tone(snow ? "sine" : "triangle", pitch(note), at + voice * 0.012, snow ? 0.52 : 0.16, 0.023);
    });
  }
  for (const [beat, note] of tune) {
    if (beat !== i) continue;
    if (variation && bar % 2 && i < 8) break;
    if (snow) band.bell(note, at, 0.55, 0.039);
    else if (space) {
      band.tone("triangle", pitch(note), at, 0.35, 0.039, pitch(note) * 1.008, 0.024);
      band.tone("sine", pitch(note + 12), at + 0.19, 0.38, 0.012);
    } else {
      band.tone("sine", pitch(note), at, 0.34, 0.046);
      band.tone("sine", pitch(note) * 3, at, 0.08, 0.014);
    }
  }
}

export class DashAudio {
  private ctx?: AudioContext;
  private noise?: AudioBuffer;
  private effects?: Instrument;
  private music?: Instrument;
  private timer?: number;
  private muted = false;
  private playing = false;
  private zone = 0;
  private next = 0;
  private step = 0;

  unlock() {
    try {
      if (!this.ctx) {
        const ctx = (this.ctx = new AudioContext());
        const noise = (this.noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate));
        const channel = noise.getChannelData(0);
        for (let i = 0; i < channel.length; i++) channel[i] = Math.random() * 2 - 1;
        const out = ctx.createGain();
        out.gain.value = this.muted ? 0 : 1;
        out.connect(ctx.destination);
        this.effects = new Instrument(ctx, noise, out);
      }
      if (this.ctx.state !== "running") void this.ctx.resume().catch(() => {});
      if (this.playing) this.play(this.zone);
    } catch {
      // Audio may be unavailable in private or embedded browsers.
    }
  }

  mute(muted: boolean) {
    this.muted = muted;
    if (this.ctx) this.effects?.output.gain.setTargetAtTime(muted ? 0 : 1, this.ctx.currentTime, 0.008);
    if (muted) this.stopMusic();
    else if (this.playing) this.play(this.zone);
  }

  play(zone: number) {
    this.playing = true;
    if (this.zone !== zone) {
      this.stopMusic();
      this.zone = zone;
      this.step = 0;
    }
    const ctx = this.ctx;
    if (!ctx || !this.noise || this.muted || this.music) return;
    const out = ctx.createGain();
    out.connect(ctx.destination);
    const band = (this.music = new Instrument(ctx, this.noise, out));
    this.next = ctx.currentTime + 0.055;
    const interval = 15 / [120, 132, 140][zone];
    const schedule = () => {
      // Keep the musical clock independent of rendering. Drop a stalled frame's
      // backlog instead of firing a whole phrase on return from the background.
      this.next = Math.max(this.next, ctx.currentTime);
      while (this.next < ctx.currentTime + 0.16) {
        const swing = zone === 0 && this.step % 2 ? interval * 0.13 : 0;
        musicStep(band, zone, this.step++, this.next + swing);
        this.next += interval;
      }
    };
    schedule();
    this.timer = window.setInterval(schedule, 60);
  }

  private stopMusic() {
    window.clearInterval(this.timer);
    this.timer = undefined;
    if (this.ctx) this.music?.output.gain.setTargetAtTime(0, this.ctx.currentTime, 0.012);
    this.music = undefined;
  }

  pause() {
    this.playing = false;
    this.stopMusic();
  }

  dispose() {
    this.pause();
    if (this.ctx) void this.ctx.close().catch(() => {});
    this.ctx = this.noise = this.effects = undefined;
    this.step = 0;
  }

  fx(name: Sound, index = 1) {
    const s = this.effects;
    if (!s || !this.ctx || this.muted) return;
    const t = this.ctx.currentTime;
    const flourish = (notes: number[], gap: number, delay = 0) =>
      notes.forEach((note, i) => s.bell(note, t + delay + i * gap, 0.42, 0.092));
    switch (name) {
      case "tap":
        s.tone("sine", 510, t, 0.09, 0.1, 860);
        break;
      case "tick":
        s.bell(74, t, 0.16, 0.11);
        break;
      case "go":
        flourish([69, 74, 81], 0.073);
        break;
      case "lane":
        s.hiss(t, 0.14, 0.065, 2200, 670, 0.03);
        break;
      case "jump":
        s.tone("sine", 310, t, 0.28, 0.092, 1080);
        s.tone("triangle", 155, t, 0.12, 0.075, 420);
        break;
      case "slide":
        s.hiss(t, 0.42, 0.095, 3600, 450, 0.036);
        s.tone("sine", 370, t, 0.2, 0.07, 130);
        break;
      case "coin":
        s.bell(coins[(Math.max(1, index) - 1) % coins.length], t, 0.18, 0.068);
        break;
      case "slice": {
        const note = slices[Math.max(1, Math.min(8, index)) - 1];
        s.bell(note, t, 0.45, 0.14);
        s.bell(note + 12, t + 0.072, 0.32, 0.056);
        break;
      }
      case "pizza":
        s.hiss(t, 0.63, 0.095, 300, 4700, 0.25);
        flourish([66, 69, 74, 78, 81, 86], 0.072, 0.12);
        break;
      case "hit":
        s.hiss(t, 0.22, 0.12, 1500, 250);
        s.tone("triangle", 240, t, 0.3, 0.14, 62);
        break;
      case "shield":
        flourish([78, 81, 86, 81], 0.053);
        break;
      case "over":
        flourish([74, 71, 69, 66, 62], 0.15);
        break;
      case "record":
        flourish([62, 66, 69, 74, 78, 76, 81], 0.093);
        flourish([69, 74, 78], 0.035, 0.84);
        break;
      case "zone":
        s.hiss(t, 0.57, 0.075, 700, 4100, 0.24);
        flourish([69, 71, 74, 81], 0.11);
    }
  }
}
