import { useId } from "react";
import { overview, routing, type Point } from "./routing";

// Offset labels from the tee just enough to leave the adjoining green clear.
// All measurements below are yards, with north at the top of the page.
const labels: Point[] = [
  [-470, -157],
  [57, 86],
  [438, 421],
  [788, 514],
  [994, 892],
  [760, 753],
  [436, 688],
  [93, 493],
  [-150, 134],
  [-478, 52],
  [-79, 448],
  [605, 709],
  [1102, 1058],
  [487, 924],
  [188, 906],
  [-219, 643],
  [-400, 411],
  [-643, 439],
];
const polygons = (rings: Point[][]) => rings.map((ring) => "M" + ring.join(" ") + "Z").join("");

const holes = routing.map((hole, i) => {
  const [[x, y], [cx, cy]] = overview[i];
  // Rotate local coordinates into the course survey, then invert screen Y.
  const east = (cx - x) / hole.length;
  const north = (cy - y) / hole.length;
  return {
    transform: `matrix(${north} ${east} ${east} ${-north} ${x} ${-y})`,
    route: "M" + hole.path.join(" "),
    fairway: polygons(hole.fairway),
    green: polygons([hole.green]),
    sand: polygons(hole.sand),
    water: polygons(hole.water),
    leader: `M${labels[i]} L${x} ${-y}`,
    pin: `translate(${cx} ${-cy})`,
  };
});

