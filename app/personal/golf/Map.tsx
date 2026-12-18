"use client";

import { memo, useId, useMemo } from "react";
import type { Shot } from "./shots";
import type { Hole, Point } from "./terrain";

const brass = "#f4cf7d";
const ink = "#102c23";
const width = 126,
  height = 280;

function layout(hole: Hole) {
  const path = hole.path.map((p) => p.x);
  const lo = Math.min(...path, ...hole.water.flatMap((pond) => pond.points.map((p) => p.x + 15))),
    hi = Math.max(...path);
  const sy = 230 / hole.length;
  // Widen long holes slightly so small bunkers stay legible on phones.
  const sx = Math.min(1.52 * sy, 108 / (hi - lo + 111));
  const center = (lo + hi) / 2,
    base = height - 24;
  const x = (yard: number) => width / 2 + (yard - center) * sx;
  const y = (yard: number) => base - yard * sy;
  const yardage = (px: number, py: number) => ({
    x: (px - width / 2) / sx + center,
    y: (base - py) / sy,
  });
  const project = (point: Point) => ({ x: x(point.x), y: y(point.y) });
  return { x, y, yardage, project };
}
type Layout = ReturnType<typeof layout>;

function coords(p: Point) {
  return p.x.toFixed(2) + "," + p.y.toFixed(2);
}
function smoothRing(points: Point[]) {
  const middle = (a: Point, b: Point) => coords({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
  return (
    "M" +
    middle(points[0], points[points.length - 1]) +
    points.map((p, i) => "Q" + coords(p) + " " + middle(p, points[(i + 1) % points.length])).join("") +
    "Z"
  );
}

const Landscape = memo(function Landscape({ hole, map }: { hole: Hole; map: Layout }) {
  const id = useId();
  const paint = (part: string) => "url(#" + id + part + ")";
  const ring = (shape: { points: Point[] }) => smoothRing(shape.points.map(map.project));
  const flank = (sign: number) =>
    Array.from({ length: 44 }, (_, i) => {
      const t = i / 43,
        y = t * hole.length;
      let w = hole.edge(y) * (0.69 + 0.31 * Math.sin(Math.PI * t) ** 0.42);
      // On the closing doglegs the pond reaches outside the usual tree line.
      for (const pond of hole.water) {
        for (const bank of pond.points) {
          w = Math.max(w, (bank.x - hole.center(y)) * sign + 15 - Math.abs(bank.y - y) * 0.85);
        }
      }
      const d = Math.sin(i * 2.34 + sign * hole.index) * 2.1;
      return { x: map.x(hole.center(y) + sign * (w + d)), y: map.y(y) };
    });
  const left = flank(-1),
    right = flank(1).reverse();
  const cap = (p: Point, q: Point, dir: number) =>
    [p.x * 0.82 + q.x * 0.18, p.x * 0.51 + q.x * 0.49, p.x * 0.18 + q.x * 0.82].map((x, i) => ({
      x,
      y: p.y + dir * (i === 1 ? 19 : 14),
    }));
  const outline = smoothRing([
    ...left,
    ...cap(left[43], right[0], -1),
    ...right,
    ...cap(right[43], left[0], 1),
  ]);
  const tee = map.project(hole.tee);
  return (
    <>
      <defs>
        <linearGradient id={id + "grass"} x2="100%" y2="63%">
          <stop stopColor="#2c633d" />
          <stop offset=".47" stopColor="#679444" />
          <stop offset="1" stopColor="#376f3a" />
        </linearGradient>
        <radialGradient id={id + "trees"} cx=".31" cy=".24" r=".74">
          <stop stopColor="#89a558" />
          <stop offset=".5" stopColor="#4e8042" />
          <stop offset="1" stopColor="#21482f" />
        </radialGradient>
        <pattern
          id={id + "cut"}
          width="12"
          height="13"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-31)"
        >
          <rect width="12" height="13" fill="#92bb57" />
          <rect width="12" height="6.5" fill="#a2c666" />
        </pattern>
        <pattern id={id + "pond"} width="9" height="6" patternUnits="userSpaceOnUse">
          <rect width="9" height="6" fill="#438c97" />
          <path d="M0 1h4m1 3h2" stroke="#9eddd9" opacity=".55" strokeWidth=".8" />
        </pattern>
        <clipPath id={id + "clip"}>
          <path d={outline} />
        </clipPath>
      </defs>
      <path d={outline} fill={ink} stroke={ink} strokeWidth="9" strokeOpacity=".67" />
      <path d={outline} fill={paint("grass")} stroke="#adc17b" strokeWidth="2" strokeOpacity=".86" />
      <g clipPath={paint("clip")}>
        {hole.fairway.map((s, i) => (
          <path key={i} d={ring(s)} fill={paint("cut")} stroke="#82a94a" strokeWidth="2.4" />
        ))}
        {[...hole.water, ...hole.marsh].map((s, i) => (
          <path key={i} d={ring(s)} fill={paint("pond")} stroke="#23636f" strokeWidth="1.3" />
        ))}
        <path d={ring(hole.green)} fill="#c1d97c" stroke="#8ebb59" strokeWidth="2" />
        {hole.sand.map((s, i) => (
          <path key={i} d={ring(s)} stroke="#77643b" strokeWidth=".77" fill="#f8e4b2" />
        ))}
      </g>
      {[...left, ...right].map((p, i) => {
        const scale = 0.7 + 0.63 * Math.sin(i * 7.7 + hole.index) ** 2;
        const x = p.x + Math.cos(i * 22.3) * 2.3,
          y = p.y + Math.cos(i * 7) * 1.5;
        return (
          <path
            key={i}
            transform={`translate(${x} ${y}) scale(${scale})`}
            d="M-3-2Q-3-5 0-4Q2-5 3-3Q5-2 4 0Q5 3 2 3Q0 5-2 3Q-5 3-4 1Q-6-1-3-2Z"
            fill={paint("trees")}
            stroke="#294b29"
            strokeWidth=".52"
            opacity={i % 3 === 0 ? 0.89 : 1}
          />
        );
      })}
      <g transform={`translate(${tee.x} ${tee.y}) rotate(${(hole.teeAngle * 180) / Math.PI})`}>
        <rect
          x="-5.2"
          y="-7"
          width="10.4"
          height="14"
          rx="2.1"
          fill="#a6c76b"
          stroke="#49823d"
          strokeWidth="1.1"
        />
        <path d="M-5 0h2m6 0h2" stroke={brass} strokeWidth="1.7" />
      </g>
    </>
  );
});

function trace(map: Layout, preview: Shot) {
  const { samples, landing } = preview;
  const contact = Math.max(
    0,
    samples.findIndex((p) => p.x === landing.x && p.y === landing.y),
  );
  const line = (points: Point[]) =>
    points
      .filter((_, i) => i % 6 === 0 || i === points.length - 1)
      .map((p) => coords(map.project(p)))
      .join(" ");
  return {
    flight: line(samples.slice(0, contact + 1)),
    roll: line(samples.slice(contact)),
  };
}

export function CourseMap({
  hole,
  start,
  preview,
  onTarget,
  ball,
}: {
  hole: Hole;
  start: Point;
  preview: Shot;
  onTarget: (p: Point) => void;
  ball?: Point;
}) {
  const map = useMemo(() => layout(hole), [hole]);
  const { flight, roll } = useMemo(() => trace(map, preview), [map, preview]);
  const origin = map.project(ball ?? start),
    pin = map.project(hole.pin);
  const end = map.project(preview.end),
    landing = map.project(preview.landing);
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      height="100%"
      style={{
        display: "block",
        touchAction: "manipulation",
        cursor: ball ? "default" : "crosshair",
        pointerEvents: ball ? "none" : "auto",
      }}
      role={ball ? "img" : "button"}
      tabIndex={ball ? undefined : 0}
      aria-label={
        ball
          ? "Ball in flight"
          : "Aim on the hole map. Use the arrow keys to adjust or Enter to aim at the pin."
      }
      onClick={(event) => {
        if (ball) return;
        event.stopPropagation();
        const matrix = event.currentTarget.getScreenCTM();
        if (!matrix) return;
        const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
        onTarget(map.yardage(point.x, point.y));
      }}
      onKeyDown={(event) => {
        if (ball) return;
        const step = event.shiftKey ? 10 : 2;
        const p = { ...preview.end };
        switch (event.key) {
          case "ArrowUp":
            p.y += step;
            break;
          case "ArrowDown":
            p.y -= step;
            break;
          case "ArrowLeft":
            p.x -= step;
            break;
          case "ArrowRight":
            p.x += step;
            break;
          case " ":
          case "Enter":
            Object.assign(p, hole.pin);
            break;
          default:
            return;
        }
        event.stopPropagation();
        event.preventDefault();
        onTarget(p);
      }}
    >
      <rect width={width} height={height} fill="transparent" />
      <Landscape hole={hole} map={map} />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <polyline points={flight} stroke={ink} strokeOpacity=".65" strokeWidth="3.2" />
        <polyline points={flight} stroke={brass} strokeWidth="1.65" />
        <polyline points={roll} stroke={ink} strokeOpacity=".7" strokeWidth="3.2" />
        <polyline points={roll} stroke="#fffef4" strokeDasharray="1 3" strokeWidth="1.8" />
        {preview.carry > 0 && (
          <circle cx={landing.x} cy={landing.y} r="2.3" stroke={ink} strokeWidth="1.1" fill={brass} />
        )}
        {!ball && (
          <>
            <circle cx={end.x} cy={end.y} r="5.9" stroke={ink} strokeWidth="2.8" />
            <circle
              cx={end.x}
              cy={end.y}
              r="5.9"
              stroke={preview.penalty ? "#ff8a62" : brass}
              strokeWidth="1.55"
            />
          </>
        )}
      </g>
      <g transform={`translate(${pin.x} ${pin.y})`}>
        <ellipse rx="2.7" ry="1.35" fill={ink} />
        <path d="M0 0v-18" stroke={ink} strokeWidth="2.8" />
        <path d="M0 0v-18" stroke="#fff" strokeWidth="1.4" />
        <path d="M0-19Q4-21 7-19T14-18L11-14Q6-12 0-12Z" fill={brass} stroke={ink} strokeWidth="1" />
      </g>
      <circle
        cx={origin.x}
        cy={origin.y}
        r={ball ? 4.6 : 3.8}
        fill="white"
        stroke={ink}
        strokeWidth="1.5"
      />
    </svg>
  );
}
