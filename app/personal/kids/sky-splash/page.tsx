"use client";
import Link from "next/link";
import { useEffect, useRef, useState, useCallback } from "react";
import { earnStars, home } from "../_arcade/catalog";
import { controls, flight, heights, steer, tick, type Command } from "./flight";
import { listen, type MicState } from "./radio";
import { paint } from "./sky";
import { useSound } from "../_arcade/sound";
import "./sky.css";

const keys: Record<string, Command> = {
  ArrowUp: "Up",
  ArrowDown: "Down",
  ArrowLeft: "Slower",
  ArrowRight: "Faster",
  " ": "Spray",
  Enter: "Go",
  Escape: "Pause",
};

export default function SkySplash() {
  const { chime } = useSound("sky-splash");
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef(flight());
  const [hud, setHud] = useState(flight);
  const [radio, setRadio] = useState<MicState>({ stage: "off" });
  const meter = useRef<HTMLMeterElement>(null);
  const [heard, setHeard] = useState("");
  const stop = useRef<() => void>(undefined);
  const active = radio.stage !== "off";
  const mute = useCallback(() => {
    stop.current?.();
    stop.current = undefined;
    setRadio({ stage: "off" });
    setHeard("");
  }, []);
  const command = useCallback(
    (action: Command) => {
      const f = game.current;
      steer(f, action);
      if (f.phase !== "paused")
        chime(action === "Spray" ? 9 : action === "Down" || action === "Slower" ? 2 : 5);
      if (f.phase === "paused") mute();
      setHud({ ...f });
    },
    [mute, chime],
  );
  function toggle(device = "") {
    mute();
    if (!active || device)
      stop.current = listen(
        device,
        setRadio,
        (c) => {
          setHeard(c);
          command(c);
        },
        (value) => {
          if (meter.current) meter.current.value = value;
        },
        () => setHeard("Try again"),
      );
  }
  useEffect(() => {
    const el = canvas.current!;
    const ctx = el.getContext("2d")!;
    const f = game.current;
    function resize() {
      const ratio = Math.min(2, devicePixelRatio);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(el);
    let id = 0,
      last = performance.now();
    function frame(now: number) {
      const saved = f.saved,
        phase = f.phase,
        ready = f.approach >= 0.75,
        splash = !!f.splash;
      tick(f, Math.min(0.08, (now - last) / 1000));
      last = now;
      if (saved !== f.saved) chime(5, 7, 9);
      if (saved !== f.saved) earnStars("sky-splash", [true, f.saved >= 3, f.saved === 5]);
      if (f.phase !== phase) mute();
      if (phase !== f.phase || ready !== f.approach >= 0.75 || splash !== !!f.splash) setHud({ ...f });
      paint(ctx, f, el.clientWidth, el.clientHeight);
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    function key(e: KeyboardEvent) {
      if (e.target instanceof HTMLSelectElement) return;
      if (!keys[e.key] || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      if (
        (e.key === "Enter" || e.key === " ") &&
        (e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)
      )
        return;
      e.preventDefault();
      command(keys[e.key]);
    }
    function hide() {
      if (document.hidden) {
        mute();
        if (f.phase === "flying") command("Pause");
      }
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("keydown", key);
    return () => {
      cancelAnimationFrame(id);
      stop.current?.();
      observer.disconnect();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("keydown", key);
    };
  }, [command, mute, chime]);
  const practice = hud.phase === "practice",
    playing = hud.phase === "flying",
    won = hud.phase === "won";
  const diff = heights[hud.saved] - hud.height;
  const cue = hud.splash
    ? "Great splash!"
    : diff > 0
      ? "↑ Up"
      : diff < 0
        ? "↓ Down"
        : hud.approach >= 0.75
          ? "Spray water!"
          : "On target!";
  return (
    <main className="splashFlight">
      <canvas ref={canvas} aria-label="Fly the jet to save five islands" />
      <header>
        <Link href={home} aria-label="Back to Bradley’s Arcade">
          ‹ Arcade
        </Link>
        <span>★ {hud.saved} / 5</span>
        <button onClick={() => toggle()} aria-pressed={active}>
          <svg width="18" height="23" viewBox="0 0 18 24" fill="currentColor">
            <rect x="5" y="1" width="8" height="14" rx="4" />
            <path
              d="M2 10v2a7 7 0 0 0 14 0v-2M9 19v4M5 23h8"
              stroke="currentColor"
              strokeWidth="2"
              fill="none"
            />
          </svg>
          {radio.stage === "ready" ? "Mic on" : active ? "Cancel" : "Use mic"}
        </button>
        {playing && (
          <button onClick={() => command("Pause")} aria-label="Pause">
            Ⅱ
          </button>
        )}
      </header>
      <section aria-live="polite">
        <h1>{practice ? "Sky Splash" : playing ? cue : won ? "You did it, Bradley!" : "Paused"}</h1>
        {!playing && (
          <button className="launch" onClick={() => command("Go")}>
            {practice
              ? radio.stage === "ready"
                ? "Say “Go” or tap"
                : "Take off"
              : won
                ? "Fly again"
                : "Resume"}{" "}
            ▶
          </button>
        )}
        {practice && !active && !radio.message && <p>Tap Use mic to talk. Speech stays on this device.</p>}
        {radio.stage === "connecting" && <p>Allow microphone access to start.</p>}
        {radio.stage === "loading" && <p>Loading voice controls… 40 MB on first use.</p>}
        {radio.message && <p>{radio.message}</p>}
        {radio.stage === "ready" && (
          <p className="micPanel">
            <select aria-label="Microphone" value={radio.device} onChange={(e) => toggle(e.target.value)}>
              {radio.inputs?.map((d, i) => (
                <option key={d.deviceId} value={d.deviceId}>
                  {d.label || "Mic " + (i + 1)}
                </option>
              ))}
            </select>
            <meter aria-label="Mic level" ref={meter} min="0" max="1" />
          </p>
        )}
      </section>
      <footer>
        <div>
          <span>{["Low", "Middle", "High"][hud.height + 1]}</span>
          <b>
            {heard === "Try again"
              ? heard
              : active && heard
                ? "Heard “" + heard + "”"
                : active
                  ? "Say or tap"
                  : "Tap to fly"}
          </b>
          <span>{hud.speed * 100} mph</span>
        </div>
        <nav>
          {controls.map((name, i) => (
            <button key={name} onClick={() => command(name)} disabled={!practice && !playing}>
              <strong>{["↑", "↓", "💦", "−", "+"][i]}</strong>
              {name}
            </button>
          ))}
        </nav>
      </footer>
    </main>
  );
}