export function CourseMap({ selected, onSelect }: { selected: number; onSelect: (index: number) => void }) {
  const id = useId();
  // Face the pennant away from the next tee in the tighter clusters.
  const faceLeft = [2, 12, 15].includes(selected + 1);
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="-790 -262 2000 1420"
      preserveAspectRatio="xMidYMid meet"
      role="group"
      aria-label="Baker Hill course map"
      strokeLinejoin="round"
      strokeLinecap="round"
      style={{ display: "block", background: "#0b4132", touchAction: "manipulation" }}
    >
      <defs>
        <radialGradient id={id + "grass"} gradientUnits="userSpaceOnUse" cx="200" cy="448" r="1330">
          <stop stopColor="#2d7547" />
          <stop offset="1" stopColor="#0b4132" />
        </radialGradient>
        <g id={id + "grove"}>
          <path d="M8 9l-28 59h57ZM56 35L40 70h35Z" fill="#052a24" />
          <path d="M0 0l-25 60h50ZM51 26L35 62h32Z" fill="#43834d" />
          <path d="M0 0l-25 60H0ZM51 26L35 62h16Z" fill="#7da853" />
          <circle cx="-32" cy="23" r="17" fill="#538b40" />
          <circle cx="-52" cy="10" r="10" fill="#7ba952" />
        </g>
        <pattern id={id + "woods"} width="427" height="358" patternUnits="userSpaceOnUse">
          <g opacity=".46">
            <use href={`#${id}grove`} transform="translate(100 45)" />
            <use href={`#${id}grove`} transform="translate(329 24) scale(.66)" />
            <use href={`#${id}grove`} transform="translate(225 122) scale(.84)" />
            <use href={`#${id}grove`} transform="translate(56 194) scale(.73)" />
            <use href={`#${id}grove`} transform="translate(330 217) scale(1.16)" />
            <use href={`#${id}grove`} transform="translate(197 277) scale(-.85 .85)" />
          </g>
          <path d="M243 24l-9 25h18ZM59 305l-11 29h22ZM378 129l-17 49h34Z" fill="#9fba64" opacity=".25" />
        </pattern>
        <pattern
          id={id + "mow"}
          width="1"
          height="39"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(20)"
        >
          <rect width="1" height="39" fill="#91cd51" />
          <rect width="1" height="19" fill="#b3d85a" />
        </pattern>
      </defs>
      <g aria-hidden="true">
        <rect x="-1600" y="-980" width="3600" height="2856" fill={`url(#${id}grass)`} />
        <rect x="-1600" y="-980" width="3600" height="2856" fill={`url(#${id}woods)`} />
        <g fill="none" stroke="#b1d781" strokeWidth="4" opacity=".16">
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              transform={`translate(${i * 42} ${-i * 43})`}
              d="M14 -820Q25 -670 135 -284C280 190 520 -40 660 200S950 203 1250 440L1930 630M-1840 900L-1180 688Q-944 535 -560 894T30 1505"
            />
          ))}
        </g>
        {/* A little red barn marks the clubhouse end of the routing. */}
        <g transform="translate(-679 -189)">
          <ellipse cy="45" rx="95" ry="19" fill="#062d25" />
          <path d="M-67 39V-6L-30 -45H65V39Z" fill="#b73d2f" stroke="#f9e3ab" strokeWidth="6" />
          <path d="M-71 -7L-31 -48H31L71 -7Z" fill="#953b2d" stroke="#fff2cb" strokeWidth="7" />
          <path d="M-31 -44L-1 -8V40H-65V-7Z" fill="#d95738" stroke="#fff2cb" strokeWidth="5" />
          <path d="M-47 40V9H-20V40Z" fill="#512e27" stroke="#ffe7bd" strokeWidth="5" />
          <path d="M14 11h11v13H14ZM40 11h12v13H40Z" fill="#fff1bc" />
        </g>
        <g transform="translate(965 -5)" fill="#eee5ad" stroke="#eee5ad" strokeWidth="4">
          <circle r="88" fill="#0a4033" />
          <circle r="68" fill="none" opacity=".55" />
          <path d="M-104 0L-20 -16L0 -108L20 -16L104 0L20 16L0 108L-20 16Z" fill="#2f6641" />
          <path d="M0 0V-108L-20 -16L-104 0ZM0 0V108L20 16L104 0Z" stroke="none" />
          <circle r="10" />
          <text
            y="-128"
            fontFamily="Georgia, serif"
            fontWeight="bold"
            fontSize="66"
            textAnchor="middle"
            stroke="none"
          >
            N
          </text>
        </g>
      </g>

      {holes.map((hole, i) => (
        <g
          key={i}
          transform={hole.transform}
          aria-hidden="true"
          style={{ cursor: "pointer" }}
          onClick={() => onSelect(i)}
        >
          <path
            d={hole.route}
            fill="none"
            stroke={i === selected ? "#ffd54e" : "#0c382b"}
            strokeWidth={i === selected ? 85 : 70}
          />
          <path d={hole.route} fill="none" stroke={i === selected ? "#72a725" : "#488f43"} strokeWidth="59" />
          <path d={hole.fairway} fill={`url(#${id}mow)`} stroke="#97ce56" strokeWidth="6" />
          <path d={hole.green} fill="#d9f574" stroke="#d1ee70" strokeWidth="9" />
          <path d={hole.water} fill="#43bfe6" stroke="#88e8e5" strokeWidth="5" />
          <path d={hole.sand} fill="#ffebbc" stroke="#fbe1a5" strokeWidth="4" />
          <circle r="13" fill="#fffee1" />
        </g>
      ))}
      {holes.map((hole, i) => (
        <path
          key={i}
          d={hole.leader}
          fill="none"
          stroke={i === selected ? "#ffda49" : "#fffce4"}
          strokeWidth="8"
          pointerEvents="none"
        />
      ))}
      <g transform={holes[selected].pin} pointerEvents="none" aria-hidden="true">
        <ellipse rx="17" ry="9" fill="#093628" />
        <path d="M0 -3V-88" stroke="#fffef0" strokeWidth="9" />
        <path
          transform={faceLeft ? "scale(-1 1)" : undefined}
          d="M0 -94L74 -73L0 -49Z"
          fill="#fb4d35"
          stroke="#fffee4"
          strokeWidth="6"
        />
      </g>
      <style>{`
        .holeMarker:focus { outline: none }
        .holeMarker:is(:hover, :focus-visible) .holeRing { stroke: #ffcf38; stroke-width: 16 }
      `}</style>
      {labels.map(([x, y], i) => (
        <g
          key={i}
          transform={`translate(${x} ${y})`}
          className="holeMarker"
          role="button"
          aria-pressed={selected === i}
          aria-label={`Map, hole ${i + 1}`}
          tabIndex={0}
          style={{ cursor: "pointer" }}
          onClick={() => onSelect(i)}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              event.stopPropagation();
              onSelect(i);
            }
          }}
        >
          <circle r="77" fill="transparent" />
          <circle r="59" cy="8" fill="#082b24" />
          <circle
            className="holeRing"
            r={selected === i ? 63 : 56}
            fill={i === selected ? "#ffdb45" : "#fffdf0"}
            stroke="#123e30"
            strokeWidth="8"
          />
          <text
            y="24"
            fontFamily="Lilita, system-ui, sans-serif"
            fontSize="69"
            textAnchor="middle"
            fill="#12392e"
          >
            {i + 1}
          </text>
        </g>
      ))}
    </svg>
  );
}
