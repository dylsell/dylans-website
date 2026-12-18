"use client";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { games, home, readStars, starCount, type GameId } from "./catalog";
import { useInstruction, useSound } from "./sound";

const paths = {
  back: "M20 12H4m7-7-7 7 7 7",
  home: "M3 11 12 3l9 8v9h-6v-6H9v6H3Z",
  full: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  small: "M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5",
  close: "m6 6 12 12M18 6 6 18",
  pause: "M8 5v14m8-14v14",
  play: "M6 4.5Q6 2 8 3l13 8q1.6 1 0 2L8 21Q6 22 6 19.5Z",
  sound: "M3 9h4l5-5v16l-5-5H3Zm13 0q3 3 0 6m3-10q6 7 0 14",
  silent: "M3 9h4l5-5v16l-5-5H3Zm13 .5 5 5m0-5-5 5",
  music: "M9 17V6l11-3v12M9 10l11-3M9 17c0 4-6 5-6 2s6-4 6-2Zm11-2c0 4-6 5-6 2s6-4 6-2Z",
  replay: "M4 10a8.5 8.5 0 1 1 1 7M4 4v6h6",
  up: "M12 21V4m-8 8 8-8 8 8",
  All: "M4 7Q5 4 9 5h6q4-1 5 2l2 10q0 4-3 2l-4-4H9l-4 4q-3 2-3-2ZM6 10h4M8 8v4m7-1h.1m2-2h.1",
  Adventure: "M2 19 10 5l5 9 3-5 5 10ZM7 11l3 1 2-2",
  Sports:
    "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM12 7l5 4-2 5H9l-2-5ZM12 2v5m5 4 5-2m-7 7 3 4m-9-4-3 4m1-9L2 9",
  Learning: "M12 7Q8 4 2 5v13q6-1 10 2 4-3 10-2V5q-6-1-10 2Zm0 0v13",
};
export function Icon({ name, size = 24 }: { name: keyof typeof paths; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={name === "play" ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={name === "pause" ? 4 : name === "play" ? 1 : 2.4}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Star({ lit = true }: { lit?: boolean }) {
  return (
    <svg viewBox="0 0 40 40" width="32" height="32" aria-hidden="true" className={lit ? "gold" : "empty"}>
      <path
        d="M17 4Q20-1 23 4l4 8 9 1.5q5 1 1 5.5l-6 6 1 9q.5 5-4.5 3L20 33l-7.5 4q-5 2-4.5-3l1-9-6-6q-4-4.5 1-5.5l9-1.5Z"
        strokeWidth="2.4"
        strokeLinejoin="round"
        stroke={lit ? "#ff990c" : "#a4a7d3"}
        fill={lit ? "#ffda32" : "#6063a4"}
      />
      {lit && (
        <>
          <path d="M3 16q9 6 17 5t17-5l-8 9 1 11-10-6-10 6 1-11Z" fill="#ffb516" />
          <path d="M8 16l7-1 4-8" fill="none" stroke="#fff7a4" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
export function Rating({ bits = 0 }: { bits?: number }) {
  return (
    <span className="rating" aria-label={starCount(bits) + " of 3 stars"}>
      {[1, 2, 4].map((bit) => (
        <Star key={bit} lit={!!(bits & bit)} />
      ))}
    </span>
  );
}
export function Burst() {
  return (
    <div className="burst" aria-hidden="true">
      {Array.from({ length: 42 }, (_, i) => (
        <i
          key={i}
          style={{
            left: ((i * 37) % 100) + "%",
            animationDelay: (i % 11) * 0.055 + "s",
            background: ["#ffc832", "#4dfedc", "#ff6787", "#fff", "#af7bff"][i % 5],
          }}
        />
      ))}
    </div>
  );
}
export type Sound = ReturnType<typeof useSound>;
export function SoundButton({
  sound,
  active = false,
  onMute,
}: {
  sound: Sound;
  active?: boolean;
  onMute?: (muted: boolean) => void;
}) {
  return (
    <button
      className="orb"
      aria-label={sound.muted ? "Turn sound on" : "Mute sound"}
      aria-pressed={!sound.muted}
      onClick={() => {
        const muted = sound.toggle(active);
        onMute?.(muted);
      }}
    >
      <Icon name={sound.muted ? "silent" : "sound"} />
      <span className="voiceLabel">AI voice</span>
    </button>
  );
}

export function GameFrame({
  id,
  sound,
  active,
  onMute,
  pause,
  children,
  score,
  arena,
  fullScreen,
  toggleFull,
}: {
  id: GameId;
  sound: Sound;
  active: boolean;
  onMute?: (muted: boolean) => void;
  pause?: () => void;
  children: ReactNode;
  score?: ReactNode;
  arena?: React.RefObject<HTMLDivElement | null>;
  fullScreen?: boolean;
  toggleFull?: () => void;
}) {
  const [canExpand, setCanExpand] = useState(false);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setCanExpand(document.fullscreenEnabled));
    return () => cancelAnimationFrame(frame);
  }, []);
  return (
    <main className="game" ref={arena} style={{ "--accent": games[id].color } as CSSProperties}>
      <header className="bar">
        <Link href={home} className="orb" aria-label="All games">
          <Icon name="home" />
        </Link>
        <div className="hud">{score ?? games[id].title}</div>
        <div className="tools">
          <button
            className="orb music"
            aria-label={sound.music ? "Turn music off" : "Turn music on"}
            aria-pressed={sound.music}
            onClick={() => {
              sound.toggleMusic(active);
              if (active) arena?.current?.querySelector("canvas")?.focus({ preventScroll: true });
            }}
          >
            <Icon name="music" />
          </button>
          <SoundButton sound={sound} active={active} onMute={onMute} />
          {canExpand && toggleFull && (
            <button
              className="orb expand"
              aria-label={fullScreen ? "Exit fullscreen" : "Enter fullscreen"}
              onClick={toggleFull}
            >
              <Icon name={fullScreen ? "small" : "full"} />
            </button>
          )}
          {active && pause && (
            <button className="orb" aria-label="Pause game" onClick={pause}>
              <Icon name="pause" />
            </button>
          )}
        </div>
      </header>
      {children}
    </main>
  );
}

export function Lobby({
  id,
  sound,
  onStart,
  children,
  record,
  disabled,
  hint,
}: {
  id: GameId;
  sound: Sound;
  onStart: () => void;
  children?: ReactNode;
  record?: ReactNode;
  disabled?: boolean;
  hint?: string;
}) {
  const [stars, setStars] = useState(0);
  const playButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    function startKey(e: KeyboardEvent) {
      if ((e.key === "Enter" || e.code === "Space") && !e.repeat && e.target === document.body) {
        e.preventDefault();
        playButton.current?.click();
      }
    }
    window.addEventListener("keydown", startKey);
    return () => window.removeEventListener("keydown", startKey);
  }, []);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setStars(readStars()[id] ?? 0));
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const game = games[id];
  const prompt = hint ?? game.hint;
  useInstruction(sound, prompt);
  return (
    <section className="lobby">
      <div className="poster">
        <Image
          src={"/arcade/" + id + ".webp"}
          fill
          sizes="(max-width: 680px) 100vw, 520px"
          unoptimized
          priority
          alt=""
        />
        <Rating bits={stars} />
      </div>
      <div className="lobbyInfo">
        <h1>{game.title}</h1>
        <button
          className="hint"
          onClick={() => sound.speak(prompt)}
          aria-label={"Hear instructions. " + prompt}
        >
          <Icon name="sound" size={21} />
          {prompt}
        </button>
        <button ref={playButton} className="go" disabled={disabled} onClick={onStart}>
          <Icon name="play" size={32} />
          Play
        </button>
        {children}
        {record && <div className="record">{record}</div>}
      </div>
    </section>
  );
}
export function Choice<T extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (readonly [T, string])[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="choice" role="group" aria-label={label}>
      {options.map(([v, name]) => (
        <button key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {name}
        </button>
      ))}
    </div>
  );
}
export function Result({
  title,
  detail,
  bits,
  action,
  run,
  extra,
  celebrate = false,
}: {
  title: string;
  detail?: ReactNode;
  bits?: number;
  action: string;
  run: () => void;
  extra?: ReactNode;
  celebrate?: boolean;
}) {
  const primary = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    primary.current?.focus({ preventScroll: true });
  }, []);
  return (
    <div className="curtain" role="dialog" aria-modal="true" aria-label={title}>
      <Link className="orb returnHome" href={home} aria-label="Back to all games">
        <Icon name="home" />
      </Link>
      {celebrate && <Burst />}
      <div className="resultPanel">
        {bits !== undefined && <Rating bits={bits} />}
        <h2>{title}</h2>
        {detail && <div>{detail}</div>}
        <button ref={primary} className="go" onClick={run}>
          <Icon name={action.includes("again") ? "replay" : "play"} />
          {action}
        </button>
        {extra}
      </div>
    </div>
  );
}
