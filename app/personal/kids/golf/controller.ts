import { type Point, type Course, clamp } from "./course";
import { aim, startingAim, trace, hz, type Shot } from "./physics";
import { renderer } from "./render";
import type { GolfAudio } from "./audio";

type Hooks = {
  audio: GolfAudio;
  previousPower?: number;
  update: (power: number, rolling: boolean, dragging: boolean) => void;
  rest: (shot: Shot) => void;
};

export function controller(
  base: HTMLCanvasElement,
  canvas: HTMLCanvasElement,
  c: Course,
  start: Point,
  hooks: Hooks,
) {
  const display = renderer(base, canvas, c);
  let angle = startingAim(c, start);
  // Keep the player's last strength. The player decides when to ease off.
  let power = hooks.previousPower ?? 61;
  let shot = trace(c, start, angle, power / 100);
  let frame = -1,
    played = 0,
    last = 0,
    id = 0,
    paused = false,
    disposed = false,
    finished = false;
  let drag: { id: number; from: Point; to: Point; prev: number; angle: number } | undefined;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const update = () => hooks.update(power, frame >= 0, !!drag);
  function preview() {
    shot = trace(c, start, angle, power / 100);
    update();
    display.draw(shot, performance.now(), -1, drag);
  }
  function shoot() {
    if (frame >= 0 || paused || drag || power < 1 || disposed) return;
    hooks.audio.putt(power / 100);
    frame = 0;
    last = performance.now();
    update();
  }
  function tick(time: number) {
    if (paused || disposed || finished) return;
    if (frame >= 0) {
      frame += (clamp(time - last, 0, 55) * hz) / 1000;
      last = time;
      const end = shot.frames.length;
      for (; played <= frame && played < end; played++) {
        const p = shot.frames[played];
        if (p.impact === "bank") hooks.audio.bank(p.speed / 520);
        if (p.impact === "sand") hooks.audio.sand();
        if (p.impact === "splash") hooks.audio.splash();
        if (p.impact === "cup") hooks.audio.cup();
      }
      display.draw(shot, time, frame);
      if (frame >= end + (shot.outcome === "rest" ? 0 : shot.outcome === "cup" ? 51 : 36)) {
        finished = true;
        hooks.rest(shot);
        return;
      }
    } else if (time - last >= (reduced ? 250 : 33)) {
      display.draw(shot, reduced ? 0 : time, -1, drag);
      last = time;
    }
    id = requestAnimationFrame(tick);
  }
  const pos = (e: PointerEvent): Point => {
    const rect = canvas.getBoundingClientRect();
    return [e.clientX - rect.left, e.clientY - rect.top];
  };
  function down(e: PointerEvent) {
    if (paused || frame >= 0 || drag || e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    hooks.audio.unlock();
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, from: pos(e), to: pos(e), prev: power, angle };
  }
  function move(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    const v = display.view();
    drag.to = pos(e);
    const span = Math.hypot(drag.from[0] - drag.to[0], drag.from[1] - drag.to[1]);
    if (span < 7) {
      power = 0;
      angle = drag.angle;
    } else {
      angle = aim(v.world(...drag.to), v.world(...drag.from));
      const reach = clamp(Math.min(v.h, v.w) * 0.29, 72, 135);
      power = clamp(Math.round(((span - 6) * 100) / reach), 1, 100);
    }
    preview();
  }
  function up(e: PointerEvent) {
    if (!drag || e.pointerId !== drag.id) return;
    move(e);
    const prev = drag;
    drag = undefined;
    if (power === 0) {
      power = prev.prev;
      const target = display.view().world(...pos(e));
      if (Math.hypot(target[0] - start[0], target[1] - start[1]) > 15) angle = aim(start, target);
      preview();
    } else shoot();
  }
  function cancel() {
    if (!drag) return;
    power = drag.prev;
    angle = drag.angle;
    drag = undefined;
    preview();
  }
  function turn(deg: number) {
    if (!paused && frame < 0 && !drag) {
      angle += (deg * Math.PI) / 180;
      preview();
    }
  }
  function strength(value: number) {
    if (!paused && frame < 0 && !drag) {
      power = clamp(value, 1, 100);
      preview();
    }
  }
  function key(e: KeyboardEvent) {
    if (e.altKey || e.metaKey || e.ctrlKey || paused) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight")
      turn((e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 5 : 1.5));
    else if (e.key === "ArrowUp" || e.key === "ArrowDown") strength(power + (e.key === "ArrowUp" ? 2 : -2));
    else if (e.key === " " || e.key === "Enter") {
      if (!e.repeat) shoot();
    } else return;
    e.preventDefault();
  }
  const observe = new ResizeObserver(() => {
    cancel();
    display.resize();
    display.draw(shot, performance.now(), frame);
  });
  observe.observe(canvas);
  const events = {
    pointerdown: down,
    pointermove: move,
    pointerup: up,
    pointercancel: cancel,
    lostpointercapture: cancel,
    keydown: key,
  };
  const abort = new AbortController();
  for (const [type, handler] of Object.entries(events))
    canvas.addEventListener(type, handler as EventListener, { signal: abort.signal });
  preview();
  id = requestAnimationFrame(tick);
  return {
    turn,
    strength,
    shoot,
    pause(value: boolean) {
      if (value === paused) return;
      paused = value;
      if (value) {
        cancelAnimationFrame(id);
        cancel();
      } else {
        last = performance.now();
        id = requestAnimationFrame(tick);
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(id);
      observe.disconnect();
      abort.abort();
    },
  };
}
