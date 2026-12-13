"use client";

import { GameFrame, Lobby, Choice, Result, Star, Rating } from "../_arcade/ui";
import { useAction, useGoals, Stage, Pause, MenuButton } from "../_arcade/action";
import { useCallback, useEffect, useRef, useState } from "react";
import { drawArena } from "./lib/arena";
import { HockeyAudio } from "./lib/audio";
import {
  advanceRound,
  canShoot,
  clamp,
  createGame,
  GameEvent,
  shoot,
  stepGame,
  targetCorner,
} from "./lib/game";
import { Difficulty, ROUNDS, WORLD } from "./lib/types";

interface Profile {
  career: number;
  cups: number;
  bestStreak: number;
  jersey: number;
  muted: boolean;
}
const DEFAULT_PROFILE: Profile = { career: 0, cups: 0, bestStreak: 0, jersey: 7, muted: false };
const PROFILE_KEY = "bradley-hockey-profile-v2";
const positive = (value: unknown) =>
  typeof value === "number" && Number.isFinite(value) ? Math.max(0, Math.floor(value)) : 0;
function loadProfile(): Profile {
  let legacyCareer = 0;
  let saved: Partial<Profile> = {};
  try {
    legacyCareer = positive(Number(localStorage.getItem("hockey-career-goals")));
  } catch {}
  try {
    const value = JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}");
    if (value && typeof value === "object") saved = value;
  } catch {}
  return {
    career: Math.max(positive(saved.career), legacyCareer),
    cups: positive(saved.cups),
    bestStreak: positive(saved.bestStreak),
    jersey: [7, 19, 77].includes(saved.jersey ?? 0) ? saved.jersey! : 7,
    muted: saved.muted === true,
  };
}
export default function HockeyGame() {
  const game = useRef(createGame());
  const profileRef = useRef<Profile>({ ...DEFAULT_PROFILE });
  const [view, setView] = useState(() => createGame());
  const [profile, setProfile] = useState<Profile>({ ...DEFAULT_PROFILE });
  const [message, setMessage] = useState("Your name on the jersey. Your crowd in the stands.");
  const [fullScreen, setFullScreen] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<HTMLDivElement>(null);
  const audio = useRef<HockeyAudio | null>(null);
  const keys = useRef(new Set<string>());
  const aimPointer = useRef<number | null>(null);
  const { sound: track, onMute } = useAction("hockey", audio, canvas, view.phase);
  const { speak, chime, stop } = track;
  const reducedMotion = useRef(false);

  const saveProfile = useCallback((patch: Partial<Profile>) => {
    const next = { ...profileRef.current, ...patch };
    profileRef.current = next;
    setProfile(next);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(next));
      localStorage.setItem("hockey-career-goals", String(next.career));
    } catch {
      setStorageAvailable(false);
    }
  }, []);
  const refresh = useCallback(() => setView({ ...game.current }), []);
  const beginCharge = useCallback(() => {
    audio.current?.unlock();
    if (canShoot(game.current)) {
      game.current.charging = true;
      refresh();
    }
  }, [refresh]);
  const releaseShot = useCallback(() => {
    if (!game.current.charging) return;
    if (shoot(game.current)) audio.current?.play("shot");
    refresh();
  }, [refresh]);
  const pause = useCallback(() => {
    const g = game.current;
    if (g.phase !== "playing") return;
    g.phase = "paused";
    g.charging = false;
    g.charge = 0;
    keys.current.clear();
    aimPointer.current = null;
    audio.current?.stop();
    stop();
    refresh();
  }, [refresh, stop]);

  useEffect(() => {
    const surface = canvas.current;
    const ctx = surface?.getContext("2d");
    if (!surface || !ctx) {
      const frame = requestAnimationFrame(() => setCanvasAvailable(false));
      return () => cancelAnimationFrame(frame);
    }
    const sound = new HockeyAudio();
    audio.current = sound;
    const loaded = loadProfile();
    profileRef.current = loaded;
    sound.setMuted(loaded.muted);
    const portrait = new window.Image();
    portrait.src = "/bradley/hoodie.png";
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotion.current = media.matches;
    const onMotionChange = () => {
      reducedMotion.current = media.matches;
    };
    media.addEventListener("change", onMotionChange);
    let needsPaint = true;
    const resize = () => {
      needsPaint = true;
      const width = surface.getBoundingClientRect().width;
      const ratio = Math.min(window.devicePixelRatio || 1, 2.5);
      surface.width = Math.round(width * ratio);
      surface.height = Math.round(((width * WORLD.height) / WORLD.width) * ratio);
    };
    const observer = new ResizeObserver(resize);
    observer.observe(surface);
    resize();
    let lastTime = 0;
    let lastHud = 0;
    let animation = 0;
    let firstFrame = true;
    let ambienceTime = 0;
    const announceEvent = (event: GameEvent) => {
      const g = game.current;
      if (event.type === "goal") {
        saveProfile({
          career: profileRef.current.career + 1,
          bestStreak: Math.max(profileRef.current.bestStreak, g.bestStreak),
        });
        const text = event.hatTrick
          ? "Hat trick, Bradley! Three goals. One superstar."
          : event.power
            ? "What a rocket, Bradley!"
            : [
                "Bradley scores! This is your ice.",
                "Top shot, Captain Bradley!",
                "The Tampa crowd is on its feet!",
              ][g.totalGoals % 3];
        setMessage(text);
        sound.play("goal");
        speak(g.goals === 3 ? "Three! Hat trick!" : g.goals === 2 ? "Two!" : "One!");
        if (g.flight?.star) chime(7, 8, 10);
      } else if (event.type === "save" || event.type === "post") {
        sound.play(event.type);
        speak("Try the gold star!");
        setMessage(
          event.type === "post"
            ? "So close! Aim a little inside the red posts."
            : "Nice try, Bradley. Find the open corner!",
        );
      } else if (event.type === "round") {
        sound.announce(`Great skating, Bradley! ${ROUNDS[g.round + 1].name} is up next.`);
      } else {
        saveProfile({ cups: profileRef.current.cups + 1 });
        sound.play("win");
        sound.announce(
          "Captain Bradley Sellberg, you are the champion! Lift that cup! Tampa Bay is cheering for you!",
        );
        setMessage("Your arena. Your team. Your cup.");
      }
      refresh();
    };
    const animate = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
      lastTime = now;
      if (firstFrame) {
        setProfile(loaded);
        firstFrame = false;
      }
      const g = game.current;
      if (!document.hidden && g.phase !== "paused") ambienceTime += dt;
      if (g.phase === "playing") {
        const horizontal =
          Number(keys.current.has("ArrowRight") || keys.current.has("KeyD")) -
          Number(keys.current.has("ArrowLeft") || keys.current.has("KeyA"));
        const vertical =
          Number(keys.current.has("ArrowDown") || keys.current.has("KeyS")) -
          Number(keys.current.has("ArrowUp") || keys.current.has("KeyW"));
        g.aimX = clamp(g.aimX + horizontal * dt * 210, WORLD.netLeft + 6, WORLD.netRight - 6);
        g.aimY = clamp(g.aimY + vertical * dt * 120, WORLD.netTop + 6, WORLD.netBottom - 10);
      }
      stepGame(g, dt).forEach(announceEvent);
      if (g.phase !== "lobby" && !document.hidden && (g.phase === "playing" || needsPaint)) {
        needsPaint = false;
        ctx.setTransform(surface.width / WORLD.width, 0, 0, surface.height / WORLD.height, 0, 0);
        drawArena(
          ctx,
          {
            time: ambienceTime,
            phase: g.phase,
            playerX: g.playerX,
            goalieX: g.goalieX,
            goalieLean: g.goalieLean,
            aimX: g.aimX,
            aimY: g.aimY,
            charge: g.charge,
            flight: g.flight,
            celebration: g.celebration,
            hatTrick: g.hatTrick,
            jersey: profileRef.current.jersey,
            round: g.round,
            goals: g.goals,
            reducedMotion: reducedMotion.current,
          },
          portrait.complete && portrait.naturalWidth ? portrait : null,
        );
      }
      if (g.phase === "playing" && now - lastHud > 90) {
        refresh();
        lastHud = now;
      }
      animation = requestAnimationFrame(animate);
    };
    animation = requestAnimationFrame(animate);
    const onVisibility = () => {
      if (document.hidden) pause();
    };
    const onFullScreen = () => {
      setFullScreen(Boolean(document.fullscreenElement));
      if (game.current.phase === "playing") surface.focus({ preventScroll: true });
    };
    document.addEventListener("visibilitychange", onVisibility);
    document.addEventListener("fullscreenchange", onFullScreen);
    window.addEventListener("blur", pause);
    return () => {
      cancelAnimationFrame(animation);
      observer.disconnect();
      media.removeEventListener("change", onMotionChange);
      document.removeEventListener("visibilitychange", onVisibility);
      document.removeEventListener("fullscreenchange", onFullScreen);
      window.removeEventListener("blur", pause);
      sound.dispose();
      audio.current = null;
    };
  }, [pause, refresh, saveProfile, speak, chime]);

  useEffect(() => {
    const keyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (target.closest("input, textarea, select") || target.isContentEditable) return;
      if (event.code === "Escape" || event.code === "KeyP") {
        pause();
        return;
      }
      if (game.current.phase !== "playing") return;
      if (
        ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "KeyW", "KeyA", "KeyS", "KeyD"].includes(
          event.code,
        )
      ) {
        event.preventDefault();
        keys.current.add(event.code);
      }
      // Focused buttons keep their native keyboard action; the main rink also supports Space.
      if (event.code === "Space" && !target.closest("button, a")) {
        event.preventDefault();
        if (!event.repeat) beginCharge();
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
      if (event.code === "Space" && game.current.charging) {
        event.preventDefault();
        releaseShot();
      }
    };
    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    return () => {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
    };
  }, [beginCharge, pause, releaseShot]);

  function start() {
    track.play();
    const difficulty = game.current.difficulty;
    game.current = createGame(difficulty);
    game.current.phase = "playing";
    audio.current?.unlock();
    audio.current?.play("start");
    speak("Tap the gold star to shoot!");
    setMessage("Let's go, Bradley! Pick a corner and let it fly.");
    refresh();
    canvas.current?.focus();
  }
  function resume() {
    track.play();
    game.current.phase = "playing";
    audio.current?.unlock();
    refresh();
    canvas.current?.focus();
  }
  function nextRound() {
    track.play();
    advanceRound(game.current);
    audio.current?.unlock();
    audio.current?.play("start");
    audio.current?.announce(ROUNDS[game.current.round].cue);
    setMessage(ROUNDS[game.current.round].cue);
    refresh();
    canvas.current?.focus();
  }
  function aimAt(event: React.PointerEvent<HTMLCanvasElement>) {
    if (game.current.phase !== "playing" || aimPointer.current !== event.pointerId) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * WORLD.width;
    const y = ((event.clientY - rect.top) / rect.height) * WORLD.height;
    const rookie = game.current.difficulty === "rookie";
    // Map the whole half of the rink to a safe corner for small hands.
    game.current.aimX =
      rookie && Math.abs(x - 550) > 50
        ? x < 550
          ? 436
          : 664
        : clamp(x, WORLD.netLeft + 6, WORLD.netRight - 6);
    // Below the goal, keep aiming at a useful height so small hands can steer from the ice.
    game.current.aimY = rookie
      ? 248
      : y < WORLD.netBottom + 40
        ? clamp(y, WORLD.netTop + 6, WORLD.netBottom - 10)
        : 255;
  }
  function chooseCorner(x: number) {
    game.current.aimX = x;
    game.current.aimY = 248;
    beginCharge();
    releaseShot();
    refresh();
    canvas.current?.focus();
  }
  function chooseDifficulty(difficulty: Difficulty) {
    game.current.difficulty = difficulty;
    refresh();
  }
  async function toggleFullScreen() {
    if (document.fullscreenElement) {
      await document.exitFullscreen().catch(() => {});
      return;
    }
    if (arena.current?.requestFullscreen)
      await arena.current
        .requestFullscreen()
        .catch(() => setMessage("Fullscreen isn't available here. Your rink is ready below."));
    else setMessage("Turn your screen sideways for a bigger view of the ice.");
  }
  const lobby = view.phase === "lobby";
  const playing = view.phase === "playing";
  const bits = useGoals("hockey", profile.career > 0, profile.bestStreak >= 3, profile.cups > 0);
  const target = targetCorner(view);
  function menu() {
    game.current = createGame(view.difficulty);
    refresh();
  }
  function cancelShot() {
    aimPointer.current = null;
    game.current.charging = false;
    game.current.charge = 0;
    refresh();
  }
  return (
    <GameFrame
      id="hockey"
      sound={track}
      onMute={onMute}
      active={playing}
      pause={pause}
      arena={arena}
      fullScreen={fullScreen}
      toggleFull={toggleFullScreen}
      score={
        !lobby ? (
          <>
            <span>Round {view.round + 1}</span>
            <Rating bits={(1 << view.goals) - 1} />
            <span>{view.totalGoals} goals</span>
          </>
        ) : undefined
      }
    >
      {lobby && (
        <Lobby
          id="hockey"
          sound={track}
          disabled={!canvasAvailable}
          onStart={start}
          record={
            storageAvailable
              ? profile.career + " goals • " + profile.cups + " cups"
              : "Playing without saving"
          }
        >
          <Choice<Difficulty>
            label="Difficulty"
            value={view.difficulty}
            options={[
              ["rookie", "Rookie"],
              ["allstar", "All-star"],
            ]}
            onChange={chooseDifficulty}
          />
          <Choice
            label="Jersey number"
            value={profile.jersey}
            options={[
              [7, "#7"],
              [19, "#19"],
              [77, "#77"],
            ]}
            onChange={(jersey) => saveProfile({ jersey })}
          />
        </Lobby>
      )}
      <Stage ratio={WORLD.width / WORLD.height} hidden={lobby} controls>
        <canvas
          ref={canvas}
          width={1100}
          height={760}
          tabIndex={playing ? 0 : -1}
          aria-label="Tap to shoot. Aim with the arrows and hold Space for power."
          onPointerDown={(e) => {
            if (!canShoot(game.current) || e.button !== 0 || aimPointer.current !== null) return;
            e.preventDefault();
            aimPointer.current = e.pointerId;
            e.currentTarget.setPointerCapture(e.pointerId);
            e.currentTarget.focus({ preventScroll: true });
            aimAt(e);
            beginCharge();
          }}
          onPointerMove={aimAt}
          onPointerUp={(e) => {
            if (e.pointerId === aimPointer.current) {
              aimAt(e);
              aimPointer.current = null;
              releaseShot();
            }
          }}
          onPointerCancel={cancelShot}
          onLostPointerCapture={(e) => {
            if (e.pointerId === aimPointer.current) cancelShot();
          }}
          onContextMenu={(e) => e.preventDefault()}
        />
        {playing && !view.flight && (
          <div className="rinkStar" style={{ left: (target / WORLD.width) * 100 + "%" }}>
            <Star />
            <b>{view.goals + 1}</b>
          </div>
        )}
        {view.charging && (
          <div className="track">
            <span style={{ width: view.charge * 100 + "%" }} />
          </div>
        )}
        {view.result && (
          <div className="shout">
            {view.result === "goal"
              ? view.hatTrick
                ? "Hat trick!"
                : view.flight?.star
                  ? "Star goal!"
                  : "Goal!"
              : "So close!"}
            <small>{view.result === "goal" ? view.goals + " of 3" : "Try the star!"}</small>
          </div>
        )}
      </Stage>
      {!lobby && (
        <>
          <div className="actions">
            <button disabled={!!view.flight} onClick={() => chooseCorner(436)}>
              ↖ Left
            </button>
            <button
              className="power"
              disabled={!!view.flight}
              onPointerDown={(e) => {
                if (e.button === 0) {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  beginCharge();
                }
              }}
              onPointerUp={releaseShot}
              onPointerCancel={cancelShot}
              onKeyDown={(e) => {
                if (e.key === " " || e.key === "Enter") {
                  e.preventDefault();
                  if (!e.repeat) beginCharge();
                }
              }}
              onKeyUp={(e) => {
                if (e.key === " " || e.key === "Enter") releaseShot();
              }}
              onBlur={cancelShot}
              onClick={(e) => {
                if (e.detail === 0) {
                  beginCharge();
                  releaseShot();
                }
              }}
            >
              {view.charge >= 0.7 ? "Power!" : "Shoot!"}
            </button>
            <button disabled={!!view.flight} onClick={() => chooseCorner(664)}>
              Right ↗
            </button>
          </div>
          <p className="gameNote">Tap to shoot • Aim with arrows • Hold Space for power</p>
        </>
      )}
      {view.phase === "paused" && <Pause resume={resume} menu={menu} />}
      {view.phase === "round" && (
        <Result
          title="Hat trick!"
          detail={view.totalGoals + " goals • " + view.bestStreak + " in a row"}
          run={nextRound}
          action={ROUNDS[view.round + 1].name}
          celebrate
        />
      )}
      {view.phase === "won" && (
        <Result
          title="Cup champion!"
          detail={
            view.totalGoals + " goals • " + view.powerGoals + " power shots • " + profile.cups + " cups"
          }
          run={start}
          action="Play again"
          celebrate
          bits={bits}
          extra={<MenuButton menu={menu} />}
        />
      )}
      <span role="status" className="sr-only">
        {message}
      </span>
      {!canvasAvailable && <p>The rink needs a browser with canvas support.</p>}
    </GameFrame>
  );
}
