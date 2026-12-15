"use client";

import ExternalArrow from "@/app/components/ExternalArrow";
import { useRef, useState } from "react";
import type { Launch } from "./launches";

export default function Film({ launch }: { launch: Launch }) {
  const player = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const [unavailable, setUnavailable] = useState(false);
  const base = "/work/" + launch.slug;

  function play() {
    const video = player.current;
    if (!video) return;
    setStarted(true);
    video.controls = true;
    video.focus();
    // Leave native controls available if the browser declines playback.
    video.play().catch(() => video.focus());
  }

  if (unavailable) {
    return (
      <a
        className="flex aspect-video items-center justify-center bg-ink-2 text-amber hover:underline"
        href={
          "https://www.youtube.com/watch?v=" +
          (launch.talk ?? "Yu_lOIo6HmY&t=2171s")
        }
      >
        Watch {launch.title} on YouTube <ExternalArrow />
      </a>
    );
  }

  return (
    <div className="relative aspect-video overflow-hidden bg-ink-2 ring-1 ring-paper/15">
      <video
        ref={player}
        className="h-full w-full"
        aria-label={launch.title + " · " + launch.caption}
        poster={base + ".jpg"}
        src={base + ".mp4"}
        playsInline
        preload="none"
        controls={started}
        onPlay={() => setStarted(true)}
        onError={() => setUnavailable(true)}
        onEnded={() => {
          setStarted(false);
          player.current?.load();
        }}
      >
        <track
          kind="captions"
          src={base + ".vtt"}
          srcLang="en"
          label="English"
        />
      </video>
      <noscript>
        <a
          href={base + ".mp4"}
          className="absolute inset-0 z-10 flex items-center justify-center bg-ink/70 text-paper"
        >
          Play {launch.title} →
        </a>
      </noscript>
      {!started && (
        <button
          type="button"
          onClick={play}
          aria-label={"Play " + launch.title + " · " + launch.duration}
          className={`group absolute inset-0 flex cursor-pointer items-end bg-linear-to-t from-black/30 to-transparent to-35% p-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-amber sm:p-4 ${launch.talk ? "justify-end" : "justify-center"}`}
        >
          <span className="flex items-center gap-2 rounded-full bg-ink/90 px-4 py-2.5 font-mono text-xs text-paper ring-1 ring-paper/25 transition-colors group-hover:bg-amber group-hover:text-ink">
            <svg
              viewBox="0 0 12 14"
              width="11"
              height="13"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M1 1v12L11 7z" />
            </svg>
            {launch.duration}
          </span>
        </button>
      )}
    </div>
  );
}
