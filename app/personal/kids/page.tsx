"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { gameIds, games, home, readStars, starCount, type Stars } from "./_arcade/catalog";
import { Icon, Star, Rating, SoundButton } from "./_arcade/ui";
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
        book.current?.open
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
        <Link href="/personal" aria-label="Back to personal" className="orb">
          <Icon name="back" size={26} />
        </Link>
        <div className="tools">
          <button
            className="orb starBook"
            aria-label={"My stars, " + total + " of 24"}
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
        <h1 className="logo">
          <Star />
          <span>
            Bradley’s <b>Arcade</b>
          </span>
          <Star />
        </h1>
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
          className="shelf"
          onKeyDown={(event) => {
            const shelf = event.currentTarget;
            const cards = Array.from(shelf.querySelectorAll("a"));
            const columns = getComputedStyle(shelf).gridTemplateColumns.split(" ").length;
            const shift = (
              { ArrowRight: 1, ArrowLeft: -1, ArrowUp: -columns, ArrowDown: columns } as Record<
                string,
                number
              >
            )[event.key];
            if (shift) {
              event.preventDefault();
              cards[cards.indexOf(event.target as HTMLAnchorElement) + shift]?.focus();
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
              {total} / 24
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
