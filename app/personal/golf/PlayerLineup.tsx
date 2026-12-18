"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import * as T from "three";
import { createGolfer } from "./golfer";
import { playerIds, players, type PlayerId } from "./players";
import { release } from "./view";
import { watchGamepad, type GamepadAction } from "./gamepad";
import css from "./lineup.module.css";

// The same orthographic camera and the same ground plane for all three players.
// Changing the selection only turns the golfer and brings up his key light.
function makeLineup(canvas: HTMLCanvasElement, renderer: T.WebGLRenderer) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1.875, 1.875, 2.35, -0.1, 0.1, 20);
  camera.position.set(6, 0, 0);
  camera.lookAt(0, 0, 0);
  const key = new T.DirectionalLight(0xfff3d9, 2.05);
  key.position.set(4, 5, 2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.normalBias = 0.007;
  key.shadow.bias = -0.00065;
  Object.assign(key.shadow.camera, { left: -2.3, right: 2.3, top: 2.9, bottom: -1.6, near: 0.1, far: 14 });
  const rim = new T.DirectionalLight(0xffe5b4, 2.3);
  rim.position.set(-3, 4, -1.5);
  const fill = new T.DirectionalLight(0xe4f4ff, 0.85);
  fill.position.set(4, 1, -3);
  scene.add(key, rim, fill, new T.HemisphereLight(0xfffaff, 0xd5cfb9, 1.3));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.setClearColor(0, 0);
  const lineup = playerIds.map((id, i) => {
    const golfer = createGolfer(id);
    golfer.root.position.z = (1 - i) * 1.25;
    const lamp = new T.PointLight(0xfff3dc, 0, 1.65, 1);
    lamp.position.set(0.89, players[id].inches / 36 - 0.32, golfer.root.position.z + 0.28);
    scene.add(golfer.root, lamp);
    return { golfer, id, lamp, amount: 0 };
  });
  let last = 0,
    width = 0,
    height = 0;
  function draw(now: number, selected: PlayerId, still: boolean) {
    const wait = now - last;
    const resize = width !== canvas.clientWidth || height !== canvas.clientHeight;
    if (!resize && wait < 40) return;
    if (!resize && still && lineup.every(({ id, amount }) => amount === Number(id === selected))) return;
    if (resize) {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
      renderer.setSize(width, height, false);
    }
    for (const [i, actor] of lineup.entries()) {
      const focus = Number(actor.id === selected);
      actor.amount = T.MathUtils.lerp(
        actor.amount,
        focus,
        still || !last ? 1 : 1 - Math.exp(-wait * 0.012),
      );
      const value = actor.amount;
      actor.lamp.intensity = value * 0.9;
      actor.golfer.root.rotation.y = (0.38 - value * 0.25) * (i === 2 ? -1 : 1);
      actor.golfer.posePortrait(still ? 0 : now * 0.001 + 1.27 * i);
    }
    last = now;
    renderer.render(scene, camera);
  }
  return {
    draw,
    dispose() {
      release(scene);
      key.shadow.dispose();
      renderer.dispose();
    },
  };
}

export function PlayerLineup({
  selected,
  choose,
  paused,
  begin,
}: {
  selected: PlayerId;
  choose: (id: PlayerId) => void;
  paused: boolean;
  begin: () => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  const selection = useEffectEvent(() => (paused ? null : selected));
  const onInput = useEffectEvent((action: GamepadAction) => {
    if (paused) {
      const choices = Array.from(
        document.querySelectorAll<HTMLButtonElement>('main [role="dialog"] button'),
      );
      const cancel = choices.at(-1);
      if (action === "cancel") cancel?.click();
      if (action === "swing") {
        const current = choices.find((button) => button === document.activeElement);
        if (current) current.click();
        else cancel?.focus();
      }
      if (["up", "down", "left", "right"].includes(action)) {
        const next = choices.find((button) => button !== document.activeElement);
        next?.focus();
      }
      return;
    }
    if (action === "swing") {
      begin();
      return;
    }
    const step =
      action === "left" || action === "prev" ? -1 : action === "right" || action === "next" ? 1 : 0;
    if (step) choose(playerIds[(playerIds.indexOf(selected) + step + playerIds.length) % playerIds.length]);
  });
  useEffect(
    () =>
      watchGamepad(
        (action) => onInput(action),
        () => {},
      ),
    [],
  );
  useEffect(() => {
    const c = canvas.current!;
    let renderer: T.WebGLRenderer;
    try {
      renderer = new T.WebGLRenderer({ canvas: c, antialias: true, alpha: true });
    } catch {
      const id = requestAnimationFrame(() => setFallback(true));
      return () => cancelAnimationFrame(id);
    }
    const stage = makeLineup(c, renderer);
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    let id = 0;
    function frame(now: number) {
      const current = selection();
      if (current) stage.draw(now, current, quiet.matches);
      id = requestAnimationFrame(frame);
    }
    id = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(id);
      stage.dispose();
    };
  }, []);
  return (
    <fieldset className={css.roster}>
      <legend>Choose your golfer</legend>
      <div className={css.row} data-fallback={fallback}>
        <canvas aria-hidden ref={canvas} />
        {playerIds.map((id) => {
          const player = players[id];
          return (
            <label key={id} className={css.player} data-selected={selected === id}>
              <input
                type="radio"
                name="golfer"
                aria-label={player.name}
                value={id}
                checked={id === selected}
                onChange={() => choose(id)}
              />
              <span className={css.stage} aria-hidden>
                {fallback && player.name[0]}
              </span>
              <span className={css.details}>
                <span className={css.name}>{player.name}</span>
                <span className={css.height}>{player.height}</span>
                <svg viewBox="0 0 20 20" aria-hidden>
                  <path
                    d="m5 10 3.5 3.5L15 7"
                    strokeWidth="2.2"
                    stroke="currentColor"
                    fill="none"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
