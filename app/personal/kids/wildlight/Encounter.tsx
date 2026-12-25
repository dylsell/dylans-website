import { useEffect, useState } from "react";
import {
  type Journey,
  type Attack,
  type Battle,
  level,
  meet,
  moves,
  ready,
  damage,
  attack,
  counter,
  canGuard,
  guard,
  heal,
  isKeeper,
  path,
} from "./game";
import { species } from "./species";
import { Glyph, Sprite, Type } from "./Art";
import type { Sound } from "../_arcade/ui";
import css from "./game.module.css";

function Meter({ id, lv, hp, max }: { id: number; lv: number; hp: number; max: number }) {
  const percent = (hp / max) * 100;
  return (
    <div className={css.meter}>
      <div>
        <strong>{species[id].name}</strong> Lv. {lv}
      </div>
      <div
        className={css.track}
        role="meter"
        aria-label={species[id].name + " health"}
        aria-valuenow={hp}
        aria-valuemin={0}
        aria-valuemax={max}
      >
        <div
          style={{
            width: percent + "%",
            background: percent > 50 ? "#41c968" : percent > 20 ? "#ffb522" : "#ff6745",
          }}
        />
      </div>
      <div>
        <Type element={species[id].element} />
        <span>
          {hp} / {max} HP
        </span>
      </div>
    </div>
  );
}

