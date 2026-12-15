"use client";
import { useState } from "react";
import { useGoals } from "../_arcade/action";
import { Choice, Icon } from "../_arcade/ui";
import { Playground, Progress, shuffled, useDelay, useRound } from "../_arcade/play";
import "./bakery.css";

function Munch({ happy }: { happy: boolean }) {
  return (
    <svg className="munch" viewBox="0 0 320 250" aria-hidden="true">
      <defs>
        <radialGradient id="fur" cx=".42" cy=".24" r=".78">
          <stop stopColor="#65fff4" />
          <stop offset=".5" stopColor="#0cd6d1" />
          <stop offset="1" stopColor="#027e9c" />
        </radialGradient>
        <linearGradient id="horn">
          <stop stopColor="#ff971b" />
          <stop offset=".54" stopColor="#ffe148" />
          <stop offset="1" stopColor="#ffab21" />
        </linearGradient>
      </defs>
      <g strokeLinejoin="round">
        {[false, true].map((side) => (
          <g key={String(side)} transform={side ? "translate(320 0) scale(-1 1)" : ""}>
            <path
              d="M61 89Q30 65 53 18Q62 42 101 44L90 82Z"
              fill="url(#horn)"
              stroke="#cd7106"
              strokeWidth="3"
            />
            <path d="M46 47Q52 50 66 38M49 62Q65 65 84 46" stroke="#ec9013" fill="none" strokeWidth="4" />
          </g>
        ))}
        <path
          d="M43 225Q11 176 39 128L21 134Q21 98 54 74L40 72Q69 33 123 31Q122 18 104 11Q138 6 153 25Q159 10 185 5L181 25Q197 15 216 22L204 33Q256 41 280 76L264 75Q294 96 300 135L284 126Q308 187 275 225Q178 260 43 225Z"
          fill="url(#fur)"
          stroke="#006485"
          strokeWidth="4"
        />
        {[95, 221].map((x) => (
          <g key={x} transform={"translate(" + x + " 98)"}>
            <ellipse cy="5" rx="45" ry="46" fill="#007683" opacity=".5" />
            <ellipse rx="43" ry="45" fill="#fffef6" />
            {happy ? (
              <path d="M-24 6Q0-25 24 6" fill="none" stroke="#16204b" strokeWidth="9" strokeLinecap="round" />
            ) : (
              <g className="eyes">
                <ellipse cy="7" rx="26" ry="30" fill="#4a2831" />
                <circle cy="3" r="22" fill="#190d28" />
                <circle cx="-8" cy="-7" r="10" fill="white" />
                <circle cx="11" cy="11" r="5" fill="white" />
              </g>
            )}
            <ellipse cx={x < 160 ? -28 : 28} cy="48" rx="17" ry="8" fill="#ff9b95" />
          </g>
        ))}
        <g className="mouth">
          <path
            d="M96 156Q160 176 224 156Q205 226 160 222Q114 221 96 156Z"
            stroke="#33152a"
            strokeWidth="9"
            fill="#43142d"
          />
          <path d="M122 198Q147 178 160 194Q176 180 198 198Q158 240 122 198Z" fill="#ff6587" />
          <path d="M106 156Q116 192 130 162M190 162Q201 192 213 156" fill="#fff" />
        </g>
        {[false, true].map((side) => (
          <g key={String(side)} transform={side ? "translate(320 0) scale(-1 1)" : ""}>
            <path
              d="M15 222Q6 193 32 196Q43 177 62 192Q84 189 88 215Q83 250 51 234Q31 245 15 222Z"
              fill="url(#fur)"
              stroke="#058195"
              strokeWidth="4"
            />
            <path
              d="M32 196Q46 202 44 217M62 192Q71 200 69 217"
              stroke="#079fa9"
              strokeWidth="4"
              fill="none"
            />
          </g>
        ))}
      </g>
    </svg>
  );
}
function Snack({ pizza = false }: { pizza?: boolean }) {
  if (pizza) return <span className="pizzaSlice" aria-hidden="true" />;
  return <span className="cookie" aria-hidden="true" />;
}
type Mode = "feed" | "pizza" | "plates";
type Order = { n: number; choices: number[] };
function orders(mode: Mode): Order[] {
  const numbers = mode !== "plates" ? [1, 2, 3, 4, 5] : shuffled([2, 3, 4, 5, 6]);
  return numbers.map((n) => ({ n, choices: shuffled([n - 1, n, n + 1]) }));
}

