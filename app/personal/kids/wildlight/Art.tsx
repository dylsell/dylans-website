import Image from "next/image";
import { moves, path, type Element } from "./game";
import { species } from "./species";
import css from "./game.module.css";

const glyphs = {
  W: "M0 0h3v9h1V4h1V3h2v1h1v5h1V0h3v11h-1v2H8v-1H7v-2H5v2H4v1H1v-2H0Z",
  I: "M0 0h5v2H4v9h1v2H0v-2h1V2H0Z",
  L: "M0 0h3v10h5v3H0Z",
  D: "M0 0h7v1h1v1h1v9H8v1H7v1H0Z M3 3v7h3V3Z",
  G: "M2 0h6v1h1v3H6V3H3v7h3V8H5V6h4v6H8v1H2v-1H1v-1H0V2h1V1h1Z",
  H: "M0 0h3v5h3V0h3v13H6V8H3v5H0Z",
  T: "M0 0h9v3H6v10H3V3H0Z",
};
const letters = [
  ["W", 3, 2],
  ["I", 17, 1],
  ["L", 24, 1],
  ["D", 34, 0],
  ["L", 45, 0],
  ["I", 55, 0],
  ["G", 62, 1],
  ["H", 73, 1],
  ["T", 84, 2],
] as const;

export function Logo() {
  return (
    <h1 className={css.logo} aria-label="Bradley’s Wildlight">
      <span aria-hidden="true">
        <Glyph name="glint" />
        Bradley’s
        <Glyph name="glint" />
      </span>
      <svg aria-hidden="true" viewBox="0 -2 96 22" shapeRendering="crispEdges">
        <defs>
          <linearGradient id="sunshine" x2="0" y2="1">
            <stop stopColor="#fff9bb" />
            <stop offset=".09" stopColor="#fff9bb" />
            <stop offset=".09" stopColor="#ffea56" />
            <stop offset=".49" stopColor="#ffdc31" />
            <stop offset=".49" stopColor="#ffbf20" />
            <stop offset=".84" stopColor="#ffb11b" />
            <stop offset=".84" stopColor="#ff9221" />
          </linearGradient>
          <g id="word">
            {letters.map(([ch, x, y]) => (
              <path key={x} d={glyphs[ch]} transform={`translate(${x} ${y})`} fillRule="evenodd" />
            ))}
          </g>
        </defs>
        <use href="#word" y="2" stroke="#102048" strokeWidth="3.8" fill="#102048" />
        <use href="#word" stroke="#102048" strokeWidth="3.8" fill="#102048" />
        <use href="#word" y="1.7" stroke="#1d5187" strokeWidth="1.7" fill="#1066a0" />
        <use href="#word" y=".8" stroke="#241e42" strokeWidth="1.75" fill="#c65519" />
        <use href="#word" stroke="#231d3c" strokeWidth="1.4" fill="#c55317" />
        <use href="#word" fill="url(#sunshine)" />
        <path fill="#fff" d="M4 4h1v2H4zM25 3h1v2h-1zM35 2h1v2h-1zM46 2h1v2h-1zM74 3h1v2h-1zM85 4h1v1h-1z" />
      </svg>
      <i />
      <i />
      <i />
    </h1>
  );
}

const glyph = {
  glint: "M9 0h2v5h2v2h2v2h5v2h-5v2h-2v2h-2v5H9v-5H7v-2H5v-2H0V9h5V7h2V5h2Z",
  star: "M9 0h2v3h2v3h6v3h-2v2h-2v3h1v5h-3v-2h-2v-1H9v1H7v2H4v-5h1v-3H3V9H1V6h6V3h2Z",
  play: "M4 1h3v2h3v2h3v2h3v2h2v2h-2v2h-3v2h-3v2h-3v2H4Z",
  crown: "M1 4h2v2h2v2h2V5h2V2h2v3h2v3h2V6h2V4h2v6h-1v4H2v-4H1ZM2 16h16v2H2Z",
  book: "M4 1h13v13H5v2h12v2H4v-1H2V3h2ZM7 4v2h6V4Z",
  map: "M1 4h2V3h2V2h3v1h3v1h3V3h2V2h3v14h-2v1h-2v1h-3v-1H9v-1H6v1H4v1H1ZM6 5v9h2V5Zm6 1v9h2V6Z",
  shield: "M8 1h4v1h4v1h3v8h-1v3h-2v2h-2v2h-2v1H8v-1H6v-2H4v-2H2v-3H1V3h3V2h4ZM5 6v5h1v2h2v2h2V5H8v1Z",
  swords:
    "M1 1h4v2h2v2h2v2h2V5h2V3h2V1h4v4h-2v2h-2v2h-2v2h2v1h1v-2h2v3h-1v2h1v1h1v3h-3v-1h-1v-1h-2v1h-3v-2h2v-1h-1v-2H9v2H8v1h2v2H7v-1H5v1H4v1H1v-3h1v-1h1v-2H2v-3h2v2h1v-1h2V9H5V7H3V5H1Z",
  heart: "M3 2h5v2h4V2h5v2h2v7h-2v2h-2v2h-2v2h-2v2H9v-2H7v-2H5v-2H3v-2H1V4h2Z",
  lock: "M5 3h2V1h6v2h2v5h2v11H3V8h2Zm2 1v4h6V4Zm2 7v5h2v-5Z",
  Bloom: "M3 10V6h3V4h4V3h5V1h3v9h-2v4h-3v2H7l-4 4-2-2L13 6Z",
  Flame: "M8 0l8 9V5h1l2 6-1 5-4 3H6l-4-4V8l3 2Z",
  Tide: "M9 0h2v3h2v3h2v3h2v2h1v5h-2v2h-3v2H7v-2H4v-2H2v-5h1V9h2V6h2V3h2Z",
  Spark: "M8 0h9l-6 8h7L4 20l3-9H2Z",
  Frost: "M9 0h2v7l5-5 2 2-5 5h7v2h-7l5 5-2 2-5-5v7H9v-7l-5 5-2-2 5-5H0V9h7L2 4l2-2 5 5Z",
};
export function Glyph({ name }: { name: keyof typeof glyph }) {
  return (
    <svg viewBox="0 0 20 20" width="1em" height="1em" aria-hidden="true">
      <path fill="currentColor" fillRule="evenodd" d={glyph[name]} />
    </svg>
  );
}

export function Type({ element }: { element: Element }) {
  return (
    <span className={css.type} style={{ backgroundColor: moves[element].ink }}>
      <Glyph name={element} />
      {element}
    </span>
  );
}

export function Sprite({ id, lazy = false }: { id: number; lazy?: boolean }) {
  return (
    <Image
      unoptimized
      className={css.sprite}
      src={path + "creatures/" + id + ".webp"}
      alt={species[id].name}
      width={256}
      height={256}
      loading={lazy ? "lazy" : "eager"}
      draggable={false}
    />
  );
}

export function Sparkles() {
  return (
    <div className={css.sparkles} aria-hidden="true">
      {Array.from({ length: 24 }, (_, i) => (
        <i
          key={i}
          style={{
            left: 2 + ((i * 67) % 96) + "%",
            top: 4 + ((i * 41) % 94) + "%",
            animationDelay: -i * 1.32 + "s",
            fontSize: 7 + (i % 5) * 4 + "px",
          }}
        >
          <Glyph name="glint" />
        </i>
      ))}
    </div>
  );
}
