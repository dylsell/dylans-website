"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useSound } from "./sound";
import { GameFrame, Lobby, Result, Star } from "./ui";
import { MenuButton, Pause } from "./action";
import type { GameId } from "./catalog";

export function shuffled<T>(values: readonly T[]): T[] {
  const list = [...values];
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}

// Delay only feedback transitions, never a child's turn. Pausing cancels the timer.
export function useDelay(delay: number | null, run: () => void) {
  const latest = useEffectEvent(run);
  useEffect(() => {
    if (delay === null) return;
    const timer = window.setTimeout(() => latest(), delay);
    return () => clearTimeout(timer);
  }, [delay]);
}

export function useRound(id: GameId) {
  const sound = useSound(id);
  const { stop } = sound;
  const [phase, setPhase] = useState<"menu" | "playing" | "paused" | "done">("menu");
  const playing = phase === "playing";
  useEffect(() => {
    if (!playing) return;
    function pause() {
      stop();
      setPhase("paused");
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") pause();
    }
    function visibility() {
      if (document.hidden) pause();
    }
    window.addEventListener("keydown", key);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      window.removeEventListener("keydown", key);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, [playing, stop]);
  function begin() {
    setPhase("playing");
    sound.play();
    sound.chime(3, 5, 8);
  }
  function menu() {
    stop();
    setPhase("menu");
  }
  function pause() {
    stop();
    setPhase("paused");
  }
  function finish(phrase: string) {
    sound.stopMusic();
    sound.chime(3, 5, 7, 8, 10);
    sound.speak(phrase);
    setPhase("done");
  }
  return { id, phase, playing, sound, begin, menu, pause, finish };
}

export function Playground({
  round,
  score,
  start,
  options,
  record,
  hint,
  children,
  bits,
  result,
  detail,
  replay = "Play again",
  again = start,
}: {
  round: ReturnType<typeof useRound>;
  score: ReactNode;
  start: () => void;
  options?: ReactNode;
  record?: ReactNode;
  hint?: string;
  children: ReactNode;
  bits: number;
  result: string;
  detail?: ReactNode;
  replay?: string;
  again?: () => void;
}) {
  const { id, playing, sound, phase, pause, begin, menu } = round;
  const board = useRef<HTMLElement>(null);
  useEffect(() => {
    if (playing) board.current?.focus({ preventScroll: true });
  }, [playing]);
  // Arrow keys move between toys, including when a new question replaces a focused toy.
  useEffect(() => {
    if (!playing) return;
    const key = (e: KeyboardEvent) => {
      if (!e.key.startsWith("Arrow") || e.altKey || e.metaKey || e.ctrlKey) return;
      const options = Array.from(
        board.current?.querySelectorAll<HTMLButtonElement>(
          "button:not(.ask,.peek,:disabled,.matched,.popped)",
        ) ?? [],
      );
      if (!options.length) return;
      const index = options.findIndex((btn) => btn === document.activeElement);
      const step = e.key === "ArrowLeft" || e.key === "ArrowUp" ? -1 : 1;
      e.preventDefault();
      options[index < 0 ? 0 : (index + step + options.length) % options.length].focus({
        preventScroll: true,
      });
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [playing]);
  return (
    <GameFrame
      id={id}
      sound={sound}
      active={playing}
      pause={pause}
      score={phase !== "menu" ? score : undefined}
    >
      {phase === "menu" ? (
        <Lobby id={id} sound={sound} onStart={start} record={record} hint={hint}>
          {options}
        </Lobby>
      ) : (
        <section
          ref={board}
          tabIndex={-1}
          inert={!playing}
          className={"playfield " + id}
          style={{ backgroundImage: "url(/arcade/" + id + "-stage.webp)" }}
        >
          {children}
        </section>
      )}
      {phase === "paused" && <Pause resume={begin} menu={menu} />}
      {phase === "done" && (
        <Result
          title={result}
          detail={detail}
          action={replay}
          run={again}
          bits={bits}
          celebrate
          extra={<MenuButton menu={menu} />}
        />
      )}
    </GameFrame>
  );
}

export function Progress({ n, total }: { n: number; total: number }) {
  return (
    <span className="milestones" aria-label={n + " of " + total}>
      {Array.from({ length: total }, (_, i) => (
        <Star lit={i < n} key={i} />
      ))}
    </span>
  );
}

export function Pop({ children }: { children: ReactNode }) {
  return (
    <div className="pop" aria-hidden="true">
      {Array.from({ length: 12 }, (_, i) => (
        <div key={i} style={{ transform: "rotate(" + i * 30 + "deg)" }}>
          <Star />
        </div>
      ))}
      <b>{children}</b>
    </div>
  );
}
