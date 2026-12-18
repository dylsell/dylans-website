"use client";

import ExternalArrow from "@/app/components/ExternalArrow";
import { useState } from "react";

// The first twelve demos are on HubSpot Video. Later updates link to YouTube.
const updates = [
  [
    "Apr 24",
    "The first weekly update",
    "chatspot-weekly-update-1",
    "112565410394",
  ],
  [
    "May 01",
    "Favorites and funding data",
    "chatspot-youve-changed",
    "113783384903",
  ],
  [
    "May 08",
    "Faster replies with GPT-3.5",
    "faster-in-more-ways-than-one",
    "114721754925",
  ],
  [
    "May 15",
    "Company and keyword research",
    "3-new-prompts-that-help-you-research",
    "115618049835",
  ],
  [
    "May 22",
    "The ChatGPT plugin",
    "try-saying-chatspot-chatgpt-plugin-5-times-fast",
    "116668828575",
  ],
  [
    "Jun 05",
    "A searchable template library",
    "more-than-a-fresh-coat-of-paint",
    "118843346592",
  ],
  [
    "Jun 12",
    "Four ways to find prospects",
    "prospect-smarter-not-harder",
    "119865654585",
  ],
  [
    "Jun 20",
    "Competitive research",
    "your-new-competitive-advantage",
    "121476618383",
  ],
  [
    "Jun 28",
    "CRM prompts return",
    "the-return-of-hubspot-prompts",
    "122642149549",
  ],
  [
    "Jul 12",
    "Teaching ChatSpot your style",
    "now-its-personal-chatspots-biggest-leap-yet",
    "124370457702",
  ],
  [
    "Jul 19",
    "Questions about your CRM",
    "effortless-insights-within-reach",
    "125495344456",
  ],
  [
    "Jul 26",
    "Images sized for social",
    "thanks-elon.-now-this-update-is-out-of-date",
    "127079236907",
  ],
  [
    "Aug 02",
    "Company news subscriptions",
    "start-spreading-the-news",
    "3ZXi4Uc-EK0",
  ],
  ["Aug 09", "Summarizing CRM records", "summary", "nH9DQBGn7i0"],
  ["Aug 16", "A closer link to HubSpot", "love-at-first-sight", "RT49gsa5YoE"],
  ["Aug 23", "Talking to business data", "talk-to-your-data", "QgcDYearG78"],
  [
    "Aug 30",
    "The five favorite prompts",
    "your-favorite-prompts",
    "xv2rnrjhGMY",
  ],
  [
    "Sep 18",
    "Meet ChatSpot at INBOUND",
    "meet-chatspot-inbound-2023-recap",
    "hT4NvY1vbK0",
  ],
  ["Oct 05", "Ask HubSpot Academy", "expert-business-education", "WIqbcC2CavM"],
];

export default function ChatSpotArchive() {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <section id="updates" className="scroll-mt-24 border-t border-line pt-10">
      <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-amber">
        April – October 2023
      </p>
      <h2 className="mb-3 font-display text-4xl sm:text-5xl">
        The ChatSpot video diary
      </h2>
      <p className="mb-7 max-w-prose leading-relaxed text-muted">
        On April 24, I said I’d post a ChatSpot update every Monday.
        I held up my end of the bargain for a while. (You’ll notice a
        few Wednesdays.) Here are all {updates.length} posts and demos.
      </p>
      {updates.map(([date, title, slug, video]) => {
        const expanded = open === slug;
        const source = /^\d+$/.test(video)
          ? "https://play.hubspotvideo.com/v/23875791/id/" + video
          : "https://www.youtube-nocookie.com/embed/" + video;
        return (
          <div key={slug} className="border-t border-line">
            <div className="flex items-center gap-4">
              <button
                type="button"
                className="group flex flex-1 cursor-pointer items-center gap-3 py-4 text-left text-sm hover:text-amber sm:gap-6 sm:text-base"
                aria-controls={slug}
                aria-expanded={expanded}
                onClick={() => setOpen(expanded ? null : slug)}
              >
                <span className="shrink-0 font-mono text-xs text-muted">
                  {date}
                </span>
                <span className="text-amber" aria-hidden="true">
                  {expanded ? "−" : "▷"}
                </span>
                <span>
                  <span className="sr-only">
                    {expanded ? "Close video " : "Watch video "}
                  </span>
                  {title}
                </span>
              </button>
              <a
                className="py-3 font-mono text-xs text-amber hover:underline"
                href={"https://blog.chatspot.ai/" + slug}
              >
                Post<span className="sr-only"> about {title}</span> <ExternalArrow />
              </a>
            </div>
            <div id={slug} hidden={!expanded}>
              {expanded && (
                <iframe
                  className="mb-6 aspect-video w-full bg-ink-2"
                  src={source}
                  title={title}
                  referrerPolicy="origin"
                  allow="fullscreen; picture-in-picture; encrypted-media"
                  allowFullScreen
                />
              )}
            </div>
          </div>
        );
      })}
      <p className="mt-8 text-sm leading-relaxed text-muted">
        The updates continued with{" "}
        <a
          className="text-amber hover:underline"
          href="https://blog.chatspot.ai/your-swiss-army-knife-for-blogging-success"
        >
          Devyn on blogging
        </a>
        ,{" "}
        <a
          className="text-amber hover:underline"
          href="https://blog.chatspot.ai/weve-been-listening"
        >
          Kian on customer feedback
        </a>{" "}
        and{" "}
        <a
          className="text-amber hover:underline"
          href="https://blog.chatspot.ai/chatspot-is-moving-into-hubspot"
        >
          Adam Stevenson on the move into HubSpot
        </a>
        .
      </p>
    </section>
  );
}
