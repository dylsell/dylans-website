import type { Lie } from "./terrain";

const random = (a: number, b: number) => a + Math.random() * (b - a);

/** A small outdoor sound field. All sources are synthesized locally. */
function courseSound(ctx: AudioContext) {
  const master = ctx.createGain();
  master.gain.value = 0.72;
  master.connect(ctx.destination);

  const strike = ctx.createGain();
  strike.connect(master);
  // Quiet, asymmetric returns from the tree line. No feedback or indoor tail.
  for (const [delay, volume, pan] of [
    [0.069, 0.093, -0.68],
    [0.124, 0.052, 0.59],
    [0.181, 0.031, -0.19],
  ]) {
    const echo = ctx.createDelay(0.22);
    const filter = ctx.createBiquadFilter();
    const level = ctx.createGain();
    const stereo = ctx.createStereoPanner();
    echo.delayTime.value = delay;
    filter.frequency.value = 3100;
    level.gain.value = volume;
    stereo.pan.value = pan;
    strike.connect(echo).connect(filter).connect(level).connect(stereo).connect(master);
  }

  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const channel = noise.getChannelData(0);
  for (let i = 0; i < channel.length; i++) channel[i] = random(-1, 1);

  // Independently gusting air and moving leaves on either side of the fairway.
  for (const [pan, frequency, amplitude, rate] of [
    [-0.63, 310, 0.044, 0.066],
    [0.7, 485, 0.033, 0.094],
    [0.12, 1720, 0.009, 0.147],
  ]) {
    const air = ctx.createBufferSource();
    air.buffer = noise;
    air.loop = true;
    air.playbackRate.value = random(0.72, 1.11);
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = frequency;
    filter.Q.value = 0.84;
    const gain = ctx.createGain();
    gain.gain.value = amplitude;
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = pan;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = rate;
    const depth = ctx.createGain();
    depth.gain.value = amplitude * 0.39;
    lfo.connect(depth).connect(gain.gain);
    lfo.start();
    air.connect(filter).connect(gain).connect(stereo).connect(master);
    air.start(0, random(0, 2));
  }

  function envelope(at: number, duration: number, peak: number, attack: number, bus: AudioNode) {
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(peak, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration);
    gain.connect(bus);
    return gain;
  }

  function ring(at: number, frequency: number, end: number, duration: number, level: number) {
    const source = ctx.createOscillator();
    source.frequency.setValueAtTime(frequency, at);
    source.frequency.exponentialRampToValueAtTime(end, at + duration * 0.55);
    source.connect(envelope(at, duration, level, 0.0007, strike));
    source.start(at);
    source.stop(at + duration);
  }

  function rush(
    at: number,
    frequency: number,
    end: number,
    duration: number,
    level: number,
    attack = 0.001,
  ) {
    const source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(frequency, at);
    filter.frequency.exponentialRampToValueAtTime(end, at + duration);
    filter.Q.value = 0.91;
    source.connect(filter).connect(envelope(at, duration, level, attack, strike));
    source.start(at, random(0, 2));
    source.stop(at + duration);
  }

  function birdsong() {
    const stereo = ctx.createStereoPanner();
    stereo.pan.value = random(-0.92, 0.92);
    stereo.connect(master);
    const base = random(1780, 2760);
    const count = Math.floor(random(2, 5));
    let at = ctx.currentTime + 0.04;
    for (let i = 0; i < count; i++) {
      const bird = ctx.createOscillator();
      const duration = random(0.105, 0.215);
      const pitch = base * random(0.9, 1.08);
      bird.frequency.setValueAtTime(pitch, at);
      bird.frequency.exponentialRampToValueAtTime(pitch * 1.24, at + duration * 0.2);
      bird.frequency.exponentialRampToValueAtTime(pitch * 0.76, at + duration * 0.88);
      bird.connect(envelope(at, duration, random(0.003, 0.007), duration * 0.18, stereo));
      bird.start(at);
      bird.stop(at + duration);
      at += duration + random(0.013, 0.15);
    }
  }

  function hit(club: number, lie: Lie, power: number) {
    const t = ctx.currentTime;
    const energy = 0.21 + 0.79 * Math.sqrt(Math.max(0, Math.min(1, power)));
    const pitch = random(0.964, 1.034);
    if (club === 13) {
      rush(t, 2900, 1550, 0.038, 0.37 * energy);
      ring(t, 575 * pitch, 425, 0.048, 0.24 * energy);
      ring(t, 1780 * pitch, 1650, 0.069, 0.114 * energy);
      rush(t + 0.018, 670, 240, 0.64, 0.045 * energy, 0.04);
      return;
    }

    const wood = club < 3;
    const level = energy * (lie === "sand" ? 0.44 : 1);
    // Separate the initial compression, the clubface ring and the trailing air.
    rush(t, 4700, 1750, 0.072, 0.85 * level);
    rush(t, 1030, 420, 0.11, 0.63 * level);
    ring(t, 308 * pitch, 113, 0.088, 0.33 * level);
    ring(t, 1140 * pitch, 835, 0.054, 0.172 * level);
    if (wood) {
      const body = pitch * (1 + club * 0.075);
      ring(t, 2670 * body, 2610 * body, 0.215, 0.131 * level);
      ring(t, 4230 * body, 4140 * body, 0.185, 0.071 * level);
      ring(t, 5860 * body, 5640 * body, 0.093, 0.044 * level);
    } else {
      ring(t, 3530 * pitch, 3230 * pitch, 0.104, 0.115 * level);
      ring(t, 1940 * pitch, 1850, 0.069, 0.069 * level);
    }
    rush(t + 0.001, 1150, 160, 0.34, energy * 0.225, 0.017);
    if (lie === "sand") {
      rush(t, 690, 220, 0.31, 0.68 * energy, 0.016);
      rush(t + 0.01, 3850, 760, 0.57, 0.31 * energy, 0.043);
    } else if (lie !== "tee") {
      rush(t + 0.01, 1640, 450, 0.24, (lie === "rough" ? 0.35 : 0.19) * energy, 0.01);
    }
  }

  function land(lie: Lie) {
    const t = ctx.currentTime;
    if (lie === "water") {
      rush(t, 890, 220, 0.27, 0.52, 0.007);
      rush(t + 0.015, 2400, 800, 0.56, 0.31, 0.041);
      for (let i = 0; i < 8; i++) {
        const bubble = random(370, 1280);
        ring(t + random(0.036, 0.27), bubble, bubble * 1.79, 0.071, 0.026);
      }
      return;
    }
    const soft = lie === "sand" || lie === "rough" || lie === "woods";
    rush(t, soft ? 680 : 1080, 260, 0.14, 0.361);
    ring(t, random(182, 211), 90, 0.112, soft ? 0.063 : 0.134);
    if (soft) rush(t, 3030, 860, 0.31, 0.111, 0.012);
    else rush(t + 0.097, 690, 255, 0.11, 0.123);
  }

  function cup() {
    const at = ctx.currentTime;
    // Lip, hollow liner, bottom, then a short diminishing rattle.
    for (const [delay, level, pitch] of [
      [0, 0.46, 1.47],
      [0.058, 1, 1],
      [0.111, 0.55, 1.1],
      [0.15, 0.43, 0.92],
      [0.182, 0.25, 1.12],
      [0.208, 0.15, 1],
    ]) {
      const t = at + delay;
      rush(t, 2140, 940, 0.054, 0.49 * level);
      ring(t, 367 * pitch, 289 * pitch, 0.128, 0.32 * level);
      ring(t, 908 * pitch, 850 * pitch, 0.103, 0.19 * level);
      ring(t, 2410 * pitch, 2360 * pitch, 0.084, 0.081 * level);
    }
  }
  return { master, birdsong, hit, land, cup };
}