export default function Counting() {
  const round = useRound("counting");
  const { sound, playing } = round;
  const [mode, setMode] = useState<Mode>("feed");
  const pizza = mode === "pizza";
  const counting = mode !== "plates";
  const ask = (n: number) =>
    "Can I have " +
    n +
    (pizza ? (n === 1 ? " slice of pizza?" : " slices of pizza?") : n === 1 ? " cookie?" : " cookies?");
  const [menu, setMenu] = useState<Order[]>([]);
  const [index, setIndex] = useState(0);
  const [eaten, setEaten] = useState<number[]>([]);
  const [wrong, setWrong] = useState(0);
  const [happy, setHappy] = useState(false);
  const [flight, setFlight] = useState<{ x: number; y: number } | null>(null);
  const order = menu[index] ?? { n: 1, choices: [] };
  const finished = index + Number(happy);
  const bits = useGoals("counting", finished > 0, finished >= 3, finished === 5);
  function start() {
    const next = orders(mode);
    setMenu(next);
    setIndex(0);
    setEaten([]);
    setWrong(0);
    setHappy(false);
    setFlight(null);
    round.begin();
    sound.speak(ask(next[0].n));
  }
  function feed(btn: HTMLButtonElement, i: number) {
    if (!playing || happy || flight || eaten.includes(i)) return;
    if (mode === "plates" && i !== order.n) {
      setWrong(i);
      sound.speak(i + " cookies. Find " + order.n + "!");
      sound.chime(3);
      return;
    }
    const rect = btn.getBoundingClientRect();
    const field = btn.closest("section")!.getBoundingClientRect();
    setFlight({
      x: (100 * (rect.x + rect.width / 2 - field.x)) / field.width,
      y: (100 * (rect.y + rect.height / 2 - field.y)) / field.height,
    });
    setEaten([...eaten, i]);
    const count = counting ? eaten.length + 1 : i;
    sound.chime(count + 2);
    sound.speak(count === order.n ? count + "! Yum!" : String(count));
    if (count === order.n) setHappy(true);
  }
  useDelay(playing && flight ? 400 : null, () => {
    setFlight(null);
    if (happy) sound.chime(5, 7, 8);
  });
  useDelay(playing && happy ? 1600 : null, () => {
    if (index === 4) {
      round.finish("Thank you, Bradley!");
      return;
    }
    setEaten([]);
    setWrong(0);
    setHappy(false);
    setFlight(null);
    setIndex(index + 1);
    sound.speak(ask(menu[index + 1].n));
  });
  return (
    <Playground
      round={round}
      score={<Progress n={finished} total={5} />}
      bits={bits}
      start={start}
      result="Happy tummy!"
      detail={pizza ? "Five orders at Bradley’s Pizza!" : "Five snacks for Munch!"}
      hint={
        pizza
          ? "Bradley’s Pizza! Give Munch one slice at a time."
          : mode === "feed"
            ? "Tap the cookies one at a time to feed Munch!"
            : "Find the plate with the right number of cookies."
      }
      options={
        <Choice<Mode>
          label="Counting game"
          value={mode}
          options={[
            ["feed", "Feed Munch"],
            ["pizza", "Pizza time"],
            ["plates", "Pick a plate"],
          ]}
          onChange={setMode}
        />
      }
    >
      <button className="ask order" aria-label={ask(order.n)} onClick={() => sound.speak(ask(order.n))}>
        <Icon name="sound" />
        <b>{order.n}</b>
        {counting ? (
          Array.from({ length: order.n }, (_, i) => (
            <span className={i >= eaten.length ? "slot" : "slot filled"} key={i}>
              <Snack pizza={pizza} />
            </span>
          ))
        ) : (
          <Snack pizza={pizza} />
        )}
      </button>
      <div className={"baker" + (happy ? " happy" : "") + (flight ? " bite" : "")}>
        <Munch happy={happy && !flight} />
      </div>
      <div key={index} className={"snacks " + mode}>
        {counting
          ? Array.from({ length: 5 }, (_, i) => (
              <button
                className="treat"
                aria-label={(pizza ? "Feed slice " : "Feed cookie ") + (i + 1)}
                key={i}
                disabled={eaten.includes(i)}
                onClick={(e) => feed(e.currentTarget, i)}
              >
                <Snack pizza={pizza} />
              </button>
            ))
          : order.choices.map((n) => (
              <button
                aria-label={n + " cookies"}
                key={n}
                className={"plate " + (wrong === n ? "dim" : "") + (wrong && n === order.n ? "glow" : "")}
                onClick={(e) => feed(e.currentTarget, n)}
              >
                {eaten.includes(n) ? <b>{n}</b> : Array.from({ length: n }, (_, i) => <Snack key={i} />)}
              </button>
            ))}
      </div>
      {flight && (
        <span className="flying" style={{ left: flight.x + "%", top: flight.y + "%" }}>
          <Snack pizza={pizza} />
        </span>
      )}
      {happy && !flight && <div className="yum">Yum!</div>}
    </Playground>
  );
}
