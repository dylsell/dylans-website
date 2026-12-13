"use client";

import Image from "next/image";
import { useState } from "react";

type TalkVideoProps = {
  id: string;
  title: string;
  poster?: string;
};

// Keep the recording a normal link without JS. Only load YouTube on request.
export default function TalkVideo({ id, title, poster }: TalkVideoProps) {
  const [playing, setPlaying] = useState(false);

  if (playing) {
    return (
      <iframe
        className="mb-6 aspect-video w-full border border-line bg-ink-2"
        src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1`}
        title={title}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    );
  }

  return (
    <a
      className="group relative isolate mb-6 flex aspect-video w-full flex-col items-center justify-center gap-5 overflow-hidden border border-line bg-ink-2 text-center"
      href={`https://www.youtube.com/watch?v=${id}`}
      aria-label={`Play ${title}`}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        setPlaying(true);
      }}
    >
      {poster ? (
        <Image
          src={poster}
          alt=""
          fill
          sizes="(min-width: 848px) 768px, 95vw"
          className="-z-10 object-cover object-top brightness-75"
        />
      ) : (
        <span className="max-w-[85%] font-display text-3xl sm:text-6xl">{title}</span>
      )}
      <span className="grid size-14 place-items-center rounded-full bg-amber text-ink shadow-lg transition-colors group-hover:bg-amber-bright sm:size-20">
        <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="currentColor">
          <path d="M6 3.5v17L21 12z" />
        </svg>
      </span>
    </a>
  );
}
