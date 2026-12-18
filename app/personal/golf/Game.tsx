"use client";
import {
  useMemo,
  useRef,
  useState,
  useEffect,
  useEffectEvent,
  type RefObject,
  type PointerEvent,
} from "react";
import { WebGLRenderer } from "three";
import { clamp, distance, makeHole, tees, type Point } from "./terrain";
import { available, clubRange, clubs, recommend, shoot, type Setup, type Shot } from "./shots";
import {
  type Round,
  type Meter,
  save,
  place,
  score,
  relative,
  result,
  advance,
  windAt,
  meterAt,
  strikeError,
  targetPlan,
} from "./round";
import { players } from "./players";
import { createView, sampleAt } from "./view";
import { CourseMap } from "./Map";
import { Card } from "./Card";
import { Help } from "./Help";
import { watchGamepad, type GamepadAction } from "./gamepad";
import { HoleBook } from "./HoleBook";
import { Icon } from "./Icon";
import type { golfAudio } from "./audio";
import css from "./golf.module.css";

type Flight = { shot: Shot; setup: Setup; start: Point; time: number; error: number; replay: boolean };
type Menu = "book" | "menu" | "card" | "guide" | "bag" | "shape" | null;
const fmt = (yards: number) => (yards < 25 ? (yards * 3).toFixed(1) + " ft" : Math.round(yards) + " yd");
const padded = (n: number) => String(n).padStart(2, "0");

