"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useGoals } from "../_arcade/action";
import { Choice, Icon } from "../_arcade/ui";
import { Playground, Pop, Progress, shuffled, useDelay, useRound } from "../_arcade/play";
import {
  playerName,
  spellName,
  letters,
  pictures,
  phrase,
  readFound,
  soundClue,
  explorePhrase,
} from "./letters";
import "./letters.css";

type Mode = "name" | "find" | "small" | "sound" | "explore";
type Question = { target: string; options: string[] };
const inks = ["#ed3468", "#148bfd", "#9043e9", "#07ad80", "#fa7327"];
function makeQuiz(found: string[]): Question[] {
  // Prioritize unseen letters, then mix in familiar ones so each round has five.
  const pool = [...shuffled(letters.filter((l) => !found.includes(l))), ...shuffled(found)];
  return pool.slice(0, 5).map((target, i) => {
    const others = shuffled(letters.filter((l) => l !== target)).slice(0, i < 2 && found.length < 5 ? 1 : 2);
    return { target, options: shuffled([...others, target]) };
  });
}
function NameTiles({ count }: { count: number }) {
  return (
    <span className="nameTiles" aria-label={playerName.slice(0, count).split("").join(" ")}>
      {Array.from(playerName, (l, i) => (
        <span
          key={i}
          className={i === count ? "nextTile" : ""}
          style={i < count ? { backgroundColor: inks[i % inks.length], color: "white" } : undefined}
        >
          {l}
        </span>
      ))}
    </span>
  );
}

function Picture({ letter }: { letter: string }) {
  const art: Record<string, string> = { B: "bradley", N: "nellie", P: "pizza" };
  return art[letter] ? (
    <Image
      unoptimized
      src={"/arcade/" + art[letter] + ".webp"}
      width={110}
      height={110}
      alt={pictures[letter][0]}
    />
  ) : (
    <span aria-hidden="true">{pictures[letter][1]}</span>
  );
}

