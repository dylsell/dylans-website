"use client";

import { GameFrame, Lobby, Choice, Result, Star, Icon } from "../_arcade/ui";
import { useAction, useGoals, Stage, Pause, MenuButton } from "../_arcade/action";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  createGame,
  jump,
  REGIONS,
  startGame,
  stepGame,
  jumpWindow,
  TOTAL_DISTANCE,
  WORLD,
} from "./lib/game";
import type { Difficulty, GameEvent, Mode } from "./lib/game";
import { createForestRenderer } from "./lib/forest";
import { ForestAudio } from "./lib/audio";
import { DEFAULT_PROFILE, LEGACY_BEST_KEY, parseProfile, PROFILE_KEY } from "./lib/profile";
import type { Profile } from "./lib/profile";

export default function ForestRun() {
  const game = useRef(createGame());
  const [view, setView] = useState(() => createGame());
  const [profile, setProfile] = useState<Profile>({ ...DEFAULT_PROFILE });
  const profileRef = useRef<Profile>({ ...DEFAULT_PROFILE });
  const [message, setMessage] = useState("Your backpack is ready, Bradley. A whole forest is waiting.");
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<HTMLDivElement>(null);
  const audio = useRef<ForestAudio | null>(null);
  const inputPointer = useRef<number | null>(null);
  const { sound: track, onMute } = useAction("forest-run", audio, canvas, view.phase);
  const { speak, chime, stop } = track;
  const reducedMotion = useRef(false);
  const refresh = useCallback(() => setView({ ...game.current }), []);
  const saveProfile = useCallback((patch: Partial<Profile>) => {
    const next = { ...profileRef.current, ...patch };
    profileRef.current = next;
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      localStorage.setItem(LEGACY_BEST_KEY, String(next.bestScore));
    } catch {
      setStorageAvailable(false);
    }
  }, []);
  const pause = useCallback(() => {
    if (game.current.phase !== "playing") return;
    game.current.phase = "paused";
    inputPointer.current = null;
    audio.current?.stop();
    stop();
    refresh();
  }, [refresh, stop]);
  const doJump = useCallback(() => {
    if (game.current.phase !== "playing") return;
    audio.current?.unlock();
    if (jump(game.current)) {
      audio.current?.play(game.current.jumps === 2 ? "doubleJump" : "jump");
      refresh();
    }
  }, [refresh]);

  useEffect(() => {
    const surface = canvas.current;
    const context = surface?.getContext("2d", { alpha: false });
    if (!surface || !context) {
      const frame = requestAnimationFrame(() => setCanvasAvailable(false));
      return () => cancelAnimationFrame(frame);
    }
    const sound = new ForestAudio();
    audio.current = sound;
    let saved = { ...DEFAULT_PROFILE };
    let storageWorks = true;
    try {
      saved = parseProfile(localStorage.getItem(PROFILE_KEY), localStorage.getItem(LEGACY_BEST_KEY));
    } catch {
      storageWorks = false;
    }
    profileRef.current = saved;
    game.current = createGame(saved.mode, saved.difficulty);
    sound.setMuted(saved.muted);
    let needsPaint = true;
    const portrait = new window.Image();
    portrait.onload = () => {
      needsPaint = true;
    };
    portrait.src = "/arcade/runner.webp";
    const draw = createForestRenderer();
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;
    const motionChange = () => {
      reducedMotion.current = media.matches;
      needsPaint = true;
    };
    media.addEventListener("change", motionChange);
    const resize = () => {
      const width = surface.getBoundingClientRect().width;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      surface.width = Math.max(1, Math.round(width * ratio));
      surface.height = Math.max(1, Math.round(((width * WORLD.height) / WORLD.width) * ratio));
      needsPaint = true;
    };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    resize();
    let animation = 0;
    let previousTime = 0;
    let lastHud = 0;
    let firstFrame = true;
    let lastPhase = game.current.phase;
    let sceneryTime = 0;
    const handleEvent = (event: GameEvent) => {
      const g = game.current;
      if (event.type === "jump" || event.type === "doubleJump") {
        sound.play(event.type);
      } else if (event.type === "star") {
        sound.play("star");
        if (g.stars <= 5 || g.stars % 5 === 0)
          speak(g.stars === 5 ? "Five! Rainbow magnet!" : String(g.stars));
        if (g.stars % 5 === 0) chime(5, 7, 8, 10);
        saveProfile({
          totalStars: profileRef.current.totalStars + 1,
          bestRunStars: Math.max(profileRef.current.bestRunStars, g.stars),
          bestCombo: Math.max(profileRef.current.bestCombo, g.bestCombo),
        });
        if (event.combo === 5) setMessage("Five stars in a row! Follow that golden trail, Bradley.");
      } else if (event.type === "shield") {
        sound.play("shield");
        setMessage("Star shield! You can smash right through the logs.");
      } else if (event.type === "hit") {
        sound.play("hit");
        setMessage(
          g.hearts > 0
            ? "A little stumble. You've got this, Bradley—keep jumping!"
            : "Time for a breather. Every adventure makes you better.",
        );
      } else if (event.type === "smash") {
        sound.play("smash");
        setMessage("Nothing stops Super Bradley! Keep following the stars.");
      } else if (event.type === "checkpoint") {
        sound.play("checkpoint");
        speak(REGIONS[g.region].name);
        setMessage(
          `${REGIONS[g.region].name}! ${event.value ? "A fresh heart for the next part of your adventure." : "Full hearts. Ready for the next adventure!"}`,
        );
      } else if (event.type === "finish") {
        const won = g.outcome === "complete";
        speak(won ? "You made it to the summit!" : "Let’s try again!");
        sound.play(won ? "win" : "finish");
        saveProfile({
          runs: profileRef.current.runs + 1,
          trailWins: profileRef.current.trailWins + Number(won),
          bestDistance: Math.max(profileRef.current.bestDistance, Math.floor(g.distance)),
          bestScore: Math.max(profileRef.current.bestScore, Math.floor(g.score)),
          bestCombo: Math.max(profileRef.current.bestCombo, g.bestCombo),
          bestRunStars: Math.max(profileRef.current.bestRunStars, g.stars),
        });
        setMessage(
          won
            ? "You made it to the summit, Bradley. What an adventure!"
            : "The trail will be here when you're ready to try again.",
        );
      }
      refresh();
    };
    let lastCue = -1;
    const animate = (now: number) => {
      const dt = previousTime ? Math.min((now - previousTime) / 1000, 0.1) : 0;
      previousTime = now;
      if (firstFrame) {
        setProfile(saved);
        setStorageAvailable(storageWorks);
        setLoaded(true);
        refresh();
        firstFrame = false;
      }
      const g = game.current;
      if (!document.hidden) {
        if (g.phase === "playing") {
          sceneryTime += dt;
          const cue = jumpWindow(g);
          if (cue && cue.id !== lastCue) {
            lastCue = cue.id;
            if (g.distance < 80 || g.hearts === 1) speak("Jump!");
          }
          if (!cue) lastCue = -1;
          stepGame(g, dt).forEach(handleEvent);
        }
        if (g.phase === "playing" || needsPaint || lastPhase !== g.phase) {
          context.setTransform(surface.width / WORLD.width, 0, 0, surface.height / WORLD.height, 0, 0);
          draw(
            context,
            g,
            sceneryTime,
            reducedMotion.current,
            portrait.complete && portrait.naturalWidth ? portrait : null,
          );
          needsPaint = false;
          lastPhase = g.phase;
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
      previousTime = 0;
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
    window.addEventListener("orientationchange", pause);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      media.removeEventListener("change", motionChange);
      portrait.onload = null;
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
      if (game.current.phase !== "playing") return;
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select") || target.isContentEditable) return;
      if (event.code === "Escape" || event.code === "KeyP") {
        event.preventDefault();
        pause();
        return;
      }
      if (target !== canvas.current || !["Space", "ArrowUp", "KeyW"].includes(event.code)) return;
      event.preventDefault();
      if (!event.repeat) doJump();
    };
    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [doJump, pause]);

  function start() {
    track.play();
    game.current = createGame(profileRef.current.mode, profileRef.current.difficulty);
    startGame(game.current);
    inputPointer.current = null;
    audio.current?.unlock();
    audio.current?.play("start");
    speak("Go Bradley! Tap to jump!");
    setMessage("Let's go, Bradley! Tap to jump. Tap again for a double jump.");
    refresh();
    canvas.current?.focus({ preventScroll: true });
  }
  function resume() {
    track.play();
    if (game.current.phase !== "paused") return;
    game.current.phase = "playing";
    inputPointer.current = null;
    audio.current?.unlock();
    refresh();
    canvas.current?.focus({ preventScroll: true });
  }
  function choose(patch: { mode?: Mode; difficulty?: Difficulty }) {
    if (!["ready", "finished"].includes(game.current.phase)) return;
    saveProfile(patch);
    if (patch.mode) game.current.mode = patch.mode;
    if (patch.difficulty) game.current.difficulty = patch.difficulty;
    refresh();
  }
  function pressJump(event: React.PointerEvent<HTMLElement>) {
    if (game.current.phase !== "playing" || inputPointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    inputPointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    canvas.current?.focus({ preventScroll: true });
    doJump();
  }
  function releaseJump(event: React.PointerEvent<HTMLElement>) {
    if (inputPointer.current === event.pointerId) inputPointer.current = null;
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (arena.current?.requestFullscreen) await arena.current.requestFullscreen();
      else setMessage("Turn your tablet sideways for a bigger view of the trail.");
    } catch {
      setMessage("Turn your tablet sideways for a bigger view of the trail.");
    }
  }
  const playing = view.phase === "playing";
  const lobby = view.phase === "ready";
  const won = view.outcome === "complete";
  const bits = useGoals(
    "forest-run",
    profile.bestRunStars >= 5,
    Math.max(view.distance, profile.bestDistance) >= 150,
    profile.trailWins > 0,
  );
  const progress =
    (100 * (view.mode === "trail" ? view.distance : view.distance % TOTAL_DISTANCE)) / TOTAL_DISTANCE;
  const jumpHandlers = {
    onPointerDown: pressJump,
    onPointerUp: releaseJump,
    onLostPointerCapture: releaseJump,
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) => {
      releaseJump(event);
      pause();
    },
  };
  function menu() {
    game.current = createGame(profile.mode, profile.difficulty);
    refresh();
  }
  return (
    <GameFrame
      id="forest-run"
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
            <span style={{ color: "#ff749a" }} aria-label={view.hearts + " hearts"}>
              {"♥".repeat(view.hearts)}
            </span>
            <span>
              <Star />
              {view.stars}
            </span>
            <span>{Math.floor(view.distance)} m</span>
          </>
        ) : undefined
      }
    >
      {lobby && (
        <Lobby
          id="forest-run"
          sound={track}
          onStart={start}
          disabled={!loaded || !canvasAvailable}
          record={
            storageAvailable
              ? "Best • " + profile.bestDistance + " m  /  " + profile.totalStars + " stars"
              : "Playing without saving"
          }
        >
          <Choice<Mode>
            label="Trail"
            value={view.mode}
            options={[
              ["trail", "Summit trail"],
              ["endless", "Endless"],
            ]}
            onChange={(mode) => choose({ mode })}
          />
          <Choice<Difficulty>
            label="Pace"
            value={view.difficulty}
            options={[
              ["explorer", "Explorer"],
              ["ranger", "Ranger"],
            ]}
            onChange={(difficulty) => choose({ difficulty })}
          />
        </Lobby>
      )}
      <Stage ratio={WORLD.width / WORLD.height} hidden={lobby} controls>
        <canvas
          ref={canvas}
          width={960}
          height={540}
          tabIndex={playing ? 0 : -1}
          aria-label="Tap or press Space to jump. Tap again to flip."
          {...jumpHandlers}
          onContextMenu={(e) => e.preventDefault()}
        />
        <div className="gameTag">{REGIONS[view.region].name}</div>
        <div className="gameTag right">
          {view.magnet > 0 ? (
            "Rainbow magnet!"
          ) : view.shield > 0 ? (
            "Star shield!"
          ) : (
            <>
              {[0, 1, 2, 3, 4].map((n) => (
                <Star key={n} lit={n < view.stars % 5} />
              ))}
            </>
          )}
        </div>
        {playing && jumpWindow(view) && (
          <div className="shout" style={{ top: "26%" }}>
            Jump! ↑
          </div>
        )}
        <div className="track">
          <span style={{ width: progress + "%" }} />
          <i style={{ left: "33%" }} />
          <i style={{ left: "66%" }} />
        </div>
      </Stage>
      {!lobby && (
        <>
          <div className="actions">
            <button
              className="power"
              {...jumpHandlers}
              onClick={(e) => {
                if (e.detail === 0) doJump();
              }}
            >
              <Icon name="up" />
              {view.jumps === 1 ? "Flip!" : "Jump"}
            </button>
          </div>
          <p className="gameNote">Tap or press Space • Jump twice for a flip</p>
        </>
      )}
      {view.phase === "paused" && <Pause resume={resume} menu={menu} />}
      {view.phase === "finished" && (
        <Result
          title={won ? "Summit hero!" : "Nice run, Bradley!"}
          detail={
            Math.floor(view.distance) +
            " m • " +
            view.stars +
            " stars • " +
            Math.floor(view.score) +
            " points"
          }
          bits={bits}
          celebrate={won}
          action="Play again"
          run={start}
          extra={<MenuButton menu={menu} />}
        />
      )}
      <span className="sr-only" role="status">
        {message}
      </span>
      {!canvasAvailable && <p>The trail needs a browser with canvas support.</p>}
    </GameFrame>
  );
}
