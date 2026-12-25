import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { type Journey, count, keeper, keeperAt, isKeeper, path, team, islands, level } from "./game";
import Explorer from "./Explorer";
import { Glyph, Sprite } from "./Art";
import { species } from "./species";
import { Icon } from "../_arcade/ui";
import css from "./game.module.css";

type Point = { x: number; y: number };
const footprints = [
  { x: 63, y: 36 },
  { x: 26, y: 46 },
  { x: 72, y: 70 },
  { x: 34, y: 76 },
];
const start = { x: 49, y: 59 };
const keys: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowRight: [1, 0],
  ArrowLeft: [-1, 0],
  w: [0, -1],
  s: [0, 1],
  d: [1, 0],
  a: [-1, 0],
};
const percent = (p: Point) => ({ left: p.x + "%", top: p.y + "%" });
const limit = (v: number, low: number, high: number) => Math.min(high, Math.max(low, v));

type Props = {
  j: Journey;
  wild: number[];
  onMeet: (id: number) => void;
  onWhistle: () => void;
  onMap: () => void;
  onBook: () => void;
  paused: boolean;
};

export default function Field({ j, wild, onMeet, onWhistle, onMap, onBook, paused }: Props) {
  const board = useRef<HTMLDivElement>(null);
  const [pose, setPose] = useState<{
    point: Point;
    facing: "up" | "down" | "left" | "right";
    moving: boolean;
  }>({
    point: start,
    facing: "down",
    moving: false,
  });
  const player = useRef(start);
  const target = useRef<(Point & { slot?: number }) | null>(null);
  const reached = useRef(false);
  const home = j.island;
  const needed = keeperAt - count(j, home);
  const cleared = keeper(home) in j.wins;
  const hint = cleared
    ? home < islands.length - 1
      ? "New island open!"
      : "All keepers found!"
    : needed > 0
      ? `Find ${needed} more ${needed === 1 ? "friend" : "friends"}`
      : "Catch the keeper!";
  const slots = useMemo(
    () => footprints.map((p, i) => ({ ...p, x: home === 1 && i === 2 ? 65 : p.x })),
    [home],
  );

  useEffect(() => {
    if (paused) return;
    const el = board.current!;
    const held = new Set<string>();
    const stop = () => {
      held.clear();
      target.current = null;
      setPose((p) => (p.moving ? { ...p, moving: false } : p));
    };
    const down = (e: KeyboardEvent) => {
      if (e.metaKey || e.altKey || e.ctrlKey) return;
      if (Object.hasOwn(keys, e.key)) {
        e.preventDefault();
        held.add(e.key);
        target.current = null;
      } else if ((e.key === " " || e.key === "Enter") && !e.repeat && e.target === document.body) {
        e.preventDefault();
        const d = (p: Point) =>
          Math.hypot((player.current.x - p.x) * el.clientWidth, (player.current.y - p.y) * el.clientHeight);
        const slot = slots.reduce((best, p, i) => (d(p) < d(slots[best]) ? i : best), 0);
        target.current = { ...slots[slot], slot };
      }
    };
    const up = (e: KeyboardEvent) => held.delete(e.key);
    let frame: number;
    let last = performance.now();
    // Clear a previously interrupted walk when returning from a dialog.
    let walking = true;
    function walk(now: number) {
      frame = requestAnimationFrame(walk);
      const dt = Math.max(0, Math.min(50, now - last));
      last = now;
      if (reached.current) return;
      if (!held.size && !target.current) {
        if (walking) setPose((p) => (p.moving ? { ...p, moving: false } : p));
        walking = false;
        return;
      }
      const w = el.clientWidth / 100,
        h = el.clientHeight / 100;
      const { x, y } = player.current;
      const dest = target.current;
      let dx = 0,
        dy = 0;
      for (const key of held) {
        dx += keys[key][0];
        dy += keys[key][1];
      }
      if (dest) {
        dx = (dest.x - x) * w;
        dy = (dest.y - y) * h;
      }
      const distance = Math.hypot(dx, dy);
      const speed = Math.max(0.25, Math.hypot(w, h) * (dest ? 0.052 : 0.025)) * dt;
      if (dest && distance < (dest.slot !== undefined ? Math.min(w, h) * 8 : speed + 1)) {
        stop();
        if (dest.slot !== undefined) {
          reached.current = true;
          onMeet(wild[dest.slot]);
        }
        return;
      }
      if (!distance) return;
      const step = speed / distance;
      const point = {
        x: limit(x + (dx * step) / w, 15, home === 1 ? 72 : 84),
        y: limit(y + (dy * step) / h, 31, 82),
      };
      player.current = point;
      walking = true;
      setPose({
        point,
        facing: Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up",
        moving: true,
      });
      if (!dest) {
        const slot = slots.findIndex(
          (p) => Math.hypot((point.x - p.x) * w, (point.y - p.y) * h) < Math.min(w, h) * 6,
        );
        if (slot !== -1) {
          reached.current = true;
          onMeet(wild[slot]);
        }
      }
    }
    frame = requestAnimationFrame(walk);
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", stop);
      cancelAnimationFrame(frame);
      target.current = null;
    };
  }, [paused, onMeet, wild, home, slots]);

  return (
    <>
      <div
        className={css.field}
        ref={board}
        style={
          {
            "--land": `url(${path}land-${home}.webp)`,
            "--portrait": `url(${path}portrait-${home}.webp)`,
          } as CSSProperties
        }
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          target.current = {
            x: limit(((e.clientX - box.left) * 100) / box.width, 15, home === 1 ? 72 : 84),
            y: limit(((e.clientY - box.top) * 100) / box.height, 31, 82),
          };
        }}
      >
        {wild.map((id, i) => (
          <button
            key={id}
            type="button"
            className={css.roamer}
            aria-label={`Meet ${isKeeper(id) ? "keeper " : ""}${species[id].name}`}
            style={{ ...percent(slots[i]), zIndex: Math.floor(slots[i].y) }}
            onClick={(e) => {
              e.stopPropagation();
              target.current = { ...slots[i], slot: i };
            }}
          >
            {isKeeper(id) ? (
              <span className={css.crown}>
                <Glyph name="crown" />
              </span>
            ) : (
              id in j.wins && <span className={css.check}>✓</span>
            )}
            <span className={css.hop} style={{ animationDelay: -i * 0.6 + "s" }}>
              <Sprite id={id} />
            </span>
          </button>
        ))}
        <div className={css.walker} style={{ ...percent(pose.point), zIndex: Math.floor(pose.point.y) }}>
          <Explorer facing={pose.facing} moving={!paused && pose.moving} />
          <span className={css.follower} data-left={pose.facing === "left"}>
            <Sprite id={j.partner} />
          </span>
        </div>
      </div>
      <div className={css.location}>
        <button onClick={onMap} aria-label="Island map">
          <Glyph name="map" />
          {islands[home]}
        </button>
        <div>
          {cleared ? <Glyph name="star" /> : <Glyph name="crown" />}
          {hint}
        </div>
      </div>
      <div className={css.dock}>
        <button className={css.partner} onClick={onBook}>
          <Sprite id={j.partner} />
          <span>
            {species[j.partner].name}
            <small>Lv. {level(j.partner, j.wins[j.partner])}</small>
          </span>
        </button>
        <button onClick={onWhistle} aria-label="Whistle for different creatures">
          <Icon name="replay" />
          Whistle
        </button>
        <button onClick={onBook} aria-label="Field guide">
          <Glyph name="book" />
          {team(j).length} / 150
        </button>
      </div>
    </>
  );
}