/** No AudioContext is opened until the first user gesture. */
export function golfAudio() {
  let ctx: AudioContext | undefined;
  let sound: ReturnType<typeof courseSound> | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let disabled = false;
  let disposed = false;
  let unlocked = false;

  function updateVolume() {
    if (!ctx || !sound) return;
    const volume = sound.master.gain;
    volume.cancelScheduledValues(ctx.currentTime);
    volume.setTargetAtTime(disabled || document.hidden ? 0 : 0.72, ctx.currentTime, 0.009);
  }

  function nextBird(delay: number) {
    timer = setTimeout(() => {
      timer = undefined;
      if (disposed || disabled) return;
      if (ctx?.state === "running" && !document.hidden) sound?.birdsong();
      nextBird(random(11500, 31300));
    }, delay);
  }

  function unlock() {
    if (disposed || typeof AudioContext === "undefined") return;
    unlocked = true;
    if (disabled) return;
    try {
      ctx ??= new AudioContext({ latencyHint: "interactive" });
      if (!sound) {
        sound = courseSound(ctx);
        document.addEventListener("visibilitychange", updateVolume);
        updateVolume();
      }
      if (ctx.state !== "running") void ctx.resume().catch(() => {});
      if (timer === undefined) nextBird(random(3800, 8100));
    } catch {
      // Audio devices may be unavailable. Gameplay remains independent of audio.
      void ctx?.close().catch(() => {});
      ctx = sound = undefined;
    }
  }

  function mute(value: boolean) {
    disabled = value;
    if (disabled) {
      clearTimeout(timer);
      timer = undefined;
    }
    if (!disabled && unlocked) unlock();
    updateVolume();
  }

  function dispose() {
    disposed = true;
    clearTimeout(timer);
    if (sound) document.removeEventListener("visibilitychange", updateVolume);
    sound?.master.disconnect();
    void ctx?.close().catch(() => {});
    ctx = sound = undefined;
  }

  return {
    unlock,
    mute,
    dispose,
    hit(club: number, lie: Lie, power: number) {
      if (!disabled) sound?.hit(club, lie, power);
    },
    land(lie: Lie) {
      if (!disabled) sound?.land(lie);
    },
    cup() {
      if (!disabled) sound?.cup();
    },
  };
}
