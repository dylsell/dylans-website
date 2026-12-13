"use client";
import { useCallback, useEffect, useRef, useState } from "react";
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

function hush() {
  try {
    window.speechSynthesis?.cancel();
  } catch {}
}

export function useSound(id?: GameId) {
  const [muted, setMuted] = useState(false);
  const [music, setMusic] = useState(true);
  const context = useRef<AudioContext | null>(null);
  const quiet = useRef(false);
  const melody = useRef(true);
  const timer = useRef<number | undefined>(undefined);
  const stopMusic = useCallback(() => {
    window.clearInterval(timer.current);
    timer.current = undefined;
  }, []);
  const stop = useCallback(() => {
    stopMusic();
    hush();
    if (context.current) void context.current.close().catch(() => {});
    context.current = null;
  }, [stopMusic]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(key) || "{}");
        quiet.current =
          typeof saved.muted === "boolean" ? saved.muted : !!id && savedProfile(id).muted === true;
        melody.current = saved.music !== false;
        setMuted(quiet.current);
        setMusic(melody.current);
      } catch {}
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [id, stop]);
  const speak = useCallback((message: string) => {
    if (quiet.current || !message || document.hidden) return;
    try {
      const synth = window.speechSynthesis;
      const line = new SpeechSynthesisUtterance(message);
      const en = synth.getVoices().filter((v) => v.localService && v.lang.startsWith("en"));
      const voice =
        en.find((v) => v.lang === "en-US" && /Samantha|Ava|Zoe|Jenny/.test(v.name)) ??
        en.find((v) => v.lang === "en-US") ??
        en[0];
      if (voice) line.voice = voice;
      line.lang = "en-US";
      line.rate = 0.9;
      line.pitch = 1.09;
      line.volume = 0.9;
      synth.cancel();
      synth.resume();
      synth.speak(line);
    } catch {
      /* Every cue also has a visible equivalent. */
    }
  }, []);
  const unlock = useCallback(() => {
    if (quiet.current) return;
    try {
      const ac = (context.current ??= new AudioContext());
      if (ac.state === "suspended") void ac.resume().catch(() => {});
      return ac;
    } catch {}
  }, []);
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
  return { muted, music, speak, play, stopMusic, stop, chime, toggle, toggleMusic };
}
