"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { games, hasPicnicPiece, home, picnicPieces as pieces, type Stars } from "./catalog";
import { Burst, Icon, type Sound } from "./ui";
import { useInstruction } from "./sound";
import { shuffled } from "./shuffle";
import "./picnic.css";

// Generous tap regions, expressed as percentages of the uncropped picture.
const spots = [
  { name: "rocket", x: 11, y: 1, w: 19, h: 22 },
  { name: "star", x: 48, y: 0, w: 17, h: 23 },
  { name: "heart", x: 77, y: 0, w: 21, h: 25 },
  { name: "soccer ball", x: 82, y: 65, w: 18, h: 25 },
  { name: "green hat", x: 28, y: 12, w: 20, h: 21 },
  { name: "Nellie", x: 59, y: 30, w: 23, h: 38 },
  { name: "basket", x: 54, y: 68, w: 26, h: 32 },
  { name: "Munch", x: 10, y: 37, w: 23, h: 48 },
];

function clue(name: string) {
  return name === "Nellie" || name === "Munch" ? name : "the " + name;
}

function SpotClue({ spot }: { spot: (typeof spots)[number] }) {
  // Preview the same object for players who cannot read or who play on mute.
  const edge = Math.max(spot.w, (spot.h * 2) / 3);
  const centerX = spot.x + spot.w / 2;
  const centerY = Math.max(0.75 * edge, Math.min(100 - 0.75 * edge, spot.y + spot.h / 2));
  return (
    <span
      aria-hidden="true"
      className="spotClue"
      style={{
        backgroundSize: 10000 / edge + "% auto",
        backgroundPosition:
          ((centerX - edge / 2) * 100) / (100 - edge) +
          "% " +
          ((centerY - 0.75 * edge) * 100) / (100 - 1.5 * edge) +
          "%",
      }}
    />
  );
}

function Puzzle() {
  return (
    <svg width="31" height="31" viewBox="0 0 36 36" aria-hidden="true">
      <path
        d="M5 9Q5 7 7 7H14C10-1 26-1 22 7H29V15C37 11 37 27 29 23V30H21C25 22 10 22 14 30H7Q5 30 5 28V23C13 27 13 11 5 15Z"
        fill="#59f5be"
        stroke="#117d93"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M8 11V10H15M18 4L20 4" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function Picnic({ stars, sound }: { stars: Stars; sound: Sound }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [hunt, setHunt] = useState<typeof spots>([]);
  const [index, setIndex] = useState(0);
  const [hint, setHint] = useState(false);
  const [started, setStarted] = useState(false);
  const n = pieces.filter((id) => hasPicnicPiece(stars, id)).length;
  const complete = n === pieces.length;
  const target = hunt[index];
  const prompt = "Pick a picture and win a star to reveal that piece!";
  useInstruction(sound, prompt);
  function start() {
    const order = shuffled(spots).slice(0, 5);
    setHunt(order);
    setIndex(0);
    setHint(false);
    sound.speak("I spy! Find " + clue(order[0].name) + "!");
  }
  function find(spot: (typeof spots)[number]) {
    if (!target) return;
    if (spot !== target) {
      setHint(true);
      sound.speak("Look for " + clue(target.name) + "!");
      return;
    }
    const next = hunt[index + 1];
    setHint(false);
    setIndex(index + 1);
    sound.chime(5, 7, 8, next ? 8 : 10);
    sound.speak(next ? "Yes! Find " + clue(next.name) + "!" : "You found them all, Bradley!");
  }
  return (
    <>
      <button
        className="orb puzzle"
        aria-label={"Bradley’s picnic, " + n + " of " + pieces.length + " pieces"}
        onClick={() => {
          setStarted(true);
          sound.chime(4, 5, 8);
          if (complete) start();
          else sound.speak(prompt);
          dialog.current?.showModal();
        }}
      >
        <Puzzle />
        {n}/{pieces.length}
      </button>
      <dialog
        className="book picnic"
        aria-label="Bradley’s picnic"
        ref={dialog}
        onClose={() => {
          setStarted(false);
          sound.stop();
        }}
        onClick={(event) => {
          if (event.currentTarget === event.target) dialog.current?.close();
        }}
      >
        {started && (
          <div>
            <div className="bar">
              <h2>Bradley’s picnic</h2>
              <button className="orb" aria-label="Close picnic" onClick={() => dialog.current?.close()}>
                <Icon name="close" />
              </button>
            </div>
            <div className="picnicScene">
              <Image
                unoptimized
                fill
                src="/arcade/picnic.webp"
                alt="Bradley and Nellie high-five at a picnic with Munch."
              />
              {!complete &&
                pieces.map((id) =>
                  hasPicnicPiece(stars, id) ? (
                    <span key={id} />
                  ) : (
                    <Link
                      key={id}
                      href={home + "/" + id}
                      aria-label={"Play " + games[id].title + " for this piece"}
                      onClick={() => {
                        dialog.current?.close();
                        sound.chime(5, 8);
                      }}
                    >
                      <Image unoptimized src={"/arcade/" + id + ".webp"} width={130} height={87} alt="" />
                      <Icon name="play" size={20} />
                    </Link>
                  ),
                )}
              {complete && target && (
                <div
                  className="hunt"
                  onClick={(e) => {
                    if (e.target === e.currentTarget) setHint(true);
                  }}
                >
                  {spots.map((spot) => (
                    <button
                      key={spot.name}
                      aria-label={spot.name}
                      style={{
                        left: spot.x + "%",
                        top: spot.y + "%",
                        width: spot.w + "%",
                        height: spot.h + "%",
                      }}
                      className={hint && target === spot ? "ring" : ""}
                      onClick={() => find(spot)}
                    />
                  ))}
                </div>
              )}
              {complete && !target && <Burst />}
            </div>
            {!complete ? (
              <button className="picnicClue" onClick={() => sound.speak(prompt)}>
                <Icon name="sound" />
                One star per piece!{" "}
                <b>
                  {n}/{pieces.length}
                </b>
              </button>
            ) : target ? (
              <button
                className="picnicClue"
                onClick={() => {
                  setHint(true);
                  sound.speak("Find " + clue(target.name) + "!");
                }}
              >
                <Icon name="sound" />
                <SpotClue spot={target} />
                Find {clue(target.name)}! <b>{index + 1}/5</b>
              </button>
            ) : (
              <button className="picnicClue" onClick={start}>
                <Icon name="replay" /> Play I Spy again
              </button>
            )}
          </div>
        )}
      </dialog>
    </>
  );
}
