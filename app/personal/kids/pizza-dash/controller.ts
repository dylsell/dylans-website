import { flatCourse } from "./flat";
import { DashAudio } from "./audio";
import { Run, zoneLength, zones, kits, type Direction, type Event } from "./run";
import { earnStars, readStars } from "../_arcade/catalog";
import type { createRenderer } from "./render";

export const dashInstructions =
  "Swipe left or right to dodge. Up to jump. Down to slide. Find eight slices for a pizza boost!";
const key = "bradley-pizza-dash-v1";
type Profile = { best: number; coins: number; kit: number };
function loadProfile(): Profile {
  const profile = { best: 0, coins: 0, kit: 0 };
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (Number.isSafeInteger(raw.best) && raw.best >= 0) profile.best = raw.best;
    if (Number.isSafeInteger(raw.coins) && raw.coins >= 0) profile.coins = raw.coins;
    if (Number.isInteger(raw.kit) && kits[raw.kit]?.cost <= profile.coins) profile.kit = raw.kit;
  } catch {}
  return profile;
}

export type Screen = "title" | "running" | "paused" | "countdown" | "finished" | "help" | "locker" | "failed";
export const initial = {
  screen: "title" as Screen,
  ready: false,
  best: 0,
  bank: 0,
  kit: 0,
  bits: 0,
  meters: 0,
  coins: 0,
  combo: 0,
  hearts: 3,
  shield: false,
  boost: 0,
  pizzas: 0,
  slices: 0,
  notice: "",
  hint: null as Direction | null,
  record: false,
  count: 0,
  hit: false,
  zone: 0,
};

const directions: Record<string, Direction> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "up",
  ArrowDown: "down",
  a: "left",
  d: "right",
  w: "up",
  s: "down",
  " ": "up",
};

