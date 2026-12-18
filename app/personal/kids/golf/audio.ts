type Effect = "bird" | "putt" | "bank" | "sand" | "splash" | "cup";
const seconds: Record<Effect, number> = {
  bird: 0.68,
  putt: 0.14,
  bank: 0.12,
  sand: 0.32,
  splash: 0.52,
  cup: 0.48,
};

// Render the layers into one short mono clip on first use. Even the cup
// rattle needs just one playback node and no timers during the game.
function render(ctx: AudioContext, effect: Effect) {
  const rate = 24000;
  const buffer = ctx.createBuffer(1, Math.ceil(seconds[effect] * rate), rate);
  const samples = buffer.getChannelData(0);

  function tone(at: number, duration: number, hz: number, level: number, end = hz) {
    const start = Math.round(at * rate);
    const count = Math.round(duration * rate);
    let phase = 0;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const envelope =
        effect === "bird" ? Math.sin(Math.PI * t) ** 0.8 : Math.min(1, i / 16) * Math.exp(-6 * t);
      phase += (2 * Math.PI * (hz + (end - hz) * t)) / rate;
      samples[start + i] += level * envelope * Math.sin(phase);
    }
  }

  // Difference of two low-pass filters gives a band of grain or spray.
  function noise(at: number, duration: number, level: number, brightness: number, attack = 0.001) {
    const start = Math.round(at * rate);
    const count = Math.round(duration * rate);
    let fast = 0,
      slow = 0;
    for (let i = 0; i < count; i++) {
      const t = i / count;
      const input = Math.random() * 2 - 1;
      fast += (input - fast) * brightness * (1 - t * 0.7);
      slow += (input - slow) * brightness * 0.16;
      samples[start + i] += level * (fast - slow) * Math.min(1, i / (attack * rate)) * (1 - t) ** 3;
    }
  }

  switch (effect) {
    case "bird":
      // A single distant two-note whistle when stepping onto the course.
      tone(0.04, 0.23, 3370, 0.018, 3120);
      tone(0.32, 0.12, 2790, 0.014, 2820);
      tone(0.43, 0.21, 2820, 0.015, 2770);
      break;
    case "putt":
      noise(0, 0.026, 0.4, 0.94);
      tone(0, 0.048, 414, 0.21, 210);
      tone(0, 0.086, 1585, 0.14, 1530);
      tone(0.001, 0.128, 3580, 0.06);
      break;
    case "bank":
      noise(0, 0.038, 0.28, 0.68);
      tone(0, 0.105, 292, 0.24, 232);
      tone(0, 0.066, 827, 0.13);
      break;
    case "sand":
      noise(0, 0.21, 0.43, 0.43, 0.009);
      noise(0.025, 0.29, 0.14, 0.96, 0.045);
      break;
    case "splash":
      tone(0, 0.2, 165, 0.18, 70);
      noise(0, 0.35, 0.56, 0.32, 0.012);
      noise(0.05, 0.45, 0.2, 0.84, 0.06);
      for (const [at, hz] of [
        [0.072, 355],
        [0.14, 577],
        [0.21, 425],
        [0.32, 941],
      ]) {
        tone(at, 0.13, hz, 0.11 * (1 - at * 2), hz * 2.5);
      }
      break;
    case "cup":
      // The ball clips the rim, drops, then bounces at shortening intervals.
      tone(0, 0.13, 1830, 0.09);
      noise(0, 0.035, 0.24, 0.9);
      [0.092, 0.192, 0.26, 0.303, 0.333, 0.354].forEach((at, i) => {
        const strength = 0.71 ** i;
        noise(at, 0.042, 0.38 * strength, 0.78);
        tone(at, 0.116, 462 + i * 8, 0.22 * strength, 380);
        tone(at, 0.078, 1140 - i * 19, 0.14 * strength);
      });
      break;
  }
  return buffer;
}

const unit = (value: number) => (Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : 0);

export class GolfAudio {
  private context?: AudioContext;
  private muted = false;
  private clips = new Map<Effect, AudioBuffer>();
  private active = new Map<Effect, AudioBufferSourceNode>();

  unlock() {
    if (this.muted || typeof window === "undefined") return;
    try {
      const Context =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Context) return;
      const first = !this.context;
      const ctx = (this.context ??= new Context());
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      if (first) this.play("bird");
    } catch {
      // The complete course remains playable without audio.
    }
  }

  mute(muted: boolean) {
    this.muted = muted;
    if (muted) this.stop();
  }

  putt(power: number) {
    this.unlock();
    const force = unit(power);
    this.play("putt", 0.36 + 0.64 * force, 0.89 + 0.18 * force);
  }

  bank(speed: number) {
    const force = unit(speed);
    this.play("bank", 0.18 + 0.68 * force, 0.82 + force * 0.27);
  }

  sand() {
    this.play("sand");
  }

  splash() {
    this.play("splash");
  }

  cup() {
    this.play("cup");
  }

  private play(effect: Effect, volume = 1, pitch = 1) {
    const ctx = this.context;
    if (!ctx || this.muted || document.hidden || this.active.has(effect)) return;
    // Contact events can fire on consecutive physics ticks. Let each sound
    // finish once and drop collisions while the device is interrupted.
    if (effect !== "bird" && effect !== "putt" && ctx.state !== "running") return;
    try {
      const clip = this.clips.get(effect) ?? render(ctx, effect);
      this.clips.set(effect, clip);
      const source = ctx.createBufferSource();
      const gain = ctx.createGain();
      gain.gain.value = volume;
      source.buffer = clip;
      source.playbackRate.value = pitch;
      source.connect(gain).connect(ctx.destination);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (this.active.get(effect) === source) this.active.delete(effect);
      };
      source.start();
      this.active.set(effect, source);
    } catch {
      // An audio interruption must never interrupt a stroke.
    }
  }

  private stop() {
    for (const source of this.active.values()) {
      source.disconnect();
      source.stop();
    }
    this.active.clear();
  }

  dispose() {
    this.stop();
    this.clips.clear();
    if (this.context && this.context.state !== "closed") void this.context.close().catch(() => {});
    this.context = undefined;
  }
}
