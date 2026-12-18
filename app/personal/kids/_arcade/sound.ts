"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { ArcadeVoice, prepareVoice } from "./voice";
import { savedProfile, type GameId } from "./catalog";

const key = "bradley-arcade-sound-v1";
const scale = [261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 784, 880, 1046.5];
const tunes = [
  [5, 7, 8, -1, 7, 5, 3, -1, 4, 5, -1, 6, 5, -1, 3, -1],
  [3, -1, 4, 5, 7, -1, 5, -1, 6, 5, -1, 4, 3, -1, 1, -1],
  [5, 5, -1, 3, 7, -1, 8, -1, 6, -1, 4, 5, 3, -1, 4, -1],
];

function note(ctx: AudioContext, pitch: number, time: number, duration: number, volume: number) {
  const osc = ctx.createOscillator(),
    gain = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.value = pitch;
  gain.gain.setValueAtTime(0, time);
  gain.gain.linearRampToValueAtTime(volume, time + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(time);
  osc.stop(time + duration + 0.01);
}

export function useSound(id?: GameId) {
  // Undefined until the saved sound preference has been read.
  const [muted, setMuted] = useState<boolean>();
  const [music, setMusic] = useState(true);
  const context = useRef<AudioContext | null>(null);
  const quiet = useRef(false);
  const melody = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const voice = useRef<ArcadeVoice | null>(null);
  const hush = useCallback(() => voice.current?.hush(), []);
  const stopMusic = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);
  const stop = useCallback(() => {
    stopMusic();
    hush();
    if (context.current) void context.current.close().catch(() => {});
    context.current = null;
  }, [stopMusic, hush]);
  useEffect(() => {
    let alive = true;
    const hidden = () => {
      if (document.hidden) hush();
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("pagehide", hush);
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        quiet.current =
          typeof saved.muted === "boolean" ? saved.muted : !!id && savedProfile(id).muted === true;
        melody.current = saved.music !== false;
      } catch {}
      setMuted(quiet.current);
      setMusic(melody.current);
      if (!quiet.current) prepareVoice(id, () => alive && !quiet.current);
    });
    return () => {
      alive = false;
      document.removeEventListener("visibilitychange", hidden);
      window.removeEventListener("pagehide", hush);
      cancelAnimationFrame(frame);
      stop();
    };
  }, [id, stop, hush]);
  const unlock = useCallback(() => {
    if (quiet.current) return;
    try {
      const ac = (context.current ??= new AudioContext());
      if (ac.state === "suspended") void ac.resume().catch(() => {});
      return ac;
    } catch {}
  }, []);
  // Start the context inside the gesture, before the first asynchronous cue.
  useEffect(() => {
    const prime = () => {
      unlock();
    };
    window.addEventListener("click", prime, true);
    window.addEventListener("keydown", prime, true);
    return () => {
      window.removeEventListener("click", prime, true);
      window.removeEventListener("keydown", prime, true);
    };
  }, [unlock]);
  const prepareInstruction = useCallback((text: string) => {
    if (quiet.current) return;
    const player = (voice.current ??= new ArcadeVoice());
    player.prepareInstruction(text);
  }, []);
  const speak = useCallback(
    (message: string) => {
      if (quiet.current || !message || document.hidden) return;
      const player = (voice.current ??= new ArcadeVoice());
      void player.say(message, unlock(), id);
    },
    [id, unlock],
  );
  const chime = useCallback(
    (...notes: number[]) => {
      const ac = unlock();
      if (ac)
        notes.forEach((n, i) => note(ac, scale[n % scale.length], ac.currentTime + 0.09 * i, 0.37, 0.12));
    },
    [unlock],
  );
  const play = useCallback(() => {
    const ac = unlock();
    if (!id || !ac || !melody.current || timer.current !== undefined) return;
    const pattern =
      tunes[id === "space-rescue" || id === "animals" ? 1 : id === "hockey" || id === "soccer" ? 2 : 0];
    const beat = id === "hockey" || id === "forest-run" ? 0.205 : 0.25;
    let next = ac.currentTime + 0.15,
      step = 0;
    // Schedule on the audio clock to keep a steady tempo even during a busy frame.
    timer.current = window.setInterval(() => {
      if (document.hidden) return;
      next = Math.max(next, ac.currentTime);
      while (next < ac.currentTime + 0.13) {
        const bar = Math.floor(step / 16) % 4;
        const base = [0, 4, 1, 3][bar];
        const n = pattern[step % 16];
        if (n >= 0 && (bar !== 3 || step % 2 === 0))
          note(ac, scale[n] * (bar === 1 ? 0.84 : 1), next, beat * 1.36, 0.032);
        if (step % 4 === 0) note(ac, scale[base] / 2, next, beat * 3, 0.055);
        if (step % 4 === 2) note(ac, scale[base + 3], next, 0.13, 0.026);
        next += beat;
        step++;
      }
    }, 80);
  }, [id, unlock]);
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ muted: quiet.current, music: melody.current }));
    } catch {}
  }
  function toggle(active = false) {
    quiet.current = !quiet.current;
    setMuted(quiet.current);
    save();
    if (quiet.current) stop();
    else {
      chime(5, 7);
      prepareVoice(id, () => !quiet.current && context.current !== null);
      if (active) play();
    }
    return quiet.current;
  }
  function toggleMusic(active = false) {
    melody.current = !melody.current;
    setMusic(melody.current);
    save();
    if (!melody.current) stopMusic();
    else if (active) play();
  }
  return {
    muted: muted ?? false,
    prepareInstruction: muted === false ? prepareInstruction : undefined,
    music,
    speak,
    hush,
    play,
    stopMusic,
    stop,
    chime,
    toggle,
    toggleMusic,
  };
}

export function useInstruction({ prepareInstruction }: ReturnType<typeof useSound>, text: string) {
  useEffect(() => {
    prepareInstruction?.(text);
  }, [prepareInstruction, text]);
}
