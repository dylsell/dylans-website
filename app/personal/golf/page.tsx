"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { tees, holes } from "./terrain";
import { type Round, newRound, readRound, relative, score, save } from "./round";
import { Crest, Icon } from "./Icon";
import { Help } from "./Help";
import { golfAudio } from "./audio";
import Game from "./Game";
import { isPlayerId, players, type PlayerId } from "./players";
import { PlayerLineup } from "./PlayerLineup";
import css from "./golf.module.css";

const preferredGolfer = "baker.golfer.v1";
const formats = ["Full 18", "Front 9", "Back 9", "Practice"];
export default function Golf() {
  const [round, setRound] = useState<Round | null>(null);
  const [previous, setPrevious] = useState<Round | null>(null);
  const [player, setPlayer] = useState<PlayerId>("dylan");
  const [format, setFormat] = useState(0),
    [tee, setTee] = useState(2),
    [practice, setPractice] = useState(0);
  const [timed, setTimed] = useState(true),
    [help, setHelp] = useState(false),
    [replace, setReplace] = useState(false);
  const sound = useRef<ReturnType<typeof golfAudio> | null>(null);
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const saved = readRound();
      setPrevious(saved);
      try {
        const choice = localStorage.getItem(preferredGolfer);
        setPlayer(isPlayerId(choice) ? choice : (saved?.player ?? "dylan"));
      } catch {
        // Selection still works when storage is disabled.
      }
    });
    return () => {
      cancelAnimationFrame(id);
      sound.current?.dispose();
      sound.current = null;
    };
  }, []);
  const first = format === 3 ? practice : format === 2 ? 9 : 0;
  const last = format === 3 ? practice : format === 1 ? 8 : 17;
  const total = tees[tee].yards.slice(first, last + 1).reduce((a, b) => a + b, 0);
  const par = holes.slice(first, last + 1).reduce((a, b) => a + b.par, 0);
  const pending = previous && !previous.scores[previous.last];
  function choose(id: PlayerId) {
    setPlayer(id);
    try {
      localStorage.setItem(preferredGolfer, id);
    } catch {
      // Keep the selection in memory.
    }
  }
  function launch(r: Round) {
    sound.current ??= golfAudio();
    sound.current.unlock();
    if (r.first !== r.last) save(r);
    setRound(r);
    setReplace(false);
  }
  function begin() {
    if (pending && !replace && format !== 3) {
      setReplace(true);
      return;
    }
    launch(newRound(first, last, tee, timed, player));
  }
  function leave() {
    sound.current?.dispose();
    sound.current = null;
    setPrevious(readRound());
    setRound(null);
  }
  return (
    <main className={css.main}>
      {round ? (
        <Game initial={round} leave={leave} sound={sound} />
      ) : (
        <div
          className={css.lobby}
          style={{
            backgroundImage: "url(/personal/kids/golf/photo/" + (format === 3 ? practice + 1 : 9) + ")",
          }}
        >
          <header className={css.nav} inert={help || replace}>
            <Link href="/personal">
              <Icon name="back" size={17} /> Family games
            </Link>
            <button onClick={() => setHelp(true)}>
              <Icon name="info" size={18} /> How to play
            </button>
          </header>
          <div className={css.setup} inert={help || replace}>
            <div className={css.brand}>
              <div className={css.crest}>
                <Crest />
                <small>
                  Newbury, NH
                  <br />
                  43°22′ N &nbsp; 72°01′ W
                </small>
              </div>
              <h1>
                Baker <i>Hill</i>
              </h1>
              <div className={css.byline}>
                Stroke play <span /> Par {par} <span /> {total.toLocaleString("en-US")} yards
              </div>
            </div>
            <PlayerLineup selected={player} choose={choose} paused={help || replace} begin={begin} />
            <div className={css.options}>
              {previous && (
                <button className={css.resume} onClick={() => launch(previous)}>
                  <Icon name={pending ? "replay" : "card"} size={17} />
                  {pending
                    ? "Resume round · " + players[previous.player].name + " · Hole " + (previous.index + 1)
                    : "Last scorecard · " + players[previous.player].name}{" "}
                  · {relative(score(previous))}
                  <Icon name="next" size={16} />
                </button>
              )}
              <div className={css.formats}>
                {formats.map((f, i) => (
                  <button key={f} aria-pressed={format === i} onClick={() => setFormat(i)}>
                    {f}
                  </button>
                ))}
              </div>
              {format === 3 && (
                <div className={css.holePick}>
                  {holes.map((h, i) => (
                    <button key={i} aria-pressed={practice === i} onClick={() => setPractice(i)}>
                      {i + 1}
                    </button>
                  ))}
                </div>
              )}
              <div className={css.settings}>
                <label>
                  Tees
                  <div>
                    <i style={{ background: tees[tee].color }} />
                    <select aria-label="Tees" value={tee} onChange={(e) => setTee(+e.target.value)}>
                      {tees.map((t, i) => (
                        <option key={t.name} value={i}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
                <label>
                  Swing
                  <div>
                    <select
                      aria-label="Swing mode"
                      value={timed ? 1 : 0}
                      onChange={(e) => setTimed(e.target.value === "1")}
                    >
                      <option value={1}>Three-click</option>
                      <option value={0}>Assisted</option>
                    </select>
                  </div>
                </label>
              </div>
              <button className={css.primary} onClick={begin}>
                {format === 3 ? "Practice hole " + (practice + 1) : "Tee off"} <Icon name="next" />
              </button>
            </div>
          </div>
          <div className={css.credit}>
            Baker Hill Golf Club &nbsp; / &nbsp; No. {format === 3 ? practice + 1 : 9}
          </div>
          {(help || replace) && (
            <div className={css.overlay}>
              {help ? (
                <Help close={() => setHelp(false)} />
              ) : (
                <section className={css.panel} role="dialog" aria-modal="true">
                  <small>Baker Hill</small>
                  <h2>Start a new round?</h2>
                  <p>
                    Teeing off as {players[player].name} will replace{" "}
                    {previous ? players[previous.player].name + "’s" : "your"} saved round on this device.
                  </p>
                  <button className={css.primary} onClick={begin}>
                    Start new round
                  </button>
                  <button className={css.secondary} onClick={() => setReplace(false)}>
                    Go back
                  </button>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </main>
  );
}