type Phase = "idle" | "hit" | "reply" | "healing" | "guard" | "catch";
export default function Encounter({
  j,
  id,
  sound,
  onCatch,
  onLeave,
}: {
  j: Journey;
  id: number;
  sound: Sound;
  onCatch: (b: Battle) => void;
  onLeave: () => void;
}) {
  const [b, set] = useState(() => meet(j, id));
  const [phase, play] = useState<Phase>("idle");
  const [line, say] = useState(isKeeper(id) ? "A keeper appeared!" : "Try a strike!");
  const { chime, speak } = sound;
  const wild = species[id],
    friend = species[b.friend];
  const charged = moves[friend.element];
  const busy = phase !== "idle";
  const tired = b.hp === 0;
  const canCatch = ready(b);
  const warning = !busy && canGuard(b);
  const lv = level(j.partner, j.wins[j.partner]);
  function fight(kind: Attack) {
    if (busy || canCatch) return;
    const next = attack(b, kind);
    set(next);
    say(
      (kind === "burst" && charged.beats === wild.element ? "Super hit! " : "Hit! ") +
        (b.wildHp - next.wildHp) +
        " damage",
    );
    play("hit");
    chime(3, kind === "burst" ? 9 : 6);
  }
  useEffect(() => {
    if (phase === "idle") return;
    const timer = window.setTimeout(
      () => {
        if (phase === "catch") {
          onCatch(b);
          return;
        }
        if (phase === "hit") {
          if (ready(b)) {
            chime(6, 8);
            speak("Now throw a star!");
            say("Throw a star!");
          } else {
            const next = counter(b);
            set(next);
            chime(4, 2);
            say(wild.name + " hits back for " + (b.hp - next.hp) + "!");
            play("reply");
            return;
          }
        }
        if (phase === "reply" && canGuard(b)) {
          chime(4, 1);
          speak("Big hit coming! Tap Guard!");
        }
        if (phase === "reply" || phase === "guard") {
          say(
            b.hp <= 0
              ? friend.name + " needs a rest."
              : b.hp < b.max / 2 && b.berry
                ? "Try a berry!"
                : b.charged
                  ? charged.name + " is ready!"
                  : "Your turn!",
          );
        }
        if (phase === "healing") say("Your turn!");
        play("idle");
      },
      phase === "catch" ? 970 : phase === "reply" ? 720 : 550,
    );
    return () => window.clearTimeout(timer);
  }, [phase, b, onCatch, speak, chime, charged, friend, wild]);

  return (
    <div className={css.encounter} data-phase={phase}>
      <div className={css.stage} style={{ backgroundImage: `url(${path}stage-${j.island}.webp)` }}>
        <div className={css.theirs}>
          <Meter id={id} lv={level(id)} hp={b.wildHp} max={b.wildMax} />
        </div>
        <div className={css.ours}>
          <Meter id={j.partner} lv={lv} hp={b.hp} max={b.max} />
        </div>
        <div className={css.wild}>
          {warning ? (
            <span className={css.alert} aria-hidden="true">
              !
            </span>
          ) : (
            isKeeper(id) && (
              <span className={css.crown}>
                <Glyph name="crown" />
              </span>
            )
          )}
          <Sprite id={id} />
        </div>
        <div className={css.ally}>
          <Sprite id={j.partner} />
          {phase === "guard" && (
            <span className={css.block}>
              <Glyph name="shield" />
            </span>
          )}
        </div>
        {phase === "catch" && (
          <div className={css.throw}>
            <Glyph name="star" />
          </div>
        )}
        {phase === "hit" && !b.charged && (
          <div className={css.burst} style={{ color: charged.ink }}>
            {[0, 1, 2, 3, 4].map((i) => (
              <span key={i} style={{ animationDelay: i * 35 + "ms" }}>
                <Glyph name={friend.element} />
              </span>
            ))}
          </div>
        )}
        {phase === "hit" && (
          <div className={css.flash}>
            <Glyph name="glint" />
          </div>
        )}
        {phase === "healing" && (
          <div className={css.heal}>
            <Glyph name="heart" />
          </div>
        )}
      </div>
      <div className={css.commands}>
        <div role="status" className={warning ? css.warning : undefined}>
          {warning ? "Big hit coming! Guard or attack?" : line}
        </div>
        {tired && !busy ? (
          <div className={css.moves}>
            <button
              onClick={() => {
                set(meet(j, id));
                say("Try a strike!");
                chime(4, 6);
              }}
            >
              Try again
            </button>
            <button onClick={onLeave}>Explore</button>
          </div>
        ) : (
          <div className={css.moves}>
            <button className={css.strike} disabled={busy || canCatch} onClick={() => fight("strike")}>
              <Glyph name="swords" />
              <span>
                Strike<small>{damage(b, "strike")} power</small>
              </span>
            </button>
            <button
              style={{ backgroundColor: charged.ink }}
              disabled={busy || !b.charged || canCatch}
              onClick={() => fight("burst")}
            >
              <Glyph name={friend.element} />
              <span>
                {charged.name}
                <small>{b.charged ? damage(b, "burst") + " power" : "Strike first"}</small>
              </span>
            </button>
            <button
              className={css.berry}
              disabled={busy || b.hp === b.max || !b.berry || canCatch}
              onClick={() => {
                set(heal(b));
                play("healing");
                chime(4, 6, 8);
                say("Full health!");
              }}
            >
              <Glyph name="heart" />
              <span>
                Berry<small>{b.berry ? "Heal up" : "Used"}</small>
              </span>
            </button>
            {warning ? (
              <button
                className={css.guard}
                onClick={() => {
                  set(guard(b));
                  play("guard");
                  say("Blocked!");
                  chime(2, 5, 8);
                }}
              >
                <Glyph name="shield" />
                <span>
                  Guard<small>Block hit</small>
                </span>
              </button>
            ) : (
              <button
                className={css.yellow}
                disabled={busy || !canCatch}
                onClick={() => {
                  chime(4, 7, 8, 10);
                  play("catch");
                  say("Go, star!");
                }}
              >
                <Glyph name="star" />
                <span>
                  Catch<small>{canCatch ? "Ready!" : "Half HP"}</small>
                </span>
              </button>
            )}
          </div>
        )}
      </div>
      <button className={css.run} disabled={busy} onClick={onLeave}>
        Run
      </button>
    </div>
  );
}
