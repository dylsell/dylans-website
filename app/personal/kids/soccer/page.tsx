"use client";

import { GameFrame, Lobby, Choice, Result, Star } from "../_arcade/ui";
import { useAction, useGoals, Stage, Pause, MenuButton } from "../_arcade/action";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGame,
  direction,
  goldGloves,
  moveKeeper,
  startGame,
  stepGame,
  TOTAL_SHOTS,
  WIN_SAVES,
  WORLD,
} from "./lib/game";
import type { Difficulty, GameEvent } from "./lib/game";
import { createStadiumRenderer } from "./lib/stadium";
import { SoccerAudio } from "./lib/audio";
import { DEFAULT_PROFILE, parseProfile, PROFILE_KEY } from "./lib/profile";
import type { Profile } from "./lib/profile";

const movementKeys = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
]);
const cheers = [
  "Great hands, Bradley!",
  "That's your goal, Captain!",
  "USA's number one strikes again!",
  "What a save, Bradley!",
];

export default function SoccerGame() {
  const game = useRef(createGame());
  const [view, setView] = useState(() => createGame());
  const [profile, setProfile] = useState<Profile>({ ...DEFAULT_PROFILE });
  const profileRef = useRef<Profile>({ ...DEFAULT_PROFILE });
  const [message, setMessage] = useState("The gloves are yours, Bradley. Let's make some saves.");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<HTMLDivElement>(null);
  const audio = useRef<SoccerAudio | null>(null);
  const keys = useRef(new Set<string>());
  const activePointer = useRef<number | null>(null);
  const { sound: track, onMute } = useAction("soccer", audio, canvas, view.phase);
  const { speak, chime, stop } = track;
  const reducedMotion = useRef(false);
  const refresh = useCallback(() => setView({ ...game.current, results: [...game.current.results] }), []);

  const saveProfile = useCallback((patch: Partial<Profile>) => {
    const next = { ...profileRef.current, ...patch };
    profileRef.current = next;
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
    } catch {
      setStorageAvailable(false);
    }
  }, []);

  const pause = useCallback(() => {
    if (game.current.phase !== "playing") return;
    game.current.phase = "paused";
    keys.current.clear();
    activePointer.current = null;
    audio.current?.stop();
    stop();
    refresh();
  }, [refresh, stop]);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d", { alpha: false });
    if (!surface || !ctx) {
      const frame = requestAnimationFrame(() => setCanvasAvailable(false));
      return () => cancelAnimationFrame(frame);
    }
    const sound = new SoccerAudio();
    audio.current = sound;
    let loaded = { ...DEFAULT_PROFILE };
    let storageWorks = true;
    try {
      loaded = parseProfile(localStorage.getItem(PROFILE_KEY));
    } catch {
      storageWorks = false;
    }
    profileRef.current = loaded;
    sound.setMuted(loaded.muted);
    const draw = createStadiumRenderer();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;
    const motionChange = () => {
      reducedMotion.current = media.matches;
    };
    media.addEventListener("change", motionChange);
    let needsPaint = true;
    const resize = () => {
      const width = surface.getBoundingClientRect().width;
      // Bound the drawing work on Kindle Fire and other small tablets.
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      surface.width = Math.max(1, Math.round(width * ratio));
      surface.height = Math.max(1, Math.round(((width * WORLD.height) / WORLD.width) * ratio));
      needsPaint = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    resize();
    let animation = 0;
    let lastTime = 0;
    let lastHud = 0;
    let firstFrame = true;
    let sceneryTime = 0;
    let lastDrawnPhase = game.current.phase;
    const handleEvent = (event: GameEvent) => {
      const g = game.current;
      if (event.type === "kick") {
        sound.play("kick");
        setMessage("Here it comes! Move your gloves to the ball.");
      } else if (event.type === "save") {
        sound.play("save");
        speak(g.saves + "!");
        if (g.streak % 3 === 0) chime(6, 8, 10);
        setMessage(
          g.streak >= 3
            ? `${g.streak} saves in a row! You're a wall, Bradley.`
            : cheers[(g.saves - 1) % cheers.length],
        );
        saveProfile({
          careerSaves: profileRef.current.careerSaves + 1,
          bestStreak: Math.max(profileRef.current.bestStreak, g.bestStreak),
        });
      } else if (event.type === "goal") {
        sound.play("goal");
        speak("So close!");
        setMessage("Next one's yours, Bradley. Watch where the ball is going!");
      } else if (event.type === "finish") {
        const won = g.saves >= WIN_SAVES;
        sound.play(won ? "win" : "save");
        speak(won ? "You won the cup, Bradley!" : "Great practice, Bradley!");
        saveProfile({
          matches: profileRef.current.matches + 1,
          cups: profileRef.current.cups + Number(won),
          bestScore: Math.max(profileRef.current.bestScore, g.saves),
        });
        setMessage(
          won
            ? "You did it, Bradley! The Keeper Cup is yours."
            : "Great practice, Bradley. Every shot helps you get better.",
        );
      }
      refresh();
    };
    const animate = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;
      if (firstFrame) {
        setProfile(loaded);
        setStorageAvailable(storageWorks);
        firstFrame = false;
      }
      const g = game.current;
      if (!document.hidden) {
        if (g.phase === "playing") {
          sceneryTime += dt;
          const dx =
            Number(keys.current.has("ArrowRight") || keys.current.has("KeyD")) -
            Number(keys.current.has("ArrowLeft") || keys.current.has("KeyA"));
          const dy =
            Number(keys.current.has("ArrowDown") || keys.current.has("KeyS")) -
            Number(keys.current.has("ArrowUp") || keys.current.has("KeyW"));
          if (dx || dy) {
            const length = Math.hypot(dx, dy);
            moveKeeper(g, g.keeperX + (dx / length) * 720 * dt, g.keeperY + (dy / length) * 720 * dt);
          }
          const index = g.shotIndex;
          stepGame(g, dt).forEach(handleEvent);
          if (index !== g.shotIndex && g.difficulty === "rookie")
            speak((goldGloves(g) ? "Super gloves! " : "") + direction(g));
        }
        if (g.phase === "playing" || needsPaint || g.phase !== lastDrawnPhase) {
          ctx.setTransform(surface.width / WORLD.width, 0, 0, surface.height / WORLD.height, 0, 0);
          draw(ctx, g, sceneryTime, reducedMotion.current);
          needsPaint = false;
          lastDrawnPhase = g.phase;
        }
        if (g.phase === "playing" && now - lastHud > 100) {
          refresh();
          lastHud = now;
        }
      }
      animation = requestAnimationFrame(animate);
    };
    animation = requestAnimationFrame(animate);
    const visibilityChange = () => {
      if (document.hidden) pause();
      lastTime = 0;
    };
    const fullscreenChange = () => {
      setFullScreen(document.fullscreenElement === arena.current);
      resize();
      if (game.current.phase === "playing") surface.focus({ preventScroll: true });
    };
    document.addEventListener("visibilitychange", visibilityChange);
    document.addEventListener("fullscreenchange", fullscreenChange);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    // Rotation pauses a live shot so resizing cannot cost Bradley a save.
    window.addEventListener("orientationchange", pause);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      media.removeEventListener("change", motionChange);
      document.removeEventListener("visibilitychange", visibilityChange);
      document.removeEventListener("fullscreenchange", fullscreenChange);
      window.removeEventListener("blur", pause);
      window.removeEventListener("pagehide", pause);
      window.removeEventListener("orientationchange", pause);
      sound.dispose();
      audio.current = null;
    };
  }, [pause, refresh, saveProfile, speak, chime]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select") || target.isContentEditable) return;
      if (game.current.phase === "playing" && (event.code === "Escape" || event.code === "KeyP")) {
        event.preventDefault();
        pause();
        return;
      }
      if (game.current.phase !== "playing" || target !== canvas.current || !movementKeys.has(event.code))
        return;
      event.preventDefault();
      keys.current.add(event.code);
    };
    const keyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, [pause]);

  function start() {
    track.play();
    game.current = createGame(game.current.difficulty);
    startGame(game.current);
    speak(game.current.difficulty === "rookie" ? "Catch it! " + direction(game.current) : "Catch the ball!");
    keys.current.clear();
    activePointer.current = null;
    audio.current?.unlock();
    audio.current?.play("start");
    setMessage("Eyes on the ball, Bradley. Slide your gloves to catch it!");
    refresh();
    canvas.current?.focus({ preventScroll: true });
  }
  function resume() {
    track.play();
    if (game.current.phase !== "paused") return;
    keys.current.clear();
    game.current.phase = "playing";
    audio.current?.unlock();
    refresh();
    canvas.current?.focus({ preventScroll: true });
  }
  function chooseDifficulty(difficulty: Difficulty) {
    if (game.current.phase !== "ready" && game.current.phase !== "finished") return;
    game.current.difficulty = difficulty;
    refresh();
  }
  function pointGloves(event: React.PointerEvent<HTMLCanvasElement>) {
    if (game.current.phase !== "playing") return;
    if (event.pointerType !== "mouse" && activePointer.current !== event.pointerId) return;
    if (
      event.pointerType === "mouse" &&
      activePointer.current !== null &&
      activePointer.current !== event.pointerId
    )
      return;
    const bounds = event.currentTarget.getBoundingClientRect();
    moveKeeper(
      game.current,
      ((event.clientX - bounds.left) / bounds.width) * WORLD.width,
      ((event.clientY - bounds.top) / bounds.height) * WORLD.height,
    );
  }
  function pointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (game.current.phase !== "playing" || activePointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    activePointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.focus({ preventScroll: true });
    pointGloves(event);
    audio.current?.unlock();
  }
  function releasePointer(event: React.PointerEvent<HTMLCanvasElement>) {
    if (activePointer.current === event.pointerId) activePointer.current = null;
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (arena.current?.requestFullscreen) await arena.current.requestFullscreen();
      else setMessage("Turn your tablet sideways for a bigger pitch.");
    } catch {
      setMessage("Turn your tablet sideways for a bigger pitch.");
    }
  }

  const playing = view.phase === "playing";
  const lobby = view.phase === "ready";
  const won = view.saves >= WIN_SAVES;
  const bits = useGoals("soccer", profile.careerSaves >= 1, profile.bestStreak >= 3, profile.cups > 0);
  function menu() {
    game.current = createGame(view.difficulty);
    refresh();
  }
  return (
    <GameFrame
      id="soccer"
      sound={track}
      active={playing}
      onMute={onMute}
      pause={pause}
      arena={arena}
      fullScreen={fullScreen}
      toggleFull={toggleFullscreen}
      score={
        !lobby ? (
          <>
            <span>USA {view.saves}</span>
            <span>Netherlands {view.goals}</span>
          </>
        ) : undefined
      }
    >
      {lobby && (
        <Lobby
          id="soccer"
          sound={track}
          onStart={start}
          disabled={!canvasAvailable}
          record={
            storageAvailable
              ? profile.careerSaves + " saves • " + profile.cups + " cups"
              : "Playing without saving"
          }
        >
          <Choice<Difficulty>
            label="Difficulty"
            value={view.difficulty}
            options={[
              ["rookie", "Rookie"],
              ["pro", "Pro"],
            ]}
            onChange={chooseDifficulty}
          />
        </Lobby>
      )}
      <Stage ratio={WORLD.width / WORLD.height} hidden={lobby}>
        <canvas
          ref={canvas}
          width={960}
          height={600}
          tabIndex={playing ? 0 : -1}
          aria-label="Tap or drag to catch the ball. Move with the mouse or arrow keys."
          onPointerDown={pointerDown}
          onPointerMove={pointGloves}
          onPointerUp={releasePointer}
          onPointerCancel={(e) => {
            releasePointer(e);
            pause();
          }}
          onLostPointerCapture={releasePointer}
          onContextMenu={(e) => e.preventDefault()}
        />
        <div className="gameTag">
          Ball {view.shotIndex + 1} / {TOTAL_SHOTS}
        </div>
        <div className="gameTag right">
          {goldGloves(view)
            ? "Super gloves!"
            : view.difficulty === "pro"
              ? "Pro"
              : !lobby
                ? direction(view)
                : "Rookie"}
        </div>
        {view.stage === "result" && (
          <div className="shout" style={{ top: "24%" }}>
            {view.lastResult === "save" ? "Saved!" : "So close!"}
            <small>{view.streak >= 2 ? view.streak + " in a row!" : ""}</small>
          </div>
        )}
        <div
          className="saveTrail"
          aria-label={view.saves + " saves out of " + WIN_SAVES + " to earn the cup"}
        >
          {Array.from({ length: WIN_SAVES }, (_, i) => (
            <Star lit={view.saves > i} key={i} />
          ))}
        </div>
      </Stage>
      {!lobby && <p className="gameNote">Move with the mouse, touch or arrows • Six saves win the cup</p>}
      {view.phase === "paused" && <Pause resume={resume} menu={menu} />}
      {view.phase === "finished" && (
        <Result
          title={won ? "The cup is yours!" : "Nice hustle, Bradley!"}
          detail={view.saves + " saves • " + view.bestStreak + " in a row • Best " + profile.bestScore}
          bits={bits}
          celebrate={won}
          action="Play again"
          run={start}
          extra={<MenuButton menu={menu} />}
        />
      )}
      <span role="status" className="sr-only">
        {message}
      </span>
      {!canvasAvailable && <p>The field needs a browser with canvas support.</p>}
    </GameFrame>
  );
}
