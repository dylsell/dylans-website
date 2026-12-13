"use client";
import Image from "next/image";
import { useId, useState } from "react";
import { Choice, Icon, Star } from "../_arcade/ui";
import { useGoals } from "../_arcade/action";
import { Playground, Pop, shuffled, useDelay, useRound } from "../_arcade/play";
import { forms, inks, makeBalloons, type Shape, type Color, type Balloon, type Mode } from "./balloons";
import "./sky.css";

function Friend({ item, small = false }: { item: Balloon; small?: boolean }) {
  const key = useId();
  const color = inks[item.color];
  const shape = forms[item.shape];
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <radialGradient id={key} cx=".4" cy=".29" r=".7">
          <stop stopColor="#fff" stopOpacity=".55" />
          <stop offset=".62" stopColor={color} stopOpacity=".05" />
          <stop offset=".9" stopColor="#572364" stopOpacity=".28" />
          <stop offset="1" stopColor="white" stopOpacity=".38" />
        </radialGradient>
      </defs>
      <path d={shape} stroke="white" strokeWidth={small ? 0 : 2.4} fill={color} />
      <path d={shape} fill={"url(#" + key + ")"} />
      {!small && (
        <g
          transform={
            "translate(50 " + (item.shape === "triangle" ? 65 : item.shape === "star" ? 56 : 50) + ")"
          }
        >
          <path d="M-7 6Q0 8 7 6Q6 17 0 17Q-6 17-7 6" fill="#59132d" />
          <path d="M-4 14Q0 11 4 14Q0 19-4 14" fill="#ff779a" />
          {[-13, 13].map((x) => (
            <g key={x} transform={"translate(" + x + " 0)"}>
              <ellipse cy="7" rx="6" ry="3" fill="#ed3076" opacity=".62" />
              <ellipse rx="3.7" ry="5.5" fill="#251039" />
              <circle cx="-1" cy="-2" r="1.5" fill="white" />
            </g>
          ))}
          <ellipse
            cx="-22"
            cy="-19"
            rx="7"
            ry="3"
            fill="white"
            opacity=".84"
            transform="rotate(-32 -22 -19) translate(3 0)"
          />
        </g>
      )}
    </svg>
  );
}
function challenge(mode: Mode) {
  const options = makeBalloons(
    mode,
    shuffled(Object.keys(forms) as Shape[]),
    shuffled(Object.keys(inks) as Color[]),
  );
  const target = options[0];
  const name =
    mode === "shapes" ? target.shape : mode === "colors" ? target.color : target.color + " " + target.shape;
  return { options: shuffled(options), target, name };
}

export default function ShapePop() {
  const round = useRound("shapes");
  const { sound, playing } = round;
  const [mode, setMode] = useState<Mode>("shapes");
  const [question, setQuestion] = useState<ReturnType<typeof challenge>>();
  const [prizes, setPrizes] = useState<Balloon[]>([]);
  const score = prizes.length;
  const [wrong, setWrong] = useState<Balloon>();
  const [solved, setSolved] = useState(false);
  const [hint, setHint] = useState(false);
  const bits = useGoals("shapes", score > 0, score >= 4, score === 8);
  function next() {
    const q = challenge(mode);
    setQuestion(q);
    setWrong(undefined);
    setSolved(false);
    setHint(false);
    sound.speak("Pop the " + q.name + "!");
  }
  function start() {
    round.begin();
    setPrizes([]);
    next();
  }
  function pop(item: Balloon) {
    if (!playing || !question || solved) return;
    if (item !== question.target) {
      sound.chime(2);
      sound.speak("That's a " + item.color + " " + item.shape + ". Look for " + question.name + ".");
      setWrong(item);
      setHint(true);
      return;
    }
    setSolved(true);
    setPrizes([...prizes, item]);
    sound.chime(4 + (score % 4), 8, 10);
    sound.speak(question.name + "!");
  }
  useDelay(playing && solved ? 1250 : null, () =>
    score === 8 ? round.finish("Eight balloons! Roar! It’s Monster Bradley!") : next(),
  );
  useDelay(playing && !solved && !hint ? 6500 : null, () => setHint(true));
  return (
    <Playground
      round={round}
      score={
        <span className="costumeTrail" aria-label={score + " of 8 balloons"}>
          {Array.from({ length: 8 }, (_, i) =>
            prizes[i] ? <Friend key={i} item={prizes[i]} small /> : <Star key={i} lit={false} />,
          )}
          <Image unoptimized src="/arcade/monster.webp" width={56} height={56} alt="Monster Bradley" />
        </span>
      }
      start={start}
      result="Pop star!"
      detail={
        <div className="monsterPrize">
          <Image
            unoptimized
            src="/arcade/monster.webp"
            width={185}
            height={185}
            alt="Bradley in a green monster hood"
          />
          <span>Monster Bradley!</span>
        </div>
      }
      bits={bits}
      options={
        <Choice<Mode>
          label="Find by"
          options={[
            ["shapes", "Shapes"],
            ["colors", "Colors"],
            ["both", "Both"],
          ]}
          value={mode}
          onChange={setMode}
        />
      }
    >
      {question && (
        <>
          <button
            className="ask"
            aria-label={"Pop the " + question.name}
            onClick={() => sound.speak("Pop the " + question.name + "!")}
          >
            <Icon name="sound" />
            <Friend item={question.target} small />
            {question.name}
          </button>
          <div className={"balloons " + mode} key={score - Number(solved)}>
            {question.options.map((item, i) => (
              <div key={i} className="balloonWrap">
                <button
                  onClick={() => pop(item)}
                  aria-label={item.color + " " + item.shape}
                  className={
                    item === wrong
                      ? "dim"
                      : item === question.target
                        ? solved
                          ? "popped"
                          : hint
                            ? "glow"
                            : ""
                        : ""
                  }
                >
                  <Friend item={item} />
                  <svg className="string" viewBox="0 0 40 110" aria-hidden="true">
                    <path d="M20 0Q-1 30 20 54T20 110" stroke="#fff" strokeWidth="2.5" fill="none" />
                    <path d="M20 1 10 15H30Z" fill={inks[item.color]} />
                  </svg>
                </button>
                {item === question.target && solved && <Pop>✓</Pop>}
              </div>
            ))}
          </div>
        </>
      )}
    </Playground>
  );
}
