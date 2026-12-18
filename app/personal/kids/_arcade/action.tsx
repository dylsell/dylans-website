"use client";
import { useEffect, useState, type ReactNode, type RefObject, type CSSProperties } from "react";
import { earnStars, type GameId } from "./catalog";
import { useSound } from "./sound";
import { Result } from "./ui";

interface Effects {
  setMuted(value: boolean): void;
  unlock(): void;
}

export function useAction(
  id: GameId,
  audio: RefObject<Effects | null>,
  canvas: RefObject<HTMLCanvasElement | null>,
  phase: string,
) {
  const sound = useSound(id);
  const { muted, stopMusic, hush } = sound;

  useEffect(() => {
    audio.current?.setMuted(muted);
  }, [audio, muted, phase]);
  useEffect(() => {
    if (phase === "ready" || phase === "lobby") hush();
    if (phase !== "playing") stopMusic();
    else {
      canvas.current?.focus({ preventScroll: true });
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  }, [phase, canvas, stopMusic, hush]);
  function onMute(value: boolean) {
    audio.current?.setMuted(value);
    if (!value) audio.current?.unlock();
    if (phase === "playing") canvas.current?.focus({ preventScroll: true });
  }
  return { sound, onMute };
}
export function useGoals(id: GameId, first: boolean, second: boolean, third: boolean) {
  const [bits, setBits] = useState(0);
  useEffect(() => {
    const earned = earnStars(id, [first, second, third]);
    const frame = requestAnimationFrame(() => setBits((prev) => prev | earned));
    return () => cancelAnimationFrame(frame);
  }, [id, first, second, third]);
  return bits;
}
export function Stage({
  ratio,
  hidden,
  children,
  controls = false,
}: {
  ratio: number;
  hidden: boolean;
  children: ReactNode;
  controls?: boolean;
}) {
  return (
    <div
      className={"stage" + (controls ? " interactive" : "")}
      hidden={hidden}
      style={{ "--ratio": ratio } as CSSProperties}
    >
      {children}
    </div>
  );
}
export function Pause({ resume, menu }: { resume: () => void; menu: () => void }) {
  return (
    <Result
      title="Paused"
      action="Keep playing"
      run={resume}
      extra={
        <button className="secondary" onClick={menu}>
          Game menu
        </button>
      }
    />
  );
}
export function MenuButton({ menu }: { menu: () => void }) {
  return (
    <button className="secondary" onClick={menu}>
      Game menu
    </button>
  );
}
