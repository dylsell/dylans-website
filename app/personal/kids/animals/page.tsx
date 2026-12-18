"use client";
import { useState } from "react";
import { Choice, Icon, Star } from "../_arcade/ui";
import { useGoals } from "../_arcade/action";
import { Playground, Progress, shuffled, useDelay, useRound } from "../_arcade/play";
import "./pairs.css";

const names = [
  "Tiger",
  "Elephant",
  "Puppy",
  "Panda",
  "Pig",
  "Bear",
  "Frog",
  "Penguin",
  "Cat",
  "Lion",
  "Rabbit",
  "Fox",
  "Koala",
  "Chick",
  "Turtle",
  "Monkey",
];
// The illustrated ears and manes reach slightly beyond the grid in a few cells.
const crops = [
  "3% 3% 2% 2%",
  "3% 0 2% 0",
  "3% 0 1% 1%",
  "3% 1% 2% 2%",
  "1% 0 4% 1%",
  "2% 2% 4% 3%",
  "2% 0 6% 2%",
  "2% 1% 4% 1%",
  "1% 2% 2% 2%",
  "1% 0 0 0",
  "0 2% 1% 6.5%",
  "1% 1% 2% 1%",
  "5% 0 1% 1%",
  "5.5% 2% 1% 2%",
  "3% 1% 1% 1%",
  "2% 1% 1% 2%",
];
function Face({ animal }: { animal: string }) {
  if (animal === "Nellie") return <span className="face nellie" />;
  const i = names.indexOf(animal);
  return (
    <span
      className="face"
      style={{
        clipPath: "inset(" + crops[i] + " round 14%)",
        backgroundPosition: ((i % 4) * 100) / 3 + "% " + (Math.floor(i / 4) * 100) / 3 + "%",
      }}
    />
  );
}
export default function Pairs() {
  const round = useRound("animals");
  const { sound, playing } = round;
  const [size, setSize] = useState(2);
  const [deck, setDeck] = useState<string[]>([]);
  const [flips, setFlips] = useState<number[]>([]);
  const [matches, setMatches] = useState<string[]>([]);
  const [peek, setPeek] = useState(false);
  const [tries, setTries] = useState(0);
  const complete = matches.length === size;
  const resolving = flips.length === 2;
  const bits = useGoals("animals", matches.length > 0, matches.length >= 3, matches.length >= 4);
  function deal(count: number) {
    const set = ["Nellie", ...shuffled(names).slice(0, count - 1)];
    setSize(count);
    setDeck(shuffled([...set, ...set]));
    setFlips([]);
    setMatches([]);
    setTries(0);
    setPeek(false);
    round.begin();
    sound.speak("Find Nellie and match the pairs!");
  }
  function flip(index: number) {
    if (!playing || resolving || peek || flips.includes(index) || matches.includes(deck[index])) return;
    const animal = deck[index];
    setFlips([...flips, index]);
    if (flips.length === 0) {
      sound.chime(5);
      sound.speak(animal);
      return;
    }
    if (deck[flips[0]] === animal) {
      setMatches([...matches, animal]);
      sound.chime(5, 7, 8, 10);
      sound.speak(
        animal === "Nellie"
          ? "You found Nellie!"
          : "Two " +
              (animal === "Puppy" ? "puppies" : animal === "Fox" ? "foxes" : animal.toLowerCase() + "s") +
              "!",
      );
      setTries(0);
    } else {
      setTries(tries + 1);
      sound.chime(4);
      sound.speak(animal);
    }
  }
  useDelay(playing && resolving ? 1250 : null, () => {
    if (complete) round.finish("You found all the twins!");
    else setFlips([]);
  });
  useDelay(playing && peek ? 1600 : null, () => setPeek(false));
  const word = peek
    ? "Have a peek!"
    : resolving
      ? deck[flips[0]] === deck[flips[1]]
        ? deck[flips[0]] === "Nellie"
          ? "It’s Nellie!"
          : "Twins!"
        : "Try again!"
      : flips.length
        ? deck[flips[0]]
        : "Find the twins!";
  return (
    <Playground
      round={round}
      score={<Progress n={matches.length} total={size} />}
      bits={bits}
      start={() => deal(size)}
      result="All together!"
      detail={
        <div className="friends">
          {matches.map((animal) => (
            <Face key={animal} animal={animal} />
          ))}
        </div>
      }
      again={() => deal(size === 4 ? 4 : size + 1)}
      replay={size < 4 ? "Next level" : "Play again"}
      options={
        <Choice
          label="Pairs"
          value={size}
          onChange={setSize}
          options={[
            [2, "2 pairs"],
            [3, "3 pairs"],
            [4, "4 pairs"],
          ]}
        />
      }
    >
      <div className="pairHead">
        <button className="ask" onClick={() => sound.speak(word)}>
          <Icon name="sound" />
          {word}
        </button>
        <button
          className="peek"
          disabled={resolving || peek}
          onClick={() => {
            setPeek(true);
            sound.chime(5, 7);
            sound.speak("Take a peek!");
          }}
        >
          <svg
            width="30"
            height="25"
            viewBox="0 0 32 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            aria-hidden="true"
          >
            <path d="M2 12Q16-8 30 12Q16 32 2 12Z" />
            <circle cx="16" cy="12" r="4" />
          </svg>
          Peek
        </button>
      </div>
      <div className={"deck pairs" + size}>
        {deck.map((animal, i) => {
          const matched = matches.includes(animal);
          const up = peek || flips.includes(i) || matched;
          const hint = flips.length === 1 && tries >= 2 && i !== flips[0] && deck[flips[0]] === animal;
          return (
            <button
              key={i}
              className={"pair " + (up ? "up " : "") + (matched ? "matched " : "") + (hint ? "glow" : "")}
              aria-label={up ? animal + (matched ? ", paired" : "") : "Card " + (i + 1)}
              aria-pressed={up}
              onClick={() => flip(i)}
            >
              <span className="cardBack">
                <span>?</span>
              </span>
              <span className="cardFront">
                <Face animal={animal} />
                {matched && <Star />}
              </span>
            </button>
          );
        })}
      </div>
    </Playground>
  );
}