export function controller(
  canvas: HTMLCanvasElement,
  backup: HTMLCanvasElement,
  refresh: (s: typeof initial) => void,
  speak: (line: string) => void,
  quiet: () => void,
) {
  const audio = new DashAudio();
  let renderer: ReturnType<typeof createRenderer> | undefined;
  const profile = loadProfile();
  let game = new Run();
  let bits = readStars()["pizza-dash"] ?? 0;
  let screen: Screen = "title",
    back: Screen = "title";
  let disposed = false,
    music = true,
    frame = 0,
    prev = 0,
    lastUpdate = -1,
    deadline = 0;
  let combo = 0,
    comboUntil = 0;
  let notice = "",
    expiry = 0,
    count = 0,
    startBest = profile.best,
    credited = 0;
  let pointer: { id: number; x: number; y: number } | null = null;

  function paint() {
    lastUpdate = game.time;
    refresh({
      screen,
      ready: !!renderer,
      best: profile.best,
      bank: profile.coins,
      kit: profile.kit,
      bits,
      meters: Math.floor(game.distance),
      coins: game.coins,
      combo: game.time < comboUntil ? combo : 0,
      hearts: game.hearts,
      shield: game.shield,
      boost: game.boost,
      pizzas: game.pizzas,
      slices: game.slices,
      zone: game.zone,
      notice: game.time < expiry ? notice : "",
      hint: game.hint,
      count,
      hit: game.flash > 0.38,
      record: Math.floor(game.distance) > startBest,
    });
  }
  function save() {
    profile.best = Math.max(profile.best, Math.floor(game.distance));
    profile.coins += game.coins - credited;
    credited = game.coins;
    try {
      localStorage.setItem(key, JSON.stringify(profile));
    } catch {}
  }
  function say(message: string, duration = 1.3, voice = "") {
    notice = message;
    expiry = game.time + duration;
    if (voice) speak(voice);
  }
  function soundtrack() {
    if (music && screen === "running") audio.play(game.zone);
    else audio.pause();
  }
  function handle(event: Event) {
    switch (event.type) {
      case "zone":
        soundtrack();
        audio.fx("zone");
        if (game.boost < 3) say(zones[game.zone], 1.75);
        break;
      case "hit":
        audio.fx("hit");
        say(
          event.item.kind === "jump"
            ? "Jump over red!"
            : event.item.kind === "slide"
              ? "Slide under blue!"
              : "Dodge to the side!",
          1.18,
        );
        break;
      case "block":
        audio.fx("shield");
        say("Nice save!", 1);
        break;
      case "shield":
        audio.fx("shield");
        say("Bubble shield!");
        break;
      case "smash":
        audio.fx("lane");
        break;
      case "coin":
        audio.fx("coin", game.streak);
        if (game.streak && game.streak % 10 === 0) {
          combo = game.streak;
          comboUntil = game.time + 1.1;
        }
        break;
      case "slice":
        audio.fx("slice", game.slices || 8);
        if (game.slices === 4) say("Half a pizza!", 1.6, "Four slices. Half a pizza!");
        else if (game.slices === 2 && game.pizzas === 0) say("A quarter!", 1.2, "Two slices. A quarter!");
        break;
      case "pizza":
        audio.fx("pizza");
        say("Whole pizza!", 1.6, "Eight slices. A whole pizza!");
        break;
      case "over":
        screen = "finished";
        soundtrack();
        quiet();
        audio.fx(Math.floor(game.distance) > startBest ? "record" : "over");
        save();
    }
    if (event.type === "slice" || event.type === "zone") {
      const met = [game.pizzas > 0 || game.slices >= 4, game.pizzas > 0, game.distance >= 2 * zoneLength];
      if (met.some((value, i) => value && !(bits & (1 << i)))) bits = earnStars("pizza-dash", met);
      save();
    }
  }
  function loop(now: number) {
    if (screen === "countdown") {
      const n = Math.max(0, Math.ceil((deadline - now) / 620));
      if (n !== count) {
        count = n;
        audio.fx(n ? "tick" : "go");
        paint();
      }
      if (!count) {
        screen = "running";
        prev = now;
        soundtrack();
        paint();
      }
    }
    if (screen === "running") {
      const dt = Math.min(0.095, Math.max(0, (now - prev) * 0.001));
      prev = now;
      const before = game.hint;
      const meters = game.distance;
      const events = game.step(dt);
      for (const e of events) handle(e);
      if (
        startBest >= 30 &&
        meters < startBest + 1 &&
        game.distance >= startBest + 1 &&
        expiry <= game.time &&
        game.hearts
      ) {
        say("New best!", 1.1);
        audio.fx("go");
      }
      if (game.hint && game.hint !== before) {
        const hint = game.hint;
        speak(hint === "up" ? "Jump!" : hint === "down" ? "Slide!" : hint === "left" ? "Left!" : "Right!");
      }
      renderer?.draw(game, profile.kit, events);
      if (events.length || before !== game.hint || game.time - lastUpdate >= 0.055) paint();
    }
    if (screen === "running" || screen === "countdown") frame = requestAnimationFrame(loop);
  }
  function move(direction: Direction) {
    if (screen !== "running") return;
    const cue = game.move(direction);
    if (cue) audio.fx(cue);
    paint();
  }
  function start() {
    if (!renderer) return;
    audio.unlock();
    quiet();
    cancelAnimationFrame(frame);
    game = new Run();
    credited = 0;
    comboUntil = 0;
    startBest = profile.best;
    count = 0;
    pointer = null;
    screen = "running";
    say(zones[0], 1.35);
    audio.fx("go");
    soundtrack();
    canvas.focus({ preventScroll: true });
    prev = performance.now();
    paint();
    frame = requestAnimationFrame(loop);
  }
  function pause() {
    if (screen !== "running" && screen !== "countdown") return;
    screen = "paused";
    pointer = null;
    cancelAnimationFrame(frame);
    save();
    quiet();
    soundtrack();
    paint();
  }
  function resume() {
    if (screen !== "paused" || !renderer) return;
    audio.unlock();
    quiet();
    screen = "countdown";
    deadline = performance.now() + 1730;
    count = 3;
    canvas.focus({ preventScroll: true });
    audio.fx("tick");
    paint();
    frame = requestAnimationFrame(loop);
  }
  function open(to: Screen) {
    audio.unlock();
    audio.fx("tap");
    quiet();
    if (to === "locker" || to === "help") back = screen;
    screen = to;
    if (to === "help") speak(dashInstructions);
    paint();
  }
  function close() {
    open(back);
  }
  function keyDown(e: KeyboardEvent) {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (screen === "running" && Object.hasOwn(directions, k)) {
      e.preventDefault();
      if (!e.repeat) move(directions[k]);
    } else if (!e.repeat && (k === "Escape" || k === "p")) {
      if (screen === "running" || screen === "countdown") pause();
      else if (screen === "paused") resume();
      else if (screen === "locker" || screen === "help") close();
      else if (screen === "finished") open("title");
    } else if (
      !e.repeat &&
      (k === "Enter" || k === " ") &&
      !(e.target instanceof HTMLButtonElement || e.target instanceof HTMLAnchorElement)
    ) {
      e.preventDefault();
      if (screen === "paused") resume();
      else if (screen === "title" || screen === "finished") start();
    }
  }
  function down(e: PointerEvent) {
    if (screen !== "running" || pointer || e.button !== 0) return;
    if (e.target instanceof Element && e.target.closest("button:not([data-hint])")) return;
    pointer = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (e.target === canvas) canvas.setPointerCapture(e.pointerId);
  }
  function drag(e: PointerEvent) {
    if (!pointer || pointer.id !== e.pointerId) return;
    const x = e.clientX - pointer.x,
      y = e.clientY - pointer.y;
    const threshold = Math.max(16, Math.min(33, Math.min(canvas.clientWidth, canvas.clientHeight) * 0.05));
    if (Math.max(Math.abs(x), Math.abs(y)) < threshold) return;
    pointer = null;
    // A swipe can begin over the coach button. Capture it so the subsequent
    // click cannot also perform a second move.
    if (e.type === "pointermove") canvas.setPointerCapture(e.pointerId);
    move(Math.abs(x) > Math.abs(y) ? (x < 0 ? "left" : "right") : y < 0 ? "up" : "down");
  }
  function cancel(e: PointerEvent) {
    if (pointer?.id === e.pointerId) pointer = null;
  }
  function up(e: PointerEvent) {
    drag(e);
    cancel(e);
  }
  function visibility() {
    if (document.hidden) pause();
  }
  function resize() {
    // Mobile browser bars can change the viewport on the very first tap.
    // Running frames already resize the course. Redraw static screens without pausing.
    pointer = null;
    if (screen === "paused" || screen === "countdown" || screen === "finished")
      renderer?.draw(game, profile.kit);
  }
  let usingBackup = false;
  function switchCourse() {
    if (disposed || usingBackup) return;
    usingBackup = true;
    renderer?.dispose();
    renderer = flatCourse(backup);
    if (renderer) renderer.draw(game, profile.kit);
    else {
      pause();
      screen = "failed";
    }
    paint();
  }
  function contextLost(e: globalThis.Event) {
    e.preventDefault();
    switchCourse();
  }
  const events = new AbortController();
  const options = { signal: events.signal };
  const surface = canvas.parentElement!;
  surface.addEventListener("pointerdown", down, options);
  surface.addEventListener("pointermove", drag, options);
  surface.addEventListener("pointerup", up, options);
  surface.addEventListener("pointercancel", cancel, options);
  window.addEventListener("lostpointercapture", cancel, options);
  canvas.addEventListener("webglcontextlost", contextLost, options);
  // Mobile browsers can blur a visible window as Play or Resume transfers focus.
  // Only suspend the run when the page actually leaves the foreground.
  document.addEventListener("visibilitychange", visibility, options);
  window.addEventListener("pagehide", pause, options);
  window.addEventListener("keydown", keyDown, options);
  window.addEventListener("resize", resize, options);
  import("./render")
    .then(({ createRenderer }) => {
      if (disposed || usingBackup) return;
      renderer = createRenderer(canvas);
      renderer.draw(game, profile.kit);
      paint();
    })
    .catch(switchCourse);
  return {
    start,
    pause,
    resume,
    open,
    close,
    move,
    sound(muted: boolean, enabled: boolean) {
      audio.mute(muted);
      music = enabled;
      soundtrack();
    },
    unlock() {
      audio.unlock();
    },
    wear(i: number) {
      if (kits[i].cost > profile.coins) return;
      profile.kit = i;
      audio.fx("slice", i + 3);
      save();
      paint();
    },
    dispose() {
      disposed = true;
      events.abort();
      cancelAnimationFrame(frame);
      if (screen === "running") save();
      renderer?.dispose();
      audio.dispose();
      quiet();
    },
  };
}
