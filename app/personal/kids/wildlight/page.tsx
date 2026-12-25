"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import { games, home, earnStars } from "../_arcade/catalog";
import { useSound } from "../_arcade/sound";
import { Icon, Burst, SoundButton } from "../_arcade/ui";
import { species } from "./species";
import {
  capture,
  goals,
  islands,
  isKeeper,
  level,
  path,
  readSave,
  saveKey,
  start,
  team,
  travel,
  visitors,
  type Battle,
  type Journey,
} from "./game";
import { Logo, Sprite, Sparkles, Glyph, Type } from "./Art";
import { Help, Guide, MapPanel } from "./Panels";
import Encounter from "./Encounter";
import Field from "./Field";
import css from "./game.module.css";

type Screen = "title" | "choose" | "explore" | "battle" | "reward";
type Overlay = "help" | "guide" | "map" | null;
const instruction = games.wildlight.hint;

export default function Wildlight() {
  const [screen, go] = useState<Screen>("title");
  const [overlay, show] = useState<Overlay>(null);
  const [journey, set] = useState<Journey | null>(null);
  const [loaded, load] = useState(false);
  const [saving, canSave] = useState(true);
  const [wild, spawn] = useState<number[]>([]);
  const [enemy, select] = useState(0);
  const [reward, message] = useState("");
  const [next, advance] = useState(false);
  const [full, toggleFull] = useState<boolean>();
  const arena = useRef<HTMLElement>(null);
  const sound = useSound("wildlight");
  const music = useRef<HTMLAudioElement>(null);
  const { chime, speak, hush } = sound;
  const playing = screen !== "title";
  const audible = playing && !sound.muted && sound.music;

  useEffect(() => {
    const expand = () => toggleFull(document.fullscreenEnabled ? !!document.fullscreenElement : undefined);
    const frame = requestAnimationFrame(() => {
      expand();
      try {
        set(readSave(localStorage.getItem(saveKey)));
      } catch {
        canSave(false);
      }
      load(true);
    });
    document.addEventListener("fullscreenchange", expand);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("fullscreenchange", expand);
    };
  }, []);

  useEffect(() => {
    const song = music.current!;
    function update() {
      if (audible && !document.hidden) {
        song.volume = 0.23;
        void song.play().catch(() => {});
      } else song.pause();
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      document.removeEventListener("visibilitychange", update);
      song.pause();
    };
  }, [audible]);

  function save(j: Journey) {
    set(j);
    earnStars("wildlight", goals(j));
    try {
      localStorage.setItem(saveKey, JSON.stringify(j));
    } catch {
      canSave(false);
    }
  }
  function explore(j: Journey) {
    spawn(visitors(j, wild));
    show(null);
    go("explore");
  }
  const meet = useCallback(
    (id: number) => {
      hush();
      chime(3, 6, 8);
      select(id);
      go("battle");
    },
    [hush, chime],
  );

  function begin() {
    if (!loaded) return;
    chime(3, 5, 8);
    if (journey) explore(journey);
    else {
      go("choose");
      speak("Choose your first friend, Bradley!");
    }
  }
  function choose(id: number) {
    const j = start(id);
    save(j);
    explore(j);
    chime(6, 7, 8);
    speak(instruction);
  }
  function caught(b: Battle) {
    if (!journey) return;
    const j = capture(journey, b);
    const first = !(b.wild in journey.wins);
    const opened = isKeeper(b.wild) && first;
    const levelUp = level(j.partner, j.wins[j.partner]) > level(j.partner, journey.wins[j.partner]);
    advance(opened && j.island < islands.length - 1);
    message(
      first && team(j).length === species.length
        ? "All 150 friends! You did it, Bradley!"
        : opened
          ? j.island === islands.length - 1
            ? "You found all five keepers, Bradley!"
            : islands[j.island + 1] + " is open!"
          : levelUp
            ? species[j.partner].name + " reached level " + level(j.partner, j.wins[j.partner]) + "!"
            : team(j).length + " / " + species.length + " friends",
    );
    save(j);
    go("reward");
    chime(3, 5, 7, 8, 10);
    if (opened && j.island < islands.length - 1) speak("Let’s explore a new island!");
    else if (first) speak("You caught a new friend!");
  }
  function visit(i: number) {
    if (!journey) return;
    const j = travel(journey, i);
    save(j);
    explore(j);
    chime(5, 6, 8);
  }
  function close() {
    show(null);
  }
  function back() {
    hush();
    chime(4, 2);
    if (screen === "battle") go("explore");
    else go("title");
  }

  return (
    <main
      ref={arena}
      className={css.game}
      data-screen={screen}
      aria-label="Bradley’s Wildlight"
      onKeyDown={(e) => {
        if (overlay) return;
        if (e.key === "Escape" && playing && screen !== "battle") back();
      }}
    >
      <audio ref={music} src={path + "wildlight.mp3"} loop preload="none" />
      {screen === "title" && (
        <>
          <Logo />
          <div className={css.start}>
            <button className={css.yellow} disabled={!loaded} onClick={begin}>
              <Glyph name="play" />
              {journey ? "Continue" : "Start Game"}
            </button>
            {journey && (
              <div>
                {islands[journey.island]} · {team(journey).length} / 150
              </div>
            )}
          </div>
        </>
      )}
      {screen === "choose" && (
        <div className={css.choose}>
          <h1>Choose your first friend!</h1>
          <div>
            {species.slice(0, 3).map(({ name, element }, i) => (
              <button key={i} onClick={() => choose(i)} aria-label={"Choose " + name}>
                <span className={css.hop} style={{ animationDelay: -i * 0.5 + "s" }}>
                  <Sprite id={i} />
                </span>
                <div>
                  {name}
                  <Type element={element} />
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      {screen === "explore" && journey && (
        <Field
          key={journey.island}
          j={journey}
          wild={wild}
          onMeet={meet}
          paused={overlay !== null}
          onMap={() => show("map")}
          onBook={() => show("guide")}
          onWhistle={() => {
            chime(8, 10, 8);
            spawn(visitors(journey, wild));
          }}
        />
      )}
      {screen === "battle" && journey && (
        <Encounter id={enemy} j={journey} onCatch={caught} sound={sound} onLeave={back} />
      )}
      {screen === "reward" && journey && (
        <div className={css.reward} style={{ backgroundImage: `url(${path}stage-${journey.island}.webp)` }}>
          <Burst />
          <div>
            <h1>You caught {species[enemy].name}!</h1>
            <Sprite id={enemy} />
            <p>{reward}</p>
            <button
              className={css.yellow}
              onClick={() => (next ? visit(journey.island + 1) : explore(journey))}
            >
              {next ? "Next island" : "Explore"}
            </button>
            {next && (
              <button className={css.stay} onClick={() => explore(journey)}>
                Stay here
              </button>
            )}
          </div>
        </div>
      )}
      {screen !== "battle" && <Sparkles />}
      <header className={css.toolbar}>
        {playing ? (
          screen !== "battle" && (
            <button aria-label="Title screen" onClick={back}>
              <Icon name="back" />
            </button>
          )
        ) : (
          <Link href={home} aria-label="Back to Bradley’s Arcade">
            <Icon name="back" />
            <span>Arcade</span>
          </Link>
        )}
        <div>
          {screen !== "battle" && (
            <button className={css.question} onClick={() => show("help")} aria-label="How to play">
              ?
            </button>
          )}
          <SoundButton sound={sound} />
          {full !== undefined && (
            <button
              className={css.full}
              aria-label={full ? "Exit fullscreen" : "Fullscreen"}
              onClick={() => {
                const change = full ? document.exitFullscreen() : arena.current?.requestFullscreen();
                void change?.catch(() => toggleFull(undefined));
              }}
            >
              <Icon name={full ? "small" : "full"} />
            </button>
          )}
        </div>
      </header>
      {overlay === "help" && <Help sound={sound} close={close} saved={saving} />}
      {overlay === "map" && journey && <MapPanel j={journey} close={close} pick={visit} />}
      {overlay === "guide" && journey && (
        <Guide
          j={journey}
          close={close}
          pick={(id) => {
            save({ ...journey, partner: id });
            chime(4, 7, 9);
            close();
          }}
        />
      )}
    </main>
  );
}
