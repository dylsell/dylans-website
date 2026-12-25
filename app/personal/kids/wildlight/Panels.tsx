import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  count,
  habitat,
  islands,
  keeper,
  level,
  moves,
  number,
  path,
  size,
  team,
  unlocked,
  type Journey,
} from "./game";
import { species } from "./species";
import { Glyph, Sprite, Type } from "./Art";
import { Icon, type Sound } from "../_arcade/ui";
import css from "./game.module.css";

export function Panel({ title, close, children }: { title: string; close: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      className={css.panel}
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div>
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export function MapPanel({ j, pick, close }: { j: Journey; pick: (i: number) => void; close: () => void }) {
  return (
    <Panel title="Island map" close={close}>
      <div className={css.map}>
        {islands.map((name, i) => {
          const open = unlocked(j, i);
          return (
            <button key={i} disabled={!open} onClick={() => pick(i)} aria-current={j.island === i}>
              <span style={{ backgroundImage: `url(${path}stage-${i}.webp)` }} />
              <div>
                {name}
                <small>
                  {open
                    ? (j.island === i ? "Here · " : "") + count(j, i) + " / " + size
                    : "Catch the " + islands[i - 1] + " keeper"}
                </small>
              </div>
              {open ? (
                keeper(i) in j.wins ? (
                  <Glyph name="star" />
                ) : (
                  <Glyph name="play" />
                )
              ) : (
                <Glyph name="lock" />
              )}
            </button>
          );
        })}
      </div>
    </Panel>
  );
}

export function Guide({ j, close, pick }: { j: Journey; close: () => void; pick: (i: number) => void }) {
  const [page, turn] = useState(j.island);
  const [selected, view] = useState<number | null>(null);
  const id = selected ?? j.partner;
  const friend = species[id];
  const move = moves[friend.element];
  return (
    <Panel title={`Field guide · ${team(j).length} / 150`} close={close}>
      {selected !== null ? (
        <div className={css.details}>
          <Sprite id={id} />
          <h3>
            #{number(id)} {friend.name}
          </h3>
          {id in j.wins ? (
            <>
              <div>
                <Type element={friend.element} /> Lv. {level(id, j.wins[id])}
              </div>
              <p>
                {move.name} is strong against {move.beats}.
              </p>
              <button className={css.yellow} disabled={id === j.partner} onClick={() => pick(id)}>
                {id === j.partner ? "Your partner" : "Choose as partner"}
              </button>
            </>
          ) : (
            <p>Find this friend in {islands[habitat(id)]}.</p>
          )}
          <button className={css.link} onClick={() => view(null)}>
            Back to guide
          </button>
        </div>
      ) : (
        <>
          <div className={css.pager}>
            <button
              aria-label="Previous island"
              onClick={() => turn((page + islands.length - 1) % islands.length)}
            >
              <Icon name="back" />
            </button>
            <span>
              {islands[page]} · {count(j, page)} / {size}
            </span>
            <button aria-label="Next island" onClick={() => turn((page + 1) % islands.length)}>
              <Icon name="back" />
            </button>
          </div>
          <div className={css.grid} key={page}>
            {Array.from({ length: size }, (_, i) => {
              const id = i + page * size,
                known = id in j.wins;
              return (
                <button
                  key={id}
                  aria-label={number(id) + (known ? " " + species[id].name : " unknown")}
                  data-known={known}
                  aria-pressed={id === j.partner}
                  onClick={() => view(id)}
                >
                  <Sprite id={id} lazy />
                  <small>{number(id)}</small>
                </button>
              );
            })}
          </div>
        </>
      )}
    </Panel>
  );
}

export function Help({ sound, close, saved }: { sound: Sound; close: () => void; saved: boolean }) {
  return (
    <Panel title="How to play" close={close}>
      <div className={css.help}>
        <p>
          <Glyph name="map" />
          Tap to walk or use the arrow keys. Tap a creature to battle. Whistle to call new ones.
        </p>
        <p>
          <Glyph name="swords" />
          Strike to charge a special move. Use a berry to heal once per battle.
        </p>
        <p>
          <Glyph name="star" />
          At half health, catch your new friend with a star. Pick a partner in the field guide.
        </p>
        <p>
          <Glyph name="crown" />
          Find four friends to meet the keeper. Block its big hits with Guard. Catch it to open the next
          island.
        </p>
        <p>
          {saved
            ? "Your journey saves in this browser."
            : "Saving is unavailable. Keep this tab open to play."}
        </p>
        <button className={css.yellow} onClick={() => sound.toggleMusic()} aria-pressed={sound.music}>
          <Icon name="music" /> Music {sound.music ? "on" : "off"}
        </button>
      </div>
    </Panel>
  );
}
