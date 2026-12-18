"use client";

import { GameFrame, Lobby, Choice, Result, Rating } from "../_arcade/ui";
import { useAction, useGoals, Stage, Pause, MenuButton } from "../_arcade/action";
import { useCallback, useEffect, useRef, useState } from "react";
import { createGame, LEVELS, moveShip, nextLevel, retryLevel, startGame, stepGame, WORLD } from "./lib/game";
import type { Difficulty, GameEvent } from "./lib/game";
import { createSpaceRenderer } from "./lib/space";
import { SpaceAudio } from "./lib/audio";
import { DEFAULT_PROFILE, parseProfile, PROFILE_KEY } from "./lib/profile";
import type { Profile } from "./lib/profile";

const weaponNames = ["Soccer Sparks", "Twin Kick", "Baseball Burst", "All-Star Blaster"];
const rescueLines = [
  "Woof! Nellie is safe and ready for the ride home.",
  "Your little teammate is safe. Great flying, Bradley!",
  "Dad Dylan is cheering from the rescue ship. Home run!",
  "Mom Beth is safe. The whole family is together again!",
];
const pilotKeys = new Set(["ArrowLeft", "ArrowRight", "KeyA", "KeyD"]);

export default function SpaceRescue() {
  const game = useRef(createGame());
  const [view, setView] = useState(() => createGame());
  const [profile, setProfile] = useState<Profile>({ ...DEFAULT_PROFILE });
  const profileRef = useRef<Profile>({ ...DEFAULT_PROFILE });
  const [message, setMessage] = useState(
    "Nellie and your family need a hero. Captain Bradley, ready for launch?",
  );
  const [loaded, setLoaded] = useState(false);
  const [storageAvailable, setStorageAvailable] = useState(true);
  const [canvasAvailable, setCanvasAvailable] = useState(true);
  const [fullScreen, setFullScreen] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const arena = useRef<HTMLDivElement>(null);
  const audio = useRef<SpaceAudio | null>(null);
  const pointer = useRef<number | null>(null);
  const keys = useRef(new Set<string>());
  const { sound: track, onMute } = useAction("space-rescue", audio, canvas, view.phase);
  const { speak, chime, stop } = track;
  const reducedMotion = useRef(false);
  const refresh = useCallback(() => setView({ ...game.current, rescued: [...game.current.rescued] }), []);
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
    pointer.current = null;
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
    const sound = new SpaceAudio();
    audio.current = sound;
    let saved = { ...DEFAULT_PROFILE };
    let storageWorks = true;
    try {
      saved = parseProfile(localStorage.getItem(PROFILE_KEY));
    } catch {
      storageWorks = false;
    }
    profileRef.current = saved;
    game.current = createGame(saved.difficulty, undefined, saved.furthestLevel);
    sound.setMuted(saved.muted);
    const draw = createSpaceRenderer();
    let needsPaint = true;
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
    let frame = 0;
    let lastTime = 0;
    let lastHud = 0;
    let firstFrame = true;
    let time = 0;
    let drawnGame = game.current;
    let drawnPhase = game.current.phase;
    const handleEvent = (event: GameEvent) => {
      const g = game.current;
      if (event.type === "star") {
        const count = event.value ?? 1;
        chime(count + 4);
        speak(count === 3 ? "Three! Rainbow boost!" : String(count));
        refresh();
        return;
      }
      sound.play(event.type);
      if (event.type === "boss") {
        speak("Here comes " + LEVELS[g.level].bossName + "!");
        setMessage(`${LEVELS[g.level].bossName} is here! Watch the orange shots and keep moving.`);
      } else if (event.type === "upgrade") {
        setMessage(`${weaponNames[g.weaponTier - 1]} unlocked! Your blaster just got an upgrade, Bradley.`);
      } else if (event.type === "hit") {
        setMessage(
          g.lives > 0
            ? "A little bump! Your shield gives you a moment to find a clear space."
            : "Nice flying, Bradley. Your rescued crew is still safe.",
        );
      } else if (event.type === "rescue") {
        saveProfile({
          totalRescues: profileRef.current.totalRescues + 1,
          furthestLevel: Math.max(profileRef.current.furthestLevel, Math.min(LEVELS.length - 1, g.level + 1)),
          bestScore: Math.max(profileRef.current.bestScore, g.score),
        });
        setMessage(rescueLines[g.level]);
        speak(LEVELS[g.level].rescue + " is safe!");
      } else if (event.type === "win") {
        saveProfile({
          victories: profileRef.current.victories + 1,
          bestScore: Math.max(profileRef.current.bestScore, g.score),
        });
        setMessage("Nellie, Logan, Dad, and Mom—all safe. You're their hero, Bradley!");
      } else if (event.type === "lose") {
        saveProfile({ bestScore: Math.max(profileRef.current.bestScore, g.score) });
      }
      if (event.type !== "shoot" && event.type !== "alien") refresh();
    };
    const animate = (now: number) => {
      const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.1) : 0;
      lastTime = now;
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
          time += dt;
          const direction =
            Number(keys.current.has("ArrowRight") || keys.current.has("KeyD")) -
            Number(keys.current.has("ArrowLeft") || keys.current.has("KeyA"));
          if (direction) moveShip(g, g.targetX + direction * 750 * dt);
          stepGame(g, dt).forEach(handleEvent);
        }
        if (g.phase === "playing" || needsPaint || drawnGame !== g || drawnPhase !== g.phase) {
          ctx.setTransform(surface.width / WORLD.width, 0, 0, surface.height / WORLD.height, 0, 0);
          draw(ctx, g, time * 1000, reducedMotion.current);
          needsPaint = false;
          drawnGame = g;
          drawnPhase = g.phase;
        }
        if (g.phase === "playing" && now - lastHud > 100) {
          refresh();
          lastHud = now;
        }
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    const visibilityChange = () => {
      if (document.hidden) pause();
      lastTime = 0;
    };
    const fullscreenChange = () => {
      setFullScreen(document.fullscreenElement === arena.current);
      resize();
      keys.current.clear();
      if (game.current.phase === "playing") surface.focus({ preventScroll: true });
    };
    document.addEventListener("visibilitychange", visibilityChange);
    document.addEventListener("fullscreenchange", fullscreenChange);
    window.addEventListener("blur", pause);
    window.addEventListener("pagehide", pause);
    window.addEventListener("orientationchange", pause);
    return () => {
      cancelAnimationFrame(frame);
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
    const down = (event: KeyboardEvent) => {
      if (game.current.phase !== "playing") return;
      if ((event.target as HTMLElement).closest("input,textarea,select,[contenteditable=true]")) return;
      if (event.code === "Escape" || event.code === "KeyP") {
        event.preventDefault();
        pause();
        return;
      }
      if (event.target !== canvas.current || !pilotKeys.has(event.code)) return;
      event.preventDefault();
      keys.current.add(event.code);
    };
    const up = (event: KeyboardEvent) => {
      keys.current.delete(event.code);
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
    };
  }, [pause]);

  function focusFlight() {
    keys.current.clear();
    pointer.current = null;
    audio.current?.unlock();
    refresh();
    canvas.current?.focus({ preventScroll: true });
  }
  function start() {
    track.play();
    game.current = createGame(profileRef.current.difficulty, undefined, game.current.level);
    startGame(game.current);
    speak("Rescue " + LEVELS[game.current.level].rescue + "! Slide left and right.");
    saveProfile({ missions: profileRef.current.missions + 1 });
    audio.current?.unlock();
    audio.current?.play("start");
    setMessage(
      `Let's rescue ${LEVELS[game.current.level].rescue}! Slide left and right. Your blaster fires for you.`,
    );
    focusFlight();
  }
  function resume() {
    track.play();
    if (game.current.phase !== "paused") return;
    game.current.phase = "playing";
    focusFlight();
  }
  function advance() {
    track.play();
    nextLevel(game.current);
    audio.current?.play("start");
    setMessage(
      `Next stop: ${LEVELS[game.current.level].sector}. ${LEVELS[game.current.level].rescue} is counting on you!`,
    );
    focusFlight();
  }
  function retry() {
    track.play();
    retryLevel(game.current);
    setMessage(`Fresh shields, same brave captain. Let's rescue ${LEVELS[game.current.level].rescue}!`);
    focusFlight();
  }
  function missionMap(level = game.current.level) {
    game.current = createGame(profileRef.current.difficulty, undefined, level);
    keys.current.clear();
    pointer.current = null;
    audio.current?.stop();
    setMessage("Choose a mission, Captain. Your unlocked worlds are ready to explore.");
    refresh();
  }
  function chooseLevel(level: number) {
    if (level > profileRef.current.furthestLevel || game.current.phase !== "ready") return;
    missionMap(level);
  }
  function chooseDifficulty(difficulty: Difficulty) {
    if (game.current.phase !== "ready") return;
    saveProfile({ difficulty });
    game.current = createGame(difficulty, undefined, game.current.level);
    refresh();
  }
  function steer(event: React.PointerEvent<HTMLElement>) {
    if (game.current.phase !== "playing") return;
    if (event.pointerType !== "mouse" && pointer.current !== event.pointerId) return;
    if (pointer.current !== null && pointer.current !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    moveShip(game.current, ((event.clientX - bounds.left) / bounds.width) * WORLD.width);
  }
  function grab(event: React.PointerEvent<HTMLElement>) {
    if (game.current.phase !== "playing" || pointer.current !== null || event.button !== 0) return;
    event.preventDefault();
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    canvas.current?.focus({ preventScroll: true });
    steer(event);
    audio.current?.unlock();
  }
  function release(event: React.PointerEvent<HTMLElement>) {
    if (pointer.current === event.pointerId) pointer.current = null;
  }
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else if (arena.current?.requestFullscreen) await arena.current.requestFullscreen();
      else setMessage("Turn your tablet sideways for a bigger flight deck.");
    } catch {
      setMessage("Turn your tablet sideways for a bigger flight deck.");
    }
  }

  const playing = view.phase === "playing";
  const lobby = view.phase === "ready";
  const level = LEVELS[view.level];
  const bits = useGoals(
    "space-rescue",
    view.weaponTier > 1 || profile.totalRescues > 0,
    profile.totalRescues > 0,
    profile.victories > 0,
  );
  function menu() {
    missionMap();
  }
  return (
    <GameFrame
      id="space-rescue"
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
            <span style={{ color: "#ff749a" }} aria-label={view.lives + " lives"}>
              {"♥".repeat(view.lives)}
            </span>
            <span>{view.score}</span>
            <Rating bits={(1 << view.energy) - 1} />
          </>
        ) : undefined
      }
    >
      {lobby && (
        <Lobby
          id="space-rescue"
          sound={track}
          onStart={start}
          hint={"Captain Bradley, rescue " + level.rescue + "! Steer left and right."}
          disabled={!loaded || !canvasAvailable}
          record={
            storageAvailable
              ? "Best " + profile.bestScore + " • " + profile.totalRescues + " rescues"
              : "Playing without saving"
          }
        >
          <Choice<Difficulty>
            label="Difficulty"
            value={view.difficulty}
            options={[
              ["cadet", "Space cadet"],
              ["ace", "Ace pilot"],
            ]}
            onChange={chooseDifficulty}
          />
          <div className="choice" aria-label="Rescue missions">
            {LEVELS.map((mission, i) => (
              <button
                key={i}
                onClick={() => chooseLevel(i)}
                aria-pressed={i === view.level}
                disabled={i > profile.furthestLevel}
              >
                {mission.rescue}
              </button>
            ))}
          </div>
        </Lobby>
      )}
      <Stage ratio={WORLD.width / WORLD.height} hidden={lobby}>
        <canvas
          ref={canvas}
          width={960}
          height={720}
          tabIndex={playing ? 0 : -1}
          aria-label="Steer with your mouse, touch, or left and right arrow keys. Dodge the orange spots and collect stars."
          onPointerDown={grab}
          onPointerMove={steer}
          onPointerUp={release}
          onPointerCancel={(e) => {
            release(e);
            pause();
          }}
          onLostPointerCapture={release}
          onContextMenu={(e) => e.preventDefault()}
        />
        <div className="gameTag">{view.boss ? "Boss" : level.sector + " • " + (view.wave + 1) + "/2"}</div>
        {view.boost > 3.6 ? (
          <div className="shout">Rainbow boost!</div>
        ) : (
          view.upgradeFlash > 0 && (
            <div className="shout">
              {weaponNames[view.weaponTier - 1]}
              <small>Level up!</small>
            </div>
          )
        )}
      </Stage>
      {!lobby && (
        <p className="gameNote">Steer with the mouse, touch or arrows • Catch stars • Dodge orange</p>
      )}
      {view.phase === "paused" && <Pause resume={resume} menu={menu} />}
      {view.phase === "rescued" && (
        <Result
          title={level.rescue + " is safe!"}
          detail={rescueLines[view.level]}
          celebrate
          run={advance}
          action={"Rescue " + LEVELS[view.level + 1].rescue}
          extra={<MenuButton menu={() => missionMap(view.level + 1)} />}
        />
      )}
      {view.phase === "lost" && (
        <Result
          title="Ready, captain?"
          detail="Your crew is safe. Let’s try this mission again!"
          run={retry}
          action="Try again"
          extra={<MenuButton menu={menu} />}
        />
      )}
      {view.phase === "won" && (
        <Result
          title="Everyone’s home!"
          detail={view.score + " points • Best " + profile.bestScore}
          celebrate
          bits={bits}
          run={() => {
            missionMap(0);
            start();
          }}
          action="Play again"
          extra={<MenuButton menu={() => missionMap(0)} />}
        />
      )}
      <span role="status" className="sr-only">
        {message}
      </span>
      {!canvasAvailable && <p>Space Rescue needs a browser with canvas support.</p>}
    </GameFrame>
  );
}