export default function Alphabet() {
  const round = useRound("alphabet");
  const { sound, playing } = round;
  const [mode, setMode] = useState<Mode>("name");
  const [quiz, setQuiz] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [found, setFound] = useState<string[]>([]);
  const [uncovered, setUncovered] = useState<string[]>([]);
  const [wrong, setWrong] = useState("");
  const [solved, setSolved] = useState(false);
  const [peek, setPeek] = useState(false);
  const [selected, setSelected] = useState("");
  const spelling = mode === "name";
  const explore = mode === "explore";
  const bits = useGoals("alphabet", found.length > 0, found.length >= 5, found.length === letters.length);
  useEffect(() => {
    const frame = requestAnimationFrame(() => setFound(readFound()));
    return () => cancelAnimationFrame(frame);
  }, []);
  const q = quiz[index];
  const target = q?.target ?? "A";
  const [word] = pictures[target];
  function cue(l: string) {
    if (mode === "sound") return soundClue(l);
    return "Find the letter " + l + "!";
  }
  function start() {
    const next = spelling ? spellName() : makeQuiz(found);
    setQuiz(next);
    setUncovered([]);
    setSelected("");
    setIndex(0);
    setWrong("");
    setSolved(false);
    setPeek(false);
    round.begin();
    sound.speak(
      spelling ? "Let’s spell Bradley! Find B!" : explore ? "Tap a letter to hear it!" : cue(next[0].target),
    );
  }
  function answer(l: string) {
    if (!playing || solved || !letters.includes(l)) return;
    if (explore) {
      if (!uncovered.includes(l)) {
        setUncovered([...uncovered, l]);
        setSelected(l);
        sound.chime(5, 7);
        sound.speak(explorePhrase(l));
        if (uncovered.length === 25) setSolved(true);
      }
      return;
    }
    if (!q.options.includes(l)) return;
    if (l !== target) {
      setWrong(l);
      setPeek(true);
      sound.chime(3);
      sound.speak("That’s " + l + ". Find " + target + "!");
      return;
    }
    const next = found.includes(l) ? found : [...found, l];
    setFound(next);
    try {
      localStorage.setItem("bradley-abc-found", next.join(""));
    } catch {}
    setWrong("");
    setSolved(true);
    sound.chime(5, 7, 8);
    sound.speak(phrase(l));
  }
  useDelay(playing && solved ? (explore ? 3400 : 1850) : null, () => {
    if (explore || index === quiz.length - 1) {
      round.finish(
        spelling
          ? "B, R, A, D, L, E, Y. Bradley! You spelled your name!"
          : explore
            ? "There you are, Bradley!"
            : "Five letters! Nice work!",
      );
      return;
    }
    setIndex(index + 1);
    setSolved(false);
    setPeek(false);
    sound.speak(cue(quiz[index + 1].target));
  });
  useDelay(playing && !solved && !explore && !peek ? 6500 : null, () => {
    setPeek(true);
    sound.speak(phrase(target));
  });
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (!e.repeat && !e.metaKey && !e.ctrlKey && !e.altKey && /^[a-z]$/i.test(e.key))
        answer(e.key.toUpperCase());
    }
    if (playing) window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const showLetter = mode !== "sound" || peek || solved;
  const reveal = explore || found.length === 26;
  return (
    <Playground
      round={round}
      score={
        spelling ? (
          <NameTiles count={index + Number(solved)} />
        ) : explore ? (
          uncovered.length + " / 26"
        ) : (
          <Progress n={index + Number(solved)} total={5} />
        )
      }
      bits={bits}
      start={start}
      result={spelling ? "That’s your name!" : reveal ? "There you are!" : "Five letters!"}
      detail={
        spelling ? (
          <div className="namePrize">
            <Image unoptimized src="/arcade/bradley.webp" width={110} height={110} alt="Bradley" />
            <NameTiles count={playerName.length} />
          </div>
        ) : reveal ? (
          <Image className="secret" unoptimized src="/bradley.jpg" width={230} height={170} alt="Bradley" />
        ) : (
          found.length + " of 26 letters found"
        )
      }
      hint={
        spelling
          ? "Pop the letters in your name, Bradley!"
          : explore
            ? "Tap all the letters to uncover a secret photo."
            : mode === "sound"
              ? "Listen to a word and find its letter."
              : mode === "small"
                ? "Match a big letter to its little letter."
                : undefined
      }
      record={found.length + " of 26 letters found"}
      options={
        <Choice<Mode>
          label="How to play"
          value={mode}
          options={[
            ["name", "My name"],
            ["find", "Find it"],
            ["small", "Little letters"],
            ["sound", "Word sounds"],
            ["explore", "Explore A–Z"],
          ]}
          onChange={setMode}
        />
      }
    >
      {explore ? (
        <div className="explore">
          <button
            className="ask"
            onClick={() => sound.speak(selected ? explorePhrase(selected) : "Tap any letter!")}
          >
            <Icon name="sound" />
            {selected ? (
              <>
                <Picture letter={selected} />
                {selected} {selected.toLowerCase()} • {pictures[selected][0]}
              </>
            ) : (
              "Pick a letter!"
            )}
          </button>
          <div className="letterWall">
            {letters.map((l, i) => (
              <button
                key={l}
                aria-label={l}
                disabled={uncovered.includes(l)}
                style={{ background: inks[i % 5] }}
                onClick={() => answer(l)}
              >
                {l}
                <small>{l.toLowerCase()}</small>
              </button>
            ))}
          </div>
        </div>
      ) : (
        q && (
          <>
            <button
              className="ask"
              aria-label="Hear the letter"
              onClick={() => sound.speak(solved ? phrase(target) : cue(target))}
            >
              <Icon name="sound" />
              <Picture letter={target} />
              <span>
                {showLetter ? (
                  <>
                    <b>{target}</b> {target.toLowerCase()}
                  </>
                ) : target === "X" ? (
                  "Last letter?"
                ) : (
                  "First letter?"
                )}
                <small>{word}</small>
              </span>
            </button>
            <div className="bubbles" key={index}>
              {q.options.map((l, i) => (
                <div key={l} className="orbWrap">
                  <button
                    aria-label={"Letter " + l}
                    onClick={() => answer(l)}
                    style={{ "--bubble": inks[(i + index) % 5] } as React.CSSProperties}
                    className={
                      "bubble " +
                      (l === wrong
                        ? "dim"
                        : l === target && solved
                          ? "popped"
                          : l === target && peek
                            ? "glow"
                            : "")
                    }
                  >
                    {mode === "small" ? l.toLowerCase() : l}
                  </button>
                  {l === target && solved && <Pop>{target}</Pop>}
                </div>
              ))}
            </div>
          </>
        )
      )}
    </Playground>
  );
}
