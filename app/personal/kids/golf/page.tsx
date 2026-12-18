"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useRef, useState, type ReactNode } from "react";
import { Icon, Rating, SoundButton, Star } from "../_arcade/ui";
import { useGoals } from "../_arcade/action";
import { home, games } from "../_arcade/catalog";
import { useInstruction, useSound } from "../_arcade/sound";
import { GolfAudio } from "./audio";
import { holes, course, photo, tour, surface } from "./course";
import { controller } from "./controller";
import { CourseMap } from "./Map";
import { elevation } from "./routing";
import { fresh, nextOpen, readCard, record, saveCard, type Lie, type Card } from "./save";
import type { Shot } from "./physics";
import "./green.css";

type Panel = "guide" | "map" | "score" | "reset" | "won" | "help" | "end" | null;
const total = (scores: number[]) => scores.reduce((n, s) => n + s, 0);
const title = (score: number, par: number) =>
  score === 1
    ? "Hole in one!"
    : score <= par - 3
      ? "Albatross!"
      : score === par - 2
        ? "Eagle!"
        : score === par - 1
          ? "Birdie!"
          : score === par
            ? "Par!"
            : "In the hole!";
function Dog({ size = 52 }: { size?: number }) {
  return <Image unoptimized alt="Nellie" src="/arcade/nellie.webp" width={size} height={size} />;
}
function MapIcon() {
  return (
    <svg
      width="25"
      height="25"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3zM9 2v17M15 5v17" />
    </svg>
  );
}
function Flag() {
  return (
    <svg width="28" height="29" viewBox="0 0 28 29" aria-hidden>
      <ellipse fill="#81d642" cx="13" cy="24" rx="13" ry="4" />
      <ellipse fill="#153d2d" cx="11" cy="24" rx="5" ry="1.5" />
      <path stroke="#fff" strokeWidth="2.4" d="M11 1v23" />
      <path fill="#ff5442" d="M12 1L27 7L12 14Z" />
    </svg>
  );
}
function Sheet({
  children,
  close,
  name,
  large = false,
}: {
  children: ReactNode;
  close?: () => void;
  name: string;
  large?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog
      className={"bhSheet" + (large ? " bhWide" : "")}
      aria-label={name}
      ref={ref}
      onCancel={(e) => {
        e.preventDefault();
        close?.();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) close?.();
      }}
    >
      <div className="bhPaper">
        {close && (
          <button className="bhRound bhX" aria-label="Close" onClick={close}>
            <Icon name="close" size={20} />
          </button>
        )}
        {children}
      </div>
    </dialog>
  );
}
function Photo({ i }: { i: number }) {
  const h = holes[i],
    rise = elevation[i].at(-1)!;
  return (
    <div className="bhPhoto">
      <Image
        unoptimized
        priority
        src={photo(i)}
        width={1024}
        height={575}
        alt={"Baker Hill Golf Club, hole " + (i + 1)}
      />
      <div>
        <span>
          Hole {i + 1} · Par {h.par}
        </span>
        <span>
          {h.yards} yd &nbsp; {rise < 0 ? "↘" : "↗"} {Math.abs(rise)} ft
        </span>
      </div>
    </div>
  );
}
function Credits() {
  return (
    <div className="bhCredits">
      Photos ©{" "}
      <a href={tour} target="_blank" rel="noreferrer">
        Baker Hill Golf Club
      </a>{" "}
      ·{" "}
      <a target="_blank" rel="noreferrer" href="https://www.openstreetmap.org/copyright">
        © OpenStreetMap contributors
      </a>{" "}
      · USGS
    </div>
  );
}
function ScoreTable({ card, select }: { card: Card; select: (i: number) => void }) {
  const sum = total(card.scores);
  const par = total(holes.map((h, i) => (card.scores[i] ? h.par : 0))),
    diff = sum - par;
  return (
    <>
      <h2>Scorecard</h2>
      <p>
        {card.scores.filter(Boolean).length} of 18 holes · {sum} strokes{" "}
        {sum > 0 && (
          <strong>
            ({diff > 0 ? "+" : ""}
            {diff || "Even"})
          </strong>
        )}
      </p>
      {[0, 9].map((offset) => {
        const nine = holes.slice(offset, offset + 9);
        return (
          <table key={offset} className="bhScores">
            <caption>{offset ? "Back nine" : "Front nine"}</caption>
            <thead>
              <tr>
                <th>Hole</th>
                {nine.map((h) => (
                  <th key={h.number}>
                    <button onClick={() => select(h.number - 1)} aria-label={"View hole " + h.number}>
                      {h.number}
                    </button>
                  </th>
                ))}
                <th>All</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>Par</th>
                {nine.map((h) => (
                  <td key={h.number}>{h.par}</td>
                ))}
                <td>36</td>
              </tr>
              <tr>
                <th>You</th>
                {nine.map((h) => {
                  const s = card.scores[h.number - 1];
                  return (
                    <td key={h.number} className={s && s < h.par ? "bhUnder" : ""}>
                      {s || "–"}
                    </td>
                  );
                })}
                <td>{total(card.scores.slice(offset, offset + 9)) || "–"}</td>
              </tr>
            </tbody>
          </table>
        );
      })}
    </>
  );
}
export default function MiniGolf() {
  const sound = useSound("golf");
  useInstruction(sound, games.golf.hint);
  const { hush } = sound;
  const [audio] = useState(() => new GolfAudio());
  const [card, setCard] = useState(fresh);
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(0);
  const [panel, setPanel] = useState<Panel>(null);
  const [lie, setLie] = useState<Lie | null>(null);
  const [practice, setPractice] = useState(false);
  const [notice, setNotice] = useState("");
  const [control, setControl] = useState({ power: 61, rolling: false, dragging: false });
  const [tip, setTip] = useState(false);
  const c = useMemo(() => course(index), [index]);
  const art = useRef<HTMLCanvasElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const engine = useRef<ReturnType<typeof controller> | null>(null);
  const h = holes[index],
    pick = holes[selected];
  const earned = card.best.filter(Boolean).length;
  const bits = useGoals("golf", earned > 0, earned >= 3, card.best.slice(0, 9).every(Boolean));
  const complete = card.scores.every(Boolean);
  const next = nextOpen(card.scores, card.active);
  const busy = control.rolling || control.dragging;
  useEffect(() => {
    const frame = requestAnimationFrame(() => setCard(readCard()));
    return () => {
      cancelAnimationFrame(frame);
      audio.dispose();
    };
  }, [audio]);
  useEffect(() => {
    audio.mute(sound.muted);
  }, [audio, sound.muted]);
  const store = (value: Card) => {
    setCard(value);
    saveCard(value);
  };
  function open(p: Panel) {
    hush();
    setPanel(p);
    if (p === "map") setSelected(lie ? index : card.active);
  }
  function start(i: number, data = card) {
    hush();
    audio.unlock();
    const isPractice = !!data.scores[i];
    setPractice(isPractice);
    setIndex(i);
    const from = data.lies[i] ?? { strokes: 0, point: [0, course(i).length] as [number, number] };
    setLie(from);
    setNotice("");
    setPanel(null);
    setTip(false);
    if (!isPractice) store({ ...data, active: i });
    if (!from.strokes) {
      if (i === 0 || earned === 0) sound.speak(games.golf.hint);
      else if ([5, 13, 16].includes(i)) sound.speak("Over the bridge!");
    }
  }
  function menu() {
    setLie(null);
    setNotice("");
    setTip(false);
    open(null);
  }
  const finish = useEffectEvent((shot: Shot) => {
    if (!lie) return;
    const sunk = shot.outcome === "cup";
    const end = { point: shot.end, strokes: lie.strokes + 1, power: control.power };
    const updated = record(card, index, end, sunk);
    store(updated);
    setLie(end);
    setTip(false);
    if (sunk) {
      setPanel("won");
      sound.chime(5, 7, 8, 10);
      sound.speak(
        end.strokes === 1
          ? "Hole in one!"
          : !practice && updated.scores.every(Boolean)
            ? "Great round, Bradley! High paw!"
            : "Nice putt, Bradley!",
      );
      return;
    }
    const sand = surface(c, ...shot.end) === "sand";
    const over = shot.frames.some((p) => Math.hypot(p.x, p.y) < 17);
    setNotice(
      shot.outcome === "water"
        ? "Splash! Try from the same spot."
        : sand
          ? "Sand slows the ball down."
          : over
            ? "A little softer this time."
            : "",
    );
    if (shot.outcome === "water") sound.speak("Splash! Try from the same spot.");
    else if (sand) sound.speak("Sand slows the ball down.");
    else if (over) sound.speak("A little softer this time.");
  });
  const sunk = panel === "won";
  useEffect(() => {
    if (!lie || sunk) return;
    const unit = controller(art.current!, canvas.current!, c, lie.point, {
      audio,
      previousPower: lie.power,
      rest: (shot) => finish(shot),
      update: (power, rolling, dragging) => setControl({ power, rolling, dragging }),
    });
    engine.current = unit;
    return () => {
      unit.dispose();
      engine.current = null;
    };
  }, [c, lie, audio, sunk]);
  useEffect(() => {
    const pause = () => {
      if (!document.hidden || !lie || panel) return;
      engine.current?.pause(true);
      hush();
      setPanel("guide");
    };
    const keys = (e: KeyboardEvent) => {
      if (e.key === "Escape" && lie && !panel) {
        e.preventDefault();
        hush();
        setPanel("guide");
      }
    };
    if (lie) {
      engine.current?.pause(!!panel);
      if (!panel) canvas.current?.focus({ preventScroll: true });
    }
    document.addEventListener("visibilitychange", pause);
    window.addEventListener("keydown", keys);
    return () => {
      document.removeEventListener("visibilitychange", pause);
      window.removeEventListener("keydown", keys);
    };
  }, [panel, lie, hush]);
  const back = () => open(null);
  const select = (i: number) => {
    open("map");
    setSelected(i);
  };
  const soundButton = (
    <SoundButton
      sound={sound}
      onMute={(muted) => {
        audio.mute(muted);
        if (!muted) audio.unlock();
      }}
    />
  );
  const flagIndex = selected + 1;
  const badge = practice ? "Practice" : h.name;
  const message =
    notice || (tip ? h.tip : lie?.strokes === 0 && index === 0 ? "Pull back anywhere. Let go to putt!" : "");
  return (
    <main className="bh" aria-label="Baker Hill Mini Golf">
      {!lie ? (
        <div className="bhTitle">
          <Image className="bhBackdrop" unoptimized priority src={photo(8)} alt="" fill />
          <div className="bhBar">
            <Link className="bhRound" href={home} aria-label="All games">
              <Icon name="back" />
            </Link>
            <div className="bhTools">
              <button className="bhRound" aria-label="How to play" onClick={() => open("help")}>
                ?
              </button>
              {soundButton}
            </div>
          </div>
          <h1 className="bhLogo" aria-label="Nellie’s Baker Hill Mini Golf">
            <span>Nellie’s</span>
            <b>Baker Hill</b>
            <em>Mini Golf</em>
          </h1>
          <div className="bhStart">
            <Image
              className="bhMascot"
              unoptimized
              src="/arcade/fetch.webp"
              width={208}
              height={190}
              alt="Nellie"
            />
            <button className="bhGold bhPlay" onClick={() => (complete ? open("end") : start(next))}>
              <Icon name="play" size={31} />
              {complete ? "Results" : earned || card.lies.some(Boolean) ? "Play hole " + (next + 1) : "Play"}
            </button>
            <div className="bhTools">
              <button className="bhTeal" onClick={() => open("map")}>
                <MapIcon />
                Course map
              </button>
              <button className="bhTeal" onClick={() => open("score")}>
                <Flag />
                Scorecard
              </button>
            </div>
            <div className="bhByline">18 holes &nbsp;·&nbsp; Newbury, NH</div>
          </div>
        </div>
      ) : (
        <>
          <canvas className="bhField" ref={art} aria-hidden />
          <canvas
            className="bhField bhTarget"
            ref={canvas}
            tabIndex={0}
            aria-label={
              "Hole " +
              (index + 1) +
              ". " +
              h.tip +
              " Pull back and release, or tap to aim and press Putt. Arrow keys adjust aim and power. Space to putt."
            }
          />
          <header className="bhBar bhHud">
            <button className="bhRound" onClick={() => open("guide")} aria-label="Pause game">
              <Icon name="pause" size={21} />
            </button>
            <button className="bhHole" aria-label="Open scorecard" onClick={() => open("score")}>
              <Flag />
              <span>
                <strong>
                  {index + 1} · {badge}
                </strong>
                <small>
                  Par {h.par} &nbsp;·&nbsp; {lie.strokes + Number(control.rolling && !sunk)}{" "}
                  {lie.strokes + Number(control.rolling && !sunk) === 1 ? "putt" : "putts"}
                </small>
              </span>
            </button>
            <div className="bhTools">
              <button className="bhThumb" onClick={() => open("guide")} aria-label="See hole photo and tip">
                <Image unoptimized src={photo(index)} alt="" fill />
              </button>
              {soundButton}
            </div>
          </header>
          <div className="bhBottom">
            <div className="bhMessage" role="status">
              {message && !busy && !panel && (
                <button
                  onClick={() => {
                    setNotice("");
                    setTip(false);
                    sound.speak(message);
                  }}
                >
                  {message}
                </button>
              )}
            </div>
            <div className="bhDock">
              <button
                className="bhDog"
                disabled={busy}
                aria-label="Nellie’s tip"
                onClick={() => {
                  setTip(!tip);
                  setNotice("");
                  if (!tip) sound.speak(h.tip);
                }}
              >
                <Dog />
              </button>
              <div className="bhPower">
                <label htmlFor="bhStrength">
                  Power <b>{control.power}%</b>
                </label>
                <input
                  id="bhStrength"
                  type="range"
                  aria-label="Power"
                  min="1"
                  max="100"
                  value={control.power}
                  disabled={busy}
                  onChange={(e) => engine.current?.strength(Number(e.target.value))}
                />
              </div>
              <button className="bhGold bhPutt" disabled={busy} onClick={() => engine.current?.shoot()}>
                Putt
              </button>
            </div>
          </div>
        </>
      )}
      {panel === "help" && (
        <Sheet name="How to play" close={back}>
          <h2>How to putt</h2>
          <div className="bhHow">
            <div className="bhRoll" />
            <span>↓</span>
          </div>
          <p>
            <b>Pull back anywhere, then let go.</b> The farther you pull, the farther the ball rolls.
          </p>
          <p>
            Or tap to aim, slide the power bar and press Putt. Follow the dots to bounce off the rails. Yellow
            means it’ll drop!
          </p>
          <p>Sand slows you down. Water puts you back where you started and counts as one putt.</p>
          <button className="bhGold" onClick={back}>
            Got it
          </button>
        </Sheet>
      )}
      {panel === "guide" && (
        <Sheet name="Hole guide" close={back}>
          <Photo i={index} />
          <h2>{h.name}</h2>
          <p>{h.tip}</p>
          <button className="bhGold" onClick={back}>
            <Icon name="play" />
            Keep playing
          </button>
          <div className="bhRows">
            <button onClick={() => open("map")}>
              <MapIcon />
              Map
            </button>
            <button onClick={() => open("score")}>
              <Flag />
              Scores
            </button>
            <button onClick={menu}>
              <Icon name="home" />
              Menu
            </button>
          </div>
          <Credits />
        </Sheet>
      )}
      {panel === "map" && (
        <Sheet name="Course map" large close={back}>
          <h2>Baker Hill</h2>
          <div className="bhMap">
            <CourseMap selected={selected} onSelect={setSelected} />
          </div>
          <div className="bhPicker">
            <button
              className="bhRound"
              aria-label="Previous hole"
              onClick={() => setSelected((selected + 17) % 18)}
            >
              <Icon name="back" />
            </button>
            <div>
              <strong>
                {flagIndex} · {pick.name}
              </strong>
              <small>
                Par {pick.par} · {pick.yards} yd {card.best[selected] ? "· Best " + card.best[selected] : ""}
              </small>
            </div>
            <button
              className="bhRound"
              aria-label="Next hole"
              onClick={() => setSelected((selected + 1) % 18)}
            >
              <Icon name="back" />
            </button>
          </div>
          <div className="bhMini">
            <Image unoptimized src={photo(selected)} alt={"Hole " + flagIndex} width={135} height={76} />
            <p>{pick.tip}</p>
          </div>
          <button className="bhGold" onClick={() => (lie && selected === index ? back() : start(selected))}>
            {lie && selected === index ? "Resume" : card.scores[selected] ? "Practice" : "Play"} hole{" "}
            {flagIndex}
          </button>
          <Credits />
        </Sheet>
      )}
      {(panel === "score" || panel === "end") && (
        <Sheet name="Scorecard" large close={back}>
          {panel === "end" && (
            <div className="bhChampion">
              <Star />
              Great round, Bradley!
              <Star />
            </div>
          )}
          <ScoreTable card={card} select={select} />
          <div className="bhRows">
            <button onClick={() => open("map")}>
              <MapIcon />
              Course map
            </button>
            {(card.scores.some(Boolean) || card.lies.some(Boolean)) && (
              <button onClick={() => open("reset")}>
                <Icon name="replay" size={20} />
                New round
              </button>
            )}
          </div>
          <button className="bhGold" onClick={() => (lie || complete ? back() : start(next))}>
            {lie ? "Keep playing" : complete ? "Menu" : "Play hole " + (next + 1)}
          </button>
        </Sheet>
      )}
      {panel === "reset" && (
        <Sheet name="New round" close={() => open("score")}>
          <h2>New round?</h2>
          <p>This clears your current scorecard. You keep your stars and best scores.</p>
          <button className="bhGold" onClick={() => start(0, { ...fresh(), best: card.best })}>
            Start over
          </button>
          <button className="bhText" onClick={() => open("score")}>
            Keep this round
          </button>
        </Sheet>
      )}
      {panel === "won" && lie && (
        <Sheet name="Hole complete">
          <Photo i={index} />
          <div className="bhPrize">
            <Dog size={72} />
            <div>
              <h2>{title(lie.strokes, h.par)}</h2>
              <p>
                {lie.strokes} {lie.strokes === 1 ? "putt" : "putts"} · Par {h.par}
                {practice ? " · Practice" : ""}
              </p>
            </div>
          </div>
          <Rating bits={bits} />
          <button
            className="bhGold"
            onClick={() => {
              if (complete) {
                menu();
                setPanel("end");
              } else start(next);
            }}
          >
            {complete ? "See results" : "Next hole · " + (next + 1)}
            <Icon name="play" size={20} />
          </button>
          <div className="bhRows">
            <button onClick={() => start(index)}>
              <Icon name="replay" size={20} />
              Practice
            </button>
            <button onClick={menu}>
              <Icon name="home" size={20} />
              Menu
            </button>
          </div>
          <Credits />
        </Sheet>
      )}
    </main>
  );
}
