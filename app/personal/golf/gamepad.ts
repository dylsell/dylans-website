const buttons = [
  [0, "swing"],
  [1, "cancel"],
  [2, "reset"],
  [3, "scout"],
  [4, "prev"],
  [5, "next"],
  [9, "menu"],
] as const;

type Direction = "left" | "right" | "up" | "down";
export type GamepadAction = (typeof buttons)[number][1] | Direction;

function pressed(pad: Gamepad, index: number) {
  const button = pad.buttons[index];
  return !!button && (button.pressed || button.value > 0.5);
}

function direction(pad: Gamepad, held?: Direction): Direction | undefined {
  const horizontal = Number(pressed(pad, 15)) - Number(pressed(pad, 14));
  const vertical = Number(pressed(pad, 13)) - Number(pressed(pad, 12));
  if (horizontal) return horizontal < 0 ? "left" : "right";
  if (vertical) return vertical < 0 ? "up" : "down";

  // Prefer one axis so a slightly diagonal aim adjustment preserves power.
  // Give the current direction a lower release threshold to avoid chatter.
  const [x = 0, y = 0] = pad.axes;
  const h = x < 0 ? "left" : "right";
  const v = y < 0 ? "up" : "down";
  const dx = Math.abs(x) + (held === h ? 0.16 : 0);
  const dy = Math.abs(y) + (held === v ? 0.16 : 0);
  if (Math.max(dx, dy) < 0.48) return;
  return dx >= dy ? h : v;
}

export function watchGamepad(
  send: (action: GamepadAction) => void,
  onConnect: (active: boolean) => void,
): () => void {
  if (typeof window === "undefined" || typeof navigator.getGamepads !== "function") {
    return () => {};
  }

  let frame = 0;
  let stopped = false;
  let connected = false;
  let previous = 0;
  let held: Direction | undefined;
  let nextRepeat = 0;
  let started = 0;
  // A held button may have opened this screen. Require a fresh press.
  let resync = true;

  function poll(now: number) {
    if (stopped || document.hidden) return;
    let pads: (Gamepad | null)[];
    try {
      pads = navigator.getGamepads();
    } catch {
      // A document's permissions policy can block polling even when the API exists.
      if (connected) onConnect(false);
      stop();
      return;
    }

    let active = false;
    let current = 0;
    let move: Direction | undefined;
    for (const pad of pads) {
      if (!pad?.connected || pad.mapping === "xr-standard") continue;
      active = true;
      for (const [index] of buttons) {
        if (pressed(pad, index)) current |= 1 << index;
      }
      move ??= direction(pad, held);
    }
    if (connected !== active) {
      connected = active;
      onConnect(active);
    }

    // On returning to the page, wait for held controls to be released.
    if (resync) {
      previous = current;
      held = move;
      nextRepeat = Infinity;
      resync = false;
    }
    const down = current & ~previous;
    previous = current;
    for (const [index, action] of buttons) {
      if (!stopped && down & (1 << index)) send(action);
    }
    if (!stopped && move && (move !== held || now >= nextRepeat)) {
      if (move !== held) {
        started = now;
        nextRepeat = now + 310;
      } else {
        nextRepeat = now + (now - started < 1050 ? 82 : 48);
      }
      send(move);
    }
    held = move;
    if (!stopped && !document.hidden) frame = window.requestAnimationFrame(poll);
  }

  function visibility() {
    window.cancelAnimationFrame(frame);
    resync = true;
    if (!document.hidden && !stopped) frame = window.requestAnimationFrame(poll);
  }

  function stop() {
    stopped = true;
    window.cancelAnimationFrame(frame);
    document.removeEventListener("visibilitychange", visibility);
  }

  document.addEventListener("visibilitychange", visibility);
  if (!document.hidden) frame = window.requestAnimationFrame(poll);
  return stop;
}
