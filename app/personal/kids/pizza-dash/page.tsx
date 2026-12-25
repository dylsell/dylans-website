"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { home } from "../_arcade/catalog";
import { Icon, Star, Burst } from "../_arcade/ui";
import { useInstruction, useSound } from "../_arcade/sound";
import { boostTime, kits, zoneLength, zones, type Direction } from "./run";
import { controller, dashInstructions, initial } from "./controller";
import s from "./dash.module.css";

function Pizza({ slices }: { slices: number }) {
  return (
    <svg viewBox="-51 -51 102 102" role="img" aria-label={slices + " of 8 pizza slices"}>
      <circle r="47" fill="#142757" stroke="#ffffff" strokeWidth="5" />
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={"rotate(" + 45 * i + ")"}>
          <path
            d="M0 0V-44A44 44 0 0 1 31.11-31.11Z"
            fill={i < slices ? "#ff9929" : "#445890"}
            stroke="#1b285b"
            strokeWidth="2"
          />
          {i < slices && (
            <>
              <path d="M1 -3V-36A36 36 0 0 1 24.7-26Z" fill="#ffe65c" />
              <circle cx="11" cy="-26" r="5.8" fill="#ff4429" stroke="#c52713" strokeWidth="1.5" />
              <circle cx="5" cy="-13" r="2.6" fill="#f44828" />
              <path d="M4 -40L13 -38" stroke="#ffde81" strokeWidth="3" strokeLinecap="round" />
            </>
          )}
        </g>
      ))}
    </svg>
  );
}
function Coin() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="30">
      <circle cx="20" cy="21" r="18" fill="#ff9d06" stroke="#bc4808" strokeWidth="2" />
      <circle cx="20" cy="18.5" r="16" fill="#ffb507" stroke="#ffed56" strokeWidth="4" />
      <g fill="#ffffb2">
        <path d="M12 25Q12 22 17 18Q20 15 23 18Q31 25 27 27Q25 29 21 27Q20 26 17 27Q12 29 12 25Z" />
        {[0, 1, 2, 3].map((i) => (
          <ellipse key={i} cx={11 + i * 6} cy={i === 0 || i === 3 ? 17 : 12} rx="2.55" ry="3.4" />
        ))}
      </g>
    </svg>
  );
}
function Shirt({ index }: { index: number }) {
  const kit = kits[index];
  return (
    <svg aria-hidden="true" viewBox="0 0 64 64" width="40">
      <path
        d="M6 16L23 6Q32 16 41 6L58 16L62 35L49 39L46 32V55Q32 59 18 55V32L15 39L2 35Z"
        fill={kit.shirt}
        stroke="#102664"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path d="M5 26L16 30M59 26L48 30M21 48H43" stroke="#fff" strokeWidth="4" />
      <path d="M25 8Q32 19 39 8M5 33L13 36M59 33L51 36" stroke={kit.cap} strokeWidth="6" fill="none" />
      <path d="M27 26L33 22V39" stroke="#fff" strokeWidth="6" strokeLinejoin="round" fill="none" />
    </svg>
  );
}
function Trophy() {
  return (
    <svg aria-hidden="true" viewBox="0 0 40 40" width="32">
      <path
        d="M12 7H4Q3 20 16 21M28 7H36Q37 20 24 21"
        fill="none"
        stroke="#ffb418"
        strokeWidth="4"
        strokeLinejoin="round"
      />
      <path
        d="M9 3H31Q31 21 23 23V30H30V36H10V30H17V23Q9 21 9 3Z"
        fill="#ffdd38"
        stroke="#ff9815"
        strokeWidth="2"
      />
      <path d="M13 6Q13 14 16 16" stroke="#ffffcd" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}
const rotations = { left: -90, up: 0, down: 180, right: 90 };
const moves = ["left", "up", "down", "right"] as const;
function Arrow({ dir }: { dir: Direction }) {
  return (
    <svg
      width="36"
      viewBox="0 0 40 40"
      aria-hidden="true"
      style={{ transform: "rotate(" + rotations[dir] + "deg)" }}
    >
      <path
        d="M20 4L36 20H26V36H14V20H4Z"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinejoin="round"
        fill="currentColor"
      />
    </svg>
  );
}

function Logo() {
  return (
    <h1 className={s.logo} aria-label="Bradley’s Pizza Dash">
      <span>Bradley’s</span>
      <strong>Pizza</strong>
      <strong>Dash</strong>
      <i />
      <i />
      <i />
    </h1>
  );
}
function Hearts({ n }: { n: number }) {
  return (
    <div className={s.hearts} aria-label={n + " hearts left"}>
      {[1, 2, 3].map((i) => (
        <svg aria-hidden="true" key={i} width="28" viewBox="0 0 34 32">
          <path
            d="M17 29Q0 18 2 10Q5 -2 17 7Q29 -2 32 10Q34 18 17 29Z"
            fill={i <= n ? "#ff364e" : "#455987"}
            stroke={i <= n ? "#fff" : "#879bc9"}
            strokeWidth="2.8"
          />
          {i <= n && (
            <path d="M7 13Q7 8 12 9" stroke="#ffb7ac" strokeWidth="3.5" strokeLinecap="round" fill="none" />
          )}
        </svg>
      ))}
    </div>
  );
}

export default function PizzaDash() {
  const [ui, set] = useState(initial);
  const canvas = useRef<HTMLCanvasElement>(null);
  const backup = useRef<HTMLCanvasElement>(null);
  const game = useRef<ReturnType<typeof controller> | null>(null);
  const sound = useSound("pizza-dash");
  useInstruction(sound, dashInstructions);
  const { speak, hush, music, muted } = sound;
  useEffect(() => {
    const c = controller(canvas.current!, backup.current!, set, speak, hush);
    game.current = c;
    return () => {
      game.current = null;
      c.dispose();
    };
  }, [speak, hush]);
  useEffect(() => game.current?.sound(muted, music), [music, muted]);
  const playing = ui.screen === "running" || ui.screen === "countdown";
  const title = ui.screen === "title";
  const pause = ui.screen === "paused",
    result = ui.screen === "finished";
  const locker = ui.screen === "locker",
    help = ui.screen === "help";
  const soundButtons = (
    <>
      <button
        className={s.orb}
        aria-label={muted ? "Sound on" : "Mute sound"}
        onClick={() => {
          game.current?.unlock();
          sound.toggle();
        }}
      >
        <Icon name={muted ? "silent" : "sound"} size={26} />
        <span className="voiceLabel">AI voice</span>
      </button>
      {pause && (
        <button
          className={s.orb}
          aria-label={music ? "Music off" : "Music on"}
          onClick={() => sound.toggleMusic()}
        >
          <Icon name="music" />
          {!music && <i className={s.slash} />}
        </button>
      )}
    </>
  );
  const progress = Math.floor(ui.meters / zoneLength);
  return (
    <main className={s.game} aria-label="Bradley’s Pizza Dash">
      <canvas
        ref={canvas}
        className={s.track}
        tabIndex={playing ? 0 : -1}
        aria-label="Swipe or use arrow keys. Left and right to dodge, up to jump, down to slide."
      />
      <canvas ref={backup} className={s.track} aria-hidden="true" style={{ pointerEvents: "none" }} />
      {(title || locker || help || ui.screen === "failed") && <div className={s.cover} />}
      {title && (
        <>
          <header className={s.bar}>
            <Link className={s.orb} href={home} aria-label="Back to Bradley’s Arcade">
              <Icon name="back" size={30} />
            </Link>
            {soundButtons}
          </header>
          <div className={s.start}>
            <Logo />
            <div className={s.buttons}>
              <button
                className={s.orb}
                aria-label="Choose jersey"
                onClick={() => game.current?.open("locker")}
              >
                <Shirt index={ui.kit} />
              </button>
              <button
                type="button"
                className={s.play}
                onClick={() => game.current?.start()}
                disabled={!ui.ready}
              >
                {ui.ready ? (
                  <>
                    <Icon name="play" size={38} />
                    Play
                  </>
                ) : (
                  "Loading…"
                )}
              </button>
              <button className={s.orb} aria-label="How to play" onClick={() => game.current?.open("help")}>
                ?
              </button>
            </div>
            {ui.best > 0 && (
              <div className={s.best}>
                <Trophy />
                Best {ui.best} m
              </div>
            )}
          </div>
        </>
      )}
      {playing && (
        <>
          {!!ui.boost && <div className={s.rush} />}
          {ui.hit && <div className={s.hit} />}
          <div className={s.hud}>
            <div className={s.stats}>
              <div className={s.distance}>
                {ui.meters} <small>m</small>
              </div>
              <Hearts n={ui.hearts} />
            </div>
            <div className={s.money}>
              <Coin />
              {ui.coins}
              {!!ui.combo && (
                <span key={ui.combo} className={s.combo}>
                  {ui.combo} in a row!
                </span>
              )}
            </div>
            <div className={s.meter}>
              <div className={s.pie} key={ui.slices}>
                <Pizza slices={ui.boost ? 8 : ui.slices} />
              </div>
              <b>{ui.boost ? "Go!" : ui.slices + "/8"}</b>
              {!!ui.boost && (
                <div className={s.fuel}>
                  <i style={{ transform: "scaleX(" + ui.boost / boostTime + ")" }} />
                </div>
              )}
            </div>
            <button className={s.orb} aria-label="Pause" onClick={() => game.current?.pause()}>
              <Icon name="pause" />
            </button>
          </div>
          {ui.notice && (
            <div role="status" key={ui.notice} className={s.notice}>
              {ui.notice}
            </div>
          )}
          {ui.count > 0 ? (
            <div className={s.count} key={ui.count}>
              {ui.count}
            </div>
          ) : ui.hint ? (
            <button
              className={s.hint}
              data-hint
              aria-label={ui.hint}
              onClick={() => ui.hint && game.current?.move(ui.hint)}
            >
              <Arrow dir={ui.hint} />
              <span>
                {ui.hint === "up"
                  ? "Jump"
                  : ui.hint === "down"
                    ? "Slide"
                    : ui.hint === "left"
                      ? "Swipe left"
                      : "Swipe right"}
              </span>
            </button>
          ) : null}
          <div className={s.keys}>
            {moves.map((dir) => (
              <button key={dir} aria-label={"Move " + dir} onClick={() => game.current?.move(dir)}>
                <Arrow dir={dir} />
              </button>
            ))}
          </div>
        </>
      )}
      {!playing && !title && (
        <div className={s.shade}>
          {result && ui.record && <Burst />}
          <section className={s.modal} aria-label={ui.screen}>
            {(locker || help) && (
              <button className={s.close} aria-label="Close" onClick={() => game.current?.close()}>
                <Icon name="close" />
              </button>
            )}
            {help && (
              <>
                <h2>How to play</h2>
                <p>Swipe or press the arrow keys.</p>
                <div className={s.guide}>
                  <div>
                    <span>
                      <Arrow dir="left" />
                      <Arrow dir="right" />
                    </span>
                    Dodge
                  </div>
                  <div>
                    <span>
                      <Arrow dir="up" />
                    </span>
                    Jump
                  </div>
                  <div>
                    <span>
                      <Arrow dir="down" />
                    </span>
                    Slide
                  </div>
                </div>
                <div className={s.explain}>
                  <Pizza slices={4} /> <b>+</b> <Pizza slices={4} /> <b>=</b> <Pizza slices={8} />
                </div>
                <p>8 slices make a whole pizza. Get a super boost and smash through obstacles!</p>
                <button className={s.play} disabled={!ui.ready} onClick={() => game.current?.start()}>
                  <Icon name="play" />
                  Play
                </button>
              </>
            )}
            {locker && (
              <>
                <h2>Team colors</h2>
                <p className={s.coins}>
                  <Coin />
                  {ui.bank} paw coins
                </p>
                <div className={s.kits}>
                  {kits.map((kit, i) => (
                    <button
                      key={kit.name}
                      disabled={ui.bank < kit.cost}
                      aria-pressed={ui.kit === i}
                      onClick={() => game.current?.wear(i)}
                    >
                      <Shirt index={i} />
                      {kit.name}
                      <span>
                        {ui.bank < kit.cost ? (
                          <>
                            <Coin />
                            {kit.cost}
                          </>
                        ) : ui.kit === i ? (
                          "Wearing"
                        ) : (
                          "Wear"
                        )}
                      </span>
                    </button>
                  ))}
                </div>
                <button className={s.play} onClick={() => game.current?.close()}>
                  Done
                </button>
              </>
            )}
            {(pause || result) && (
              <>
                <h2>{pause ? "Pit stop" : ui.record ? "New best!" : "Nice run!"}</h2>
                <div className={s.stars} aria-label="Arcade stars">
                  {[1, 2, 4].map((bit) => (
                    <Star key={bit} lit={!!(ui.bits & bit)} />
                  ))}
                </div>
                <div className={s.score}>{ui.meters} m</div>
                <div className={s.summary}>
                  <span>
                    <Coin />
                    {ui.coins}
                  </span>
                  <span>
                    <Pizza slices={8} />
                    {ui.pizzas}
                  </span>
                  <span>
                    <Trophy />
                    {ui.best} m
                  </span>
                </div>
                {result && (
                  <p>
                    {kits.find((k) => k.cost > ui.bank - ui.coins && k.cost <= ui.bank)
                      ? "New team colors unlocked!"
                      : ui.pizzas
                        ? zones[(progress + 1) % 3] + " at " + (progress + 1) * zoneLength + " m"
                        : ui.slices === 4
                          ? "4 slices made half a pizza!"
                          : ui.slices + " of 8 slices collected"}
                  </p>
                )}
                <button
                  className={s.play}
                  onClick={() => (pause ? game.current?.resume() : game.current?.start())}
                >
                  <Icon name={pause ? "play" : "replay"} size={30} />
                  {pause ? "Resume" : "Run again"}
                </button>
                <div className={s.actions}>
                  <button
                    className={s.orb}
                    aria-label="Title screen"
                    onClick={() => game.current?.open("title")}
                  >
                    <Icon name="home" />
                  </button>
                  {pause ? (
                    <>
                      <button
                        className={s.orb}
                        aria-label="Restart run"
                        onClick={() => game.current?.start()}
                      >
                        <Icon name="replay" />
                      </button>
                      {soundButtons}
                    </>
                  ) : (
                    <button
                      className={s.orb}
                      aria-label="Choose jersey"
                      onClick={() => game.current?.open("locker")}
                    >
                      <Shirt index={ui.kit} />
                    </button>
                  )}
                </div>
              </>
            )}
            {ui.screen === "failed" && (
              <>
                <h2>Time out</h2>
                <p>The course couldn’t load. Try reopening Pizza Dash in another browser.</p>
                <button className={s.play} onClick={() => location.reload()}>
                  Try again
                </button>
                <Link className={s.back} href={home}>
                  Back to the arcade
                </Link>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
