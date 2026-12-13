"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";
import { useGoals } from "../_arcade/action";
import { Playground, Progress, useDelay, useRound } from "../_arcade/play";
import { Choice, Icon, Star } from "../_arcade/ui";
import { makeCourse, type Flag, type Hole, type Mode } from "./course";
import "./green.css";

function Paw() {
  return (
    <svg aria-hidden="true" viewBox="0 0 50 46" fill="currentColor">
      <ellipse cx="7" cy="18" rx="5.6" ry="7.6" transform="rotate(-26 7 18)" />
      <ellipse cx="18" cy="9" rx="5.7" ry="8.2" transform="rotate(-10 18 9)" />
      <ellipse cx="32" cy="9" rx="5.7" ry="8.2" transform="rotate(10 32 9)" />
      <ellipse cx="43" cy="18" rx="5.6" ry="7.6" transform="rotate(26 43 18)" />
      <path d="M25 20C18 20 8 31 8 37C8 48 20 41 25 41S42 48 42 37C42 31 32 20 25 20Z" />
    </svg>
  );
}

export default function MiniGolf() {
  const round = useRound("golf");
  const { sound, playing } = round;
  const [mode, setMode] = useState<Mode>("match");
  const [holes, setHoles] = useState<Hole[]>([]);
  const [index, setIndex] = useState(0);
  const [aim, setAim] = useState<Flag>();
  const [shot, setShot] = useState<Flag>();
  const [landed, setLanded] = useState(false);
  const [help, setHelp] = useState(false);
  const hole = holes[index];
  const count = mode === "count";
  const scored = landed && shot?.number === hole?.target;
  const finished = index + Number(scored);
  const bits = useGoals("golf", finished >= 1, finished >= 3, finished === 5);
  function cue(n: number) {
    return count && !help ? "Count Nelly’s paw prints. Tap that number!" : "Tap flag " + n + "!";
  }
  function resetTee() {
    setShot(undefined);
    setAim(undefined);
    setLanded(false);
  }
  function start() {
    const course = makeCourse(mode);
    setIndex(0);
    setHoles(course);
    setHelp(false);
    resetTee();
    round.begin();
    sound.speak(count ? "Count Nelly’s paw prints. Tap that number!" : "Your turn, Bradley! Tap flag one!");
  }
  function putt(flag: Flag) {
    if (!playing || shot) return;
    setShot(flag);
    sound.chime(3, 6);
  }
  useDelay(playing && shot && !landed ? 810 : null, () => {
    setLanded(true);
    if (!shot) return;
    if (shot.number === hole.target) {
      sound.chime(5, 7, 8, 10);
      sound.speak(
        hole.target +
          "! " +
          ["In the hole!", "Nice putt!", "Woof woof!", "Great shot!", "You did it!"][index],
      );
    } else {
      sound.chime(4);
      setHelp(true);
      sound.speak("That’s " + shot.number + ". Try " + hole.target + "!");
    }
  });
  useDelay(playing && landed ? (scored ? 1650 : 800) : null, () => {
    resetTee();
    if (!scored) return;
    if (index === holes.length - 1) {
      round.finish("Five holes! High paw, Bradley!");
      return;
    }
    setHelp(false);
    setIndex(index + 1);
    sound.speak(count ? "How many paws?" : "Tap flag " + holes[index + 1].target + "!");
  });
  useDelay(playing && !shot && !help ? 6500 : null, () => {
    setHelp(true);
    sound.speak("Look for " + hole.target + "!");
  });
  const guide = shot ?? aim;
  return (
    <Playground
      round={round}
      start={start}
      bits={bits}
      score={<Progress n={finished} total={5} />}
      result="High paw, Bradley!"
      detail={
        <div className="golfPrize">
          <Image unoptimized src="/arcade/fetch.webp" width={172} height={156} alt="Nelly" />
          Five holes with Nelly!
        </div>
      }
      hint={count ? "Count Nelly’s paw prints. Tap the flag with that number!" : undefined}
      options={
        <Choice<Mode>
          label="How to putt"
          value={mode}
          onChange={setMode}
          options={[
            ["match", "Match numbers"],
            ["count", "Count paws"],
          ]}
        />
      }
    >
      {hole && (
        <>
          <div className="fairway" aria-hidden="true" />
          <button
            className="ask golfCue"
            onClick={() => sound.speak(cue(hole.target))}
            aria-label={cue(hole.target)}
          >
            <Icon name="sound" />
            <Image unoptimized src="/arcade/nelly.webp" width={90} height={90} alt="" />
            {(!count || help || scored) && <b>{hole.target}</b>}
            <span>
              {Array.from({ length: hole.target }, (_, i) => (
                <Paw key={i} />
              ))}
            </span>
          </button>
          {!shot && guide && (
            <svg className="guide" aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
              <line
                x1={hole.tee}
                y1="86"
                x2={guide.x}
                y2={guide.y}
                stroke="white"
                strokeLinecap="round"
                strokeWidth=".67"
                strokeDasharray=".5 2.4"
              />
            </svg>
          )}
          {hole.flags.map((flag) => (
            <button
              key={index + "-" + flag.number}
              aria-label={"Flag " + flag.number}
              onFocus={() => setAim(flag)}
              onBlur={() => setAim(undefined)}
              onPointerEnter={() => setAim(flag)}
              onPointerLeave={() => setAim(undefined)}
              onClick={() => putt(flag)}
              className={
                "flag" +
                (help && flag.number === hole.target ? " glow" : "") +
                (landed && shot === flag ? (scored ? " sunk" : " dim") : "")
              }
              style={{ left: flag.x + "%", top: flag.y + "%", "--flag": flag.color } as CSSProperties}
            >
              <span className="cup" />
              <span className="pin" />
              <b>{flag.number}</b>
            </button>
          ))}
          <div
            aria-hidden="true"
            className={"golfTee" + (shot ? " putting" : "") + (landed ? (scored ? " win" : " rebound") : "")}
            style={
              {
                "--tee": hole.tee + "%",
                "--end": (shot?.x ?? hole.tee) + "%",
                "--depth": (shot?.y ?? 86) + "%",
              } as CSSProperties
            }
          >
            <div className="putter">
              <i />
            </div>
            <div className="golfBall" />
          </div>
          {scored && (
            <div className="highPaw" role="status">
              <Star />
              <Image unoptimized src="/arcade/fetch.webp" width={200} height={182} alt="Nelly celebrates!" />
              <Star />
            </div>
          )}
        </>
      )}
    </Playground>
  );
}
