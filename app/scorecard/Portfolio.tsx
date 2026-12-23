"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SixSeats } from "./SixSeats";
import { Ticket } from "./Ink";
import { Story, work, type Project } from "./Stories";

function Sheet({
  item,
  close,
}: {
  item: Project | "seats";
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const isGame = item === "seats";
  const title = isGame ? "Section 11 · Row A" : item.label;
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
  }, []);
  return (
    <dialog
      id={isGame ? "games" : "story"}
      ref={ref}
      aria-label={isGame ? "Six seats" : item.title}
      onClose={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className="bar dhead">
        {isGame ? (
          <span>{title}</span>
        ) : (
          <a className="storyLink" href={"/work/" + item.slug}>
            {title} <span aria-hidden="true">↗</span>
          </a>
        )}
        <button
          className="close"
          aria-label="Close"
          onClick={() => ref.current?.close()}
        >
          ×
        </button>
      </div>
      <div className="body">
        {isGame ? <SixSeats /> : <Story project={item} />}
      </div>
    </dialog>
  );
}

export function Portfolio({ intro }: { intro: ReactNode }) {
  const [item, open] = useState<Project | "seats" | null>(null);
  return (
    <>
      <section className="intro">
        {intro}
        <button
          className="stub"
          aria-haspopup="dialog"
          onClick={() => open("seats")}
          aria-label="Play Six seats, a baseball ticket puzzle"
        >
          <Ticket />
          <span className="prompt">
            <svg aria-hidden="true" viewBox="0 0 54 30">
              <path d="M51 24Q24 30 6 7M5 18Q5 13 4 4Q11 6 18 5" />
            </svg>
            Try the puzzle
          </span>
        </button>
      </section>
      <section id="work">
        <div className="bar sectionhead">
          <h2>Selected work</h2>
          <Link href="/work/product-launch-talks">
            All talks &amp; demos <span className="ext">→</span>
          </Link>
        </div>
        {work.map((project, i) => (
          <a
            key={project.slug}
            className="piece"
            href={"/work/" + project.slug}
            aria-haspopup="dialog"
            onClick={(e) => {
              if (e.metaKey || e.shiftKey || e.ctrlKey || e.altKey) return;
              e.preventDefault();
              open(project);
            }}
          >
            <span className="number" aria-hidden="true">
              0{i + 1}
            </span>
            <project.Icon />
            <span className="q">{project.title}</span>
            <span className="where">{project.label}</span>
            <span className="open" aria-hidden="true">
              →
            </span>
          </a>
        ))}
      </section>
      {item && <Sheet item={item} close={() => open(null)} />}
    </>
  );
}
