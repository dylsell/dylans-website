"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gameIds, games, home, maxStars, readStars, starCount, type Stars } from "./_arcade/catalog";
import { Icon, Star, Rating, SoundButton } from "./_arcade/ui";
import { Picnic } from "./_arcade/picnic";
import { useSound } from "./_arcade/sound";

const tabs = ["All", "Adventure", "Sports", "Learning"] as const;

export default function KidsHub() {
  const [filter, setFilter] = useState<(typeof tabs)[number]>("All");
  const [stars, setStars] = useState<Stars>({});
  const book = useRef<HTMLDialogElement>(null);
  const sound = useSound();
  useEffect(() => {
    const load = () => setStars(readStars());
    const frame = requestAnimationFrame(load);
    window.addEventListener("pageshow", load);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pageshow", load);
    };
  }, []);
  useEffect(() => {
    function startNavigation(e: KeyboardEvent) {
      if (
        e.target !== document.body ||
        !e.key.startsWith("Arrow") ||
        e.altKey ||
        e.metaKey ||
        e.ctrlKey ||
        document.querySelector("dialog[open]")
      )
        return;
      e.preventDefault();
      document.querySelector<HTMLAnchorElement>(".shelf a")?.focus();
    }
    window.addEventListener("keydown", startNavigation);
    return () => window.removeEventListener("keydown", startNavigation);
  }, []);
  const total = gameIds.reduce((sum, id) => sum + starCount(stars[id]), 0);
  return (
    <main className="hub">
      <div className="sparkles" aria-hidden="true">
        {Array.from({ length: 40 }, (_, i) => (
          <i
            key={i}
            style={{
              top: ((i * 31) % 97) + "%",
              left: ((i * 57) % 100) + "%",
              animationDelay: -i * 0.7 + "s",
              width: 4 + (i % 4) * 2 + "px",
            }}
          />
        ))}
      </div>
      <header className="bar">
        <div className="tools">
          <Link href="/personal" aria-label="Back to personal" className="orb">
            <Icon name="back" size={26} />
          </Link>
          <Picnic stars={stars} sound={sound} />
        </div>
        <div className="tools">
          <button
            className="orb starBook"
            aria-label={"My stars, " + total + " of " + maxStars}
            onClick={() => {
              sound.chime(5, 7, 8);
              book.current?.showModal();
            }}
          >
            <Star />
            {total}
          </button>
          <SoundButton sound={sound} />
        </div>
      </header>
      <section className="selection">
        <div className="masthead">
          <button
            className="buddy"
            aria-label="Hello, Bradley!"
            onClick={() => {
              sound.chime(3, 5, 7, 8);
              sound.speak("Hi Bradley! Which game should we play today?");
            }}
          >
            <Image unoptimized priority src="/arcade/bradley.webp" alt="" width={108} height={108} />
            <Star />
          </button>
          <h1 className="logo">
            <span>
              Bradley’s <b>Arcade</b>
            </span>
          </h1>
          <button
            className="buddy"
            aria-label="Say hi to Nellie"
            onClick={() => {
              sound.chime(7, 5, 8);
              sound.speak("Woof, woof! It’s Nellie! Let’s go play mini golf!");
            }}
          >
            <Image unoptimized priority src="/arcade/nellie.webp" alt="" width={108} height={108} />
            <Star />
          </button>
        </div>
        <nav className="filters" aria-label="Game types">
          {tabs.map((tab) => (
            <button
              key={tab}
              aria-pressed={filter === tab}
              onClick={() => {
                setFilter(tab);
                sound.chime(5 + tabs.indexOf(tab));
              }}
            >
              <Icon name={tab} size={21} />
              {tab === "All" ? "All games" : tab}
            </button>
          ))}
        </nav>
        <div
          className={"shelf" + (filter === "All" ? " allGames" : "")}
          onKeyDown={(event) => {
            const shelf = event.currentTarget;
            const cards = Array.from(shelf.querySelectorAll("a"));
            const columns = getComputedStyle(shelf).gridTemplateColumns.split(" ").length;
            const index = cards.indexOf(event.target as HTMLAnchorElement);
            const shift = (
              { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -columns, ArrowDown: columns } as Record<
                string,
                number
              >
            )[event.key];
            if (shift) {
              event.preventDefault();
              let next = index + shift;
              // The two featured covers each sit above a pair of games.
              if (columns === 4 && filter === "All") {
                if (event.key === "ArrowDown" && index < 2) next = 2 + index * 2;
                if (event.key === "ArrowUp" && index >= 2 && index < 6) next = Math.floor((index - 2) / 2);
              }
              cards[next]?.focus();
            }
          }}
        >
          {gameIds
            .filter((id) => filter === "All" || games[id].type === filter)
            .map((id) => {
              const game = games[id];
              return (
                <Link
                  key={id}
                  href={home + "/" + id}
                  className="cover"
                  style={{ "--accent": game.color } as CSSProperties}
                  onClick={() => sound.chime(5, 8)}
                  onFocus={(event) => {
                    if (event.currentTarget.matches(":focus-visible")) sound.speak(game.title);
                  }}
                >
                  <div className="coverArt">
                    <Image
                      unoptimized
                      alt=""
                      src={"/arcade/" + id + ".webp"}
                      fill
                      priority
                      sizes="(max-width:760px) 50vw, 300px"
                    />
                    {!!stars[id] && <Rating bits={stars[id]} />}
                  </div>
                  <div className="caption">
                    {game.title}
                    <span>
                      <Icon name="play" size={20} />
                    </span>
                  </div>
                </Link>
              );
            })}
        </div>
      </section>
      <dialog
        className="book"
        ref={book}
        onClick={(e) => {
          if (e.currentTarget === e.target) book.current?.close();
        }}
      >
        <div>
          <div className="bar">
            <h2>My stars</h2>
            <span>
              <Star />
              {total} / {maxStars}
            </span>
            <button className="orb" aria-label="Close" onClick={() => book.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          <div className="stamps">
            {gameIds.map((id) => (
              <Link key={id} href={home + "/" + id}>
                <Image unoptimized src={"/arcade/" + id + ".webp"} width={92} height={82} alt="" />
                <div>
                  <h3>{games[id].title}</h3>
                  {games[id].goals.map((goal, i) => (
                    <div key={goal}>
                      <Star lit={!!((stars[id] ?? 0) & (1 << i))} />
                      {goal}
                    </div>
                  ))}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </dialog>
    </main>
  );
}