export default function Game({
  initial,
  leave,
  sound,
}: {
  initial: Round;
  leave: () => void;
  sound: RefObject<ReturnType<typeof golfAudio> | null>;
}) {
  const [round, setRound] = useState(initial);
  const { index, teeBox, first, last, scores, player } = round;
  const golfer = players[player];
  const hole = useMemo(() => makeHole(index, teeBox), [index, teeBox]);
  const wind = useMemo(() => windAt(round.seed, index), [round.seed, index]);
  const practice = first === last,
    done = !!scores[index],
    over = done && index === last;
  const [adjust, setAdjust] = useState<Setup | null>(null);
  const [menu, open] = useState<Menu>(null);
  const [scout, setScout] = useState(false),
    [mute, setMute] = useState(false),
    [grid, setGrid] = useState(true);
  const [flight, setFlight] = useState<Flight | null>(null),
    [previous, setPrevious] = useState<Flight | null>(null);
  const [meter, setMeter] = useState<Meter | null>(null);
  const [down, setDown] = useState(false),
    [report, setReport] = useState(false),
    [tracker, setTracker] = useState<Point>();
  const [controller, setController] = useState(false);
  const [fallback, setFallback] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null),
    renderer = useRef<WebGLRenderer | null>(null),
    view = useRef<ReturnType<typeof createView> | null>(null);
  const lastRender = useRef(0);
  const marker = useRef<HTMLDivElement>(null),
    cursor = useRef<HTMLDivElement>(null),
    trackerText = useRef<HTMLSpanElement>(null);
  const timing = useRef({ skip: false, hit: false, land: false, cup: false, paint: 0, finished: false });
  const start = flight?.start ?? round.start;
  // In three-click play the golfer chooses how much to allow for wind.
  const suggested = useMemo(
    () => recommend(hole, start, round.timed ? { x: 0, y: 0 } : wind),
    [hole, start, round.timed, wind],
  );
  const setup = flight?.setup ?? adjust ?? suggested;
  const preview = useMemo(
    () => flight?.shot ?? shoot(hole, start, wind, setup, 0),
    [flight, hole, start, wind, setup],
  );
  const toCup = distance(start, hole.pin),
    lie = hole.lie(start.x, start.y);
  const putt = setup.club === 13,
    clubsHere = available(lie);
  const readOnly = !!meter || !!flight || done || !!menu;
  const rise = hole.height(hole.pin.x, hole.pin.y) - hole.height(start.x, start.y);
  const power = Math.round(setup.power * 100);
  const aimStep = putt ? 0.003 : 0.006;
  const tapIn = putt && toCup <= 1 && preview.holed;
  function store(r: Round) {
    setRound(r);
    if (!practice) save(r);
  }
  function reset() {
    setAdjust(null);
    setPrevious(null);
    setScout(false);
    open(null);
  }
  function next() {
    if (over) {
      leave();
      return;
    }
    reset();
    store(advance(round));
  }
  function begin(f: Flight) {
    timing.current = { skip: false, hit: false, land: false, cup: false, paint: 0, finished: false };
    setScout(false);
    setTracker(f.start);
    setMeter(null);
    setReport(false);
    open(null);
    setFlight(f);
  }
  function launch(strength: number, error: number) {
    const params = { ...setup, power: strength };
    begin({
      start,
      setup: params,
      shot: shoot(hole, start, wind, params, error),
      error,
      time: performance.now(),
      replay: false,
    });
  }
  function replay() {
    if (previous) begin({ ...previous, time: performance.now(), replay: true });
  }
  function press() {
    if (menu) return;
    if (flight) {
      timing.current.skip = true;
      return;
    }
    if (done) {
      next();
      return;
    }
    sound.current?.unlock();
    const now = performance.now();
    if (!meter) {
      if (!round.timed || tapIn) {
        launch(setup.power, 0);
        return;
      }
      setScout(false);
      setMeter({ began: now, power: 1 });
      setDown(false);
      return;
    }
    const { up, value } = meterAt(meter, now);
    if (!up && meter.locked === undefined && value > 0.83) {
      // A tap just after the automatic turn is still a full-power lock.
      setDown(true);
      return;
    }
    if (up) {
      const power = Math.abs(value - setup.power) < 0.028 ? setup.power : Math.max(0.03, value);
      setMeter({ ...meter, locked: now, power });
      setDown(true);
    } else launch(meter.power, strikeError(value));
  }
  function finish(f: Flight) {
    if (!f.replay) {
      setPrevious(f);
      store(place(round, f.shot));
      setAdjust(null);
    }
    setFlight(null);
    setTracker(undefined);
    setReport(false);
  }
  function tweak(patch: Partial<Setup>) {
    setAdjust({ ...setup, ...patch });
  }
  function chooseClub(i: number) {
    if (!clubsHere.includes(i)) return;
    tweak({
      club: i,
      power: i === suggested.club ? suggested.power : i === 13 ? 0.65 : 1,
      shape: i === 13 ? 0 : setup.shape,
    });
  }
  function target(p: Point) {
    if (!readOnly) setAdjust(targetPlan(hole, start, p, wind, setup));
  }
  function toggleScout() {
    if (!readOnly) setScout(!scout);
  }
  function changeAim(direction: number) {
    tweak({ aim: setup.aim + direction * aimStep });
  }
  const pointer = useRef<{ x: number; y: number; aim: number; id: number } | null>(null);
  function drag(e: PointerEvent<HTMLCanvasElement>) {
    const p = pointer.current;
    if (!p || p.id !== e.pointerId || readOnly) return;
    const dx = e.clientX - p.x;
    if (Math.abs(dx) > 2) tweak({ aim: p.aim + dx * (putt ? 0.00098 : 0.0024) });
  }
  function up(e: PointerEvent<HTMLCanvasElement>) {
    const p = pointer.current;
    pointer.current = null;
    if (!p || p.id !== e.pointerId) return;
    if (flight || meter) {
      press();
      return;
    }
    if (scout && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 5) {
      const pt = view.current?.target(e.nativeEvent.offsetX, e.nativeEvent.offsetY);
      if (pt) target(pt);
    }
  }
  const controls = useEffectEvent((action: GamepadAction) => {
    if (action === "cancel" || action === "menu") {
      if (meter) setMeter(null);
      else if (!flight) open(menu ? null : "menu");
      return;
    }
    if (menu || (done && !flight)) {
      const buttons = Array.from(
        document.querySelectorAll<HTMLButtonElement>("main [role=dialog] button:not(:disabled)"),
      );
      if (!buttons.length) return;
      const n = buttons.findIndex((b) => b === document.activeElement);
      if (action === "swing") {
        buttons[Math.max(n, 0)].click();
        return;
      }
      const step = action === "left" || action === "up" ? -1 : 1;
      buttons[n === -1 ? 0 : (n + step + buttons.length) % buttons.length].focus();
      return;
    }
    if (action === "swing") {
      press();
      return;
    }
    if (readOnly) return;
    switch (action) {
      case "scout":
        toggleScout();
        break;
      case "left":
        changeAim(-1);
        break;
      case "right":
        changeAim(1);
        break;
      case "up":
        tweak({ power: Math.min(1, setup.power + 0.01) });
        break;
      case "down":
        tweak({ power: Math.max(0.03, setup.power - 0.01) });
        break;
      case "prev":
        chooseClub(setup.club - 1);
        break;
      case "next":
        chooseClub(setup.club + 1);
        break;
      case "reset":
        setAdjust(null);
    }
  });
  const keys = useEffectEvent((e: KeyboardEvent) => {
    if (e.metaKey || e.altKey || e.ctrlKey || e.target instanceof HTMLSelectElement) return;
    if (e.key === "Escape") {
      if (meter) setMeter(null);
      else if (!flight) open(menu ? null : "menu");
      return;
    }
    if (menu) return;
    if (e.code === "Space") {
      e.preventDefault();
      if (!e.repeat) press();
      return;
    }
    if (readOnly || e.target instanceof HTMLInputElement || e.target instanceof SVGElement) return;
    switch (e.key.toLowerCase()) {
      case "arrowleft":
        changeAim(-1);
        break;
      case "arrowright":
        changeAim(1);
        break;
      case "arrowup":
        tweak({ power: Math.min(1, setup.power + 0.01) });
        break;
      case "arrowdown":
        tweak({ power: Math.max(0.03, setup.power - 0.01) });
        break;
      case "a":
        chooseClub(setup.club - 1);
        break;
      case "d":
        chooseClub(setup.club + 1);
        break;
      case "v":
        toggleScout();
        break;
      default:
        return;
    }
    e.preventDefault();
  });
  const tick = useEffectEvent((now: number, quiet: boolean) => {
    if (meter) {
      const { up, value } = meterAt(meter, now);
      if (!up && !down) setDown(true);
      if (cursor.current) cursor.current.style.left = 16 + 83 * clamp(value, -0.18, 1) + "%";
      if (value < -0.185) {
        launch(meter.power, -1);
        return;
      }
    }
    let phase = 0,
      elapsed = 0;
    const state = timing.current;
    if (flight) {
      const { shot, time } = flight;
      const duration = shot.samples.at(-1)!.t;
      const motion = putt ? 0.93 : 1.23;
      const real = (now - time) / 1000;
      const speed = clamp(duration / 5.25, 1.1, 3.8);
      const since = (real - 0.55 * motion) * speed;
      phase = clamp(real / motion, 0, 1);
      elapsed = clamp(since, 0, duration);
      if (state.skip) elapsed = duration;
      if ((since >= 0 || state.skip) && !state.hit) {
        state.hit = true;
        sound.current?.hit(setup.club, lie, setup.power);
      }
      const ball = sampleAt(shot, elapsed);
      if (!state.land && !putt && state.hit && distance(start, ball) >= shot.carry - 0.1) {
        state.land = true;
        sound.current?.land(hole.lie(shot.landing.x, shot.landing.y));
      }
      if (now - state.paint > 80 || state.skip) {
        state.paint = now;
        setTracker(ball);
        if (trackerText.current) trackerText.current.textContent = fmt(distance(start, ball));
      }
      if (elapsed >= duration && (state.hit || state.skip)) {
        if (shot.holed && !state.cup) {
          state.cup = true;
          sound.current?.cup();
        }
        if (!report) setReport(true);
        if (
          (state.skip || (since - duration) / speed > (shot.penalty ? 2.4 : shot.holed ? 0.85 : 1.55)) &&
          !state.finished
        ) {
          state.finished = true;
          finish(flight);
          return;
        }
      }
    }
    // Keep the meter at display refresh even when the 3D backdrop is
    // expensive to render. Paused play needs only occasional redraws.
    const interval = menu || (!flight && done) ? 450 : meter ? 120 : flight || scout ? 0 : quiet ? 80 : 25;
    if (now - lastRender.current < interval) return;
    lastRender.current = now;
    const screen = view.current?.draw({
      start,
      setup,
      preview,
      scout,
      wind,
      clock: now / 1000,
      phase,
      flight: flight?.shot,
      elapsed,
      grid,
      quiet,
    });
    const flag = marker.current;
    if (screen && flag) {
      const p = scout && !putt ? screen.spot : screen.pin;
      const low = window.innerWidth < 610;
      const minX = low ? (putt && !scout ? window.innerWidth * 0.72 : 120) : 174;
      const maxX = window.innerWidth - (putt ? 74 : low ? 145 : window.innerWidth * 0.04 + 215);
      const x = clamp(p.x, minX, Math.max(minX, maxX));
      // On a dogleg the flag can project onto the golfer's head.
      const nearPlayer = !scout && x < window.innerWidth * (low ? 0.6 : 0.42);
      const y = nearPlayer ? Math.min(p.y, window.innerHeight * 0.2) : p.y;
      flag.style.left = x + "px";
      flag.style.top =
        clamp(p.visible ? y : 145, low ? 150 : 142, window.innerHeight - (low ? 198 : 150)) + "px";
    }
  });
  useEffect(() => {
    const c = canvas.current!;
    try {
      renderer.current = new WebGLRenderer({
        canvas: c,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      requestAnimationFrame(() => setFallback(true));
    }
    const key = (e: KeyboardEvent) => keys(e);
    const hidden = () => {
      if (document.hidden) setMeter(null);
    };
    document.addEventListener("visibilitychange", hidden);
    window.addEventListener("keydown", key);
    const unplug = watchGamepad((input) => controls(input), setController);
    return () => {
      document.removeEventListener("visibilitychange", hidden);
      unplug();
      renderer.current?.dispose();
      renderer.current = null;
      window.removeEventListener("keydown", key);
    };
  }, []);
  useEffect(() => {
    if (canvas.current && renderer.current)
      view.current = createView(canvas.current, renderer.current, hole, player);
    let id = 0;
    const quiet = window.matchMedia("(prefers-reduced-motion: reduce)");
    function loop(now: number) {
      tick(now, quiet.matches);
      id = requestAnimationFrame(loop);
    }
    id = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(id);
      view.current?.dispose();
      view.current = null;
    };
  }, [hole, player]);
  const windAngle = Math.atan2(wind.x, wind.y) - setup.aim;
  const hitName = (err: number) =>
    err === 0
      ? "Pure strike"
      : Math.abs(err) < 0.32
        ? "Solid"
        : err < 0
          ? "Late · pulled"
          : "Early · pushed";
  const landing = hole.lie(preview.end.x, preview.end.y);
  const shotCaption = preview.holed
    ? "Holed"
    : preview.penalty
      ? landing === "water"
        ? "Water"
        : "Out of bounds"
      : landing;
  const record = round.scores.reduce((s, n) => s + n, 0);
  const mode = practice
    ? "Practice"
    : last - first === 17
      ? "Full round"
      : first === 0
        ? "Front nine"
        : "Back nine";
  return (
    <div className={css.play} data-controller={controller}>
      <canvas
        aria-label="Golf course. Drag to aim. In Scout view, tap to target."
        className={css.canvas}
        ref={canvas}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY, aim: setup.aim };
        }}
        onPointerMove={drag}
        onPointerUp={up}
        onPointerCancel={() => (pointer.current = null)}
      />
      <header className={css.hud}>
        <button
          disabled={!!meter || !!flight}
          aria-label="Scorecard"
          className={css.score}
          onClick={() => open("card")}
        >
          <strong>{padded(index + 1)}</strong>
          <div>
            <small>{golfer.name}</small>
            <b>
              Par {hole.par} <em>·</em> {hole.yards} yd
            </b>
          </div>
          <span>{relative(score(round))}</span>
        </button>
        <div className={css.corner}>
          <div className={css.wind}>
            <span style={{ transform: "rotate(" + windAngle + "rad)" }}>
              <Icon name="wind" size={23} />
            </span>
            <div>
              <b>{Math.round(Math.hypot(wind.x, wind.y))}</b> mph
            </div>
          </div>
          <button
            className={css.audio}
            aria-label={mute ? "Turn sound on" : "Mute"}
            onClick={() => {
              setMute(!mute);
              sound.current?.mute(!mute);
            }}
          >
            <Icon name={mute ? "mute" : "sound"} />
          </button>
          <button disabled={!!meter || !!flight} aria-label="Menu" onClick={() => open("menu")}>
            <Icon name="menu" size={23} />
          </button>
        </div>
      </header>
      <button
        className={css.lie}
        disabled={!!flight || !!meter}
        onClick={() => open("book")}
        aria-label="Hole guide"
      >
        <span>
          {practice ? "Practice · " : ""}Shot{" "}
          {flight?.replay ? round.shots - (preview.penalty ? 1 : 0) : round.shots + (done ? 0 : 1)}
        </span>
        <i />
        {lie === "tee" ? tees[teeBox].name + " tee" : lie}
        {lie === "woods" ? " · Punch out" : ""}
        <Icon name="info" size={14} />
      </button>
      {!flight && !fallback && !done && (
        <div ref={marker} className={css.flag}>
          {scout && !putt ? (
            <>
              <Icon name="aim" size={15} />
              {Math.round(preview.carry)} yd <em>{hole.lie(preview.landing.x, preview.landing.y)}</em>
            </>
          ) : (
            <>
              <Icon name="flag" size={14} />
              {fmt(toCup)}
              <em>
                {rise >= 0 ? "↑" : "↓"}{" "}
                {putt ? Math.round(Math.abs(rise) * 36) + " in" : Math.round(Math.abs(rise) * 3) + " ft"}
              </em>
            </>
          )}
        </div>
      )}
      {(!putt || fallback) && (
        <aside className={fallback ? css.fullMap : css.map}>
          <CourseMap hole={hole} start={start} preview={preview} ball={tracker} onTarget={target} />
        </aside>
      )}
      {!flight && !meter && !done && (
        <>
          <aside className={css.tools}>
            {!fallback && (
              <button aria-pressed={scout} onClick={toggleScout}>
                <Icon name="aerial" size={17} />
                {scout ? "Return" : "Scout"}
              </button>
            )}
            <button onClick={() => setAdjust(null)}>
              <Icon name="aim" size={17} />
              Caddie
            </button>
          </aside>
          <div className={css.aim}>
            <button onClick={() => changeAim(-1)} aria-label="Aim left">
              <Icon name="left" />
            </button>
            <span>{controller ? "Stick to aim" : scout ? "Tap to aim" : "Drag to aim"}</span>
            <button onClick={() => changeAim(1)} aria-label="Aim right">
              <Icon name="right" />
            </button>
          </div>
        </>
      )}
      {!flight && !done && (
        <div className={css.dock}>
          {!meter ? (
            <div className={css.club}>
              <button
                disabled={clubsHere.length === 1}
                onClick={() => open("bag")}
                aria-label="Choose club"
              >
                <b>{clubs[setup.club].label}</b>
                <span>
                  {clubs[setup.club].name}
                  <small>{putt ? "Read the break" : clubRange(lie, setup.club) + " yd stock"}</small>
                </span>
                {clubsHere.length > 1 && <Icon name="right" size={15} />}
              </button>
              {putt ? (
                <button aria-pressed={grid} onClick={() => setGrid(!grid)}>
                  Grid {grid ? "on" : "off"}
                </button>
              ) : (
                <button onClick={() => open("shape")}>
                  {setup.shape === 0 ? "Straight" : setup.shape < 0 ? "Draw" : "Fade"}{" "}
                  <Icon name="right" size={14} />
                </button>
              )}
            </div>
          ) : (
            <button className={css.cancel} onClick={() => setMeter(null)}>
              Cancel swing
            </button>
          )}
          <div className={css.power}>
            <div>
              <span>
                {meter ? (down ? "Strike on white" : "Stop on gold") : putt ? "Pace" : "Power"}{" "}
                <b>{meter && down ? Math.round(meter.power * 100) : power}%</b>
              </span>
              <span>
                {meter
                  ? down
                    ? "Accuracy"
                    : "Power"
                  : putt
                    ? fmt(preview.roll) + " roll"
                    : Math.round(preview.carry) + " yd carry"}
              </span>
            </div>
            {meter ? (
              <div className={css.meter}>
                <span />
                <b style={{ left: 16 + 0.83 * power + "%" }} />
                <i ref={cursor} />
              </div>
            ) : (
              <input
                aria-label="Power"
                type="range"
                min="3"
                max="100"
                value={power}
                onChange={(e) => tweak({ power: +e.target.value / 100 })}
                style={{
                  background:
                    "linear-gradient(to right,var(--brass) " + power + "%,#ffffff44 " + power + "%)",
                }}
              />
            )}
          </div>
          <button className={css.swing} onClick={press}>
            {meter ? (down ? "Strike" : "Set power") : tapIn ? "Tap in" : putt ? "Putt" : "Swing"}
            <Icon name="next" size={18} />
          </button>
        </div>
      )}
      {flight && (
        <>
          <button onClick={press} className={css.skip}>
            {report ? "Continue" : "Skip flight"} <Icon name="next" size={18} />
          </button>
          <div className={css.stats} aria-live="polite">
            <small>{flight.replay ? "Replay" : report ? shotCaption : hitName(flight.error)}</small>
            <strong>
              <span ref={trackerText}>0 yd</span>
            </strong>
            {report ? (
              <span>
                {preview.penalty
                  ? "+1 penalty · retry from last lie"
                  : preview.holed
                    ? result(flight.replay ? round.shots : round.shots + 1, hole.par)
                    : fmt(distance(preview.end, hole.pin)) + " to pin"}
              </span>
            ) : (
              <span>
                {clubs[setup.club].name} · {power}%
              </span>
            )}
          </div>
        </>
      )}
      {(menu || (done && !flight)) && (
        <div className={css.overlay}>
          {menu === "guide" ? (
            <Help close={() => open("menu")} />
          ) : (
            <section
              className={css.panel}
              role="dialog"
              aria-modal="true"
              aria-label={menu || "Hole complete"}
            >
              {menu && (
                <button aria-label="Close" className={css.x} onClick={() => open(null)}>
                  <Icon name="close" />
                </button>
              )}
              {menu === "book" ? (
                <>
                  <small>Baker Hill · {tees[teeBox].name} tees</small>
                  <h2>Hole {index + 1}</h2>
                  <HoleBook index={index} teeBox={teeBox} />
                  <button className={css.primary} onClick={() => open(null)}>
                    Back to play <Icon name="next" />
                  </button>
                </>
              ) : menu === "bag" ? (
                <>
                  <small>{lie} · Stock carry</small>
                  <h2>Choose a club</h2>
                  <div className={css.bag}>
                    {clubsHere.map((i) => (
                      <button
                        key={i}
                        aria-pressed={i === setup.club}
                        onClick={() => {
                          chooseClub(i);
                          open(null);
                        }}
                      >
                        <b>{clubs[i].label}</b>
                        {clubs[i].name}
                        <em>{clubRange(lie, i)} yd</em>
                      </button>
                    ))}
                  </div>
                </>
              ) : menu === "shape" ? (
                <>
                  <small>Work the ball</small>
                  <h2>Shot shape</h2>
                  <p>A draw bends left. A fade bends right. Check the line on the map before swinging.</p>
                  <div className={css.formats}>
                    {[-1, 0, 1].map((v, i) => (
                      <button
                        key={v}
                        aria-pressed={setup.shape === v}
                        onClick={() => {
                          tweak({ shape: v });
                          open(null);
                        }}
                      >
                        {["Draw", "Straight", "Fade"][i]}
                      </button>
                    ))}
                  </div>
                </>
              ) : menu === "menu" ? (
                <>
                  <small>
                    {golfer.name} · {mode} · {tees[teeBox].name} tees
                  </small>
                  <h2>Baker Hill</h2>
                  <div className={css.menuList}>
                    <button onClick={() => open("book")}>
                      <Icon name="flag" /> Hole guide <em>No. {index + 1}</em>
                    </button>
                    <button onClick={() => open("card")}>
                      <Icon name="card" /> Scorecard <em>{relative(score(round))}</em>
                    </button>
                    <button
                      onClick={() => {
                        setAdjust(null);
                        store({ ...round, timed: !round.timed });
                      }}
                    >
                      <Icon name="aim" /> Swing mode <em>{round.timed ? "Three-click" : "Assisted"}</em>
                    </button>
                    <button onClick={() => open("guide")}>
                      <Icon name="info" /> How to play
                    </button>
                    {previous && (
                      <>
                        <button onClick={replay}>
                          <Icon name="replay" /> Replay last shot <em>{clubs[previous.setup.club].name}</em>
                        </button>
                        <div className={css.metrics}>
                          <span>
                            Carry<b>{fmt(previous.shot.carry)}</b>
                          </span>
                          <span>
                            Roll<b>{fmt(previous.shot.roll)}</b>
                          </span>
                          <span>
                            Apex<b>{Math.round(previous.shot.apex * 3)} ft</b>
                          </span>
                          <span>
                            Total<b>{fmt(distance(previous.shot.end, previous.start))}</b>
                          </span>
                        </div>
                      </>
                    )}
                    {practice && (
                      <button
                        onClick={() => {
                          reset();
                          setRound({ ...initial, timed: round.timed });
                        }}
                      >
                        <Icon name="flag" /> Restart hole
                      </button>
                    )}
                    <button onClick={leave}>
                      <Icon name="back" />
                      {practice ? "Leave practice" : "Save and exit"}
                    </button>
                  </div>
                  <button className={css.primary} onClick={() => open(null)}>
                    Resume <Icon name="next" />
                  </button>
                </>
              ) : (
                <>
                  <small>
                    {golfer.name} · {mode} · {tees[teeBox].name} tees
                  </small>
                  <h2>
                    {menu === "card"
                      ? "Scorecard"
                      : over && !practice
                        ? "Round complete"
                        : result(scores[index], hole.par)}
                  </h2>
                  <div className={css.summary}>
                    <span>
                      {done
                        ? "No. " +
                          (index + 1) +
                          " · " +
                          scores[index] +
                          (scores[index] === 1 ? " stroke · " : " strokes · ") +
                          result(scores[index], hole.par)
                        : "Through " + scores.filter(Boolean).length + " holes"}
                    </span>
                    <b>
                      {record} &nbsp; ({relative(score(round))})
                    </b>
                  </div>
                  <Card {...{ teeBox, first, last, scores, index }} />
                  {menu !== "card" && (
                    <>
                      {!over && <HoleBook index={index + 1} teeBox={teeBox} next />}
                      <button className={css.primary} onClick={next}>
                        {over ? "Clubhouse" : "Next hole"}
                        <Icon name="next" />
                      </button>
                      <div className={css.smallLinks}>
                        {previous && (
                          <button onClick={replay}>
                            <Icon name="replay" size={15} /> Replay shot
                          </button>
                        )}
                        {practice ? (
                          <button
                            onClick={() => {
                              reset();
                              setRound({ ...initial, timed: round.timed });
                            }}
                          >
                            Play again
                          </button>
                        ) : (
                          !over && <button onClick={leave}>Save and exit</button>
                        )}
                      </div>
                    </>
                  )}
                </>
              )}
            </section>
          )}
        </div>
      )}
    </div>
  );
}
