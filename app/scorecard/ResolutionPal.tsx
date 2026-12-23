"use client";

import Image from "next/image";
import { useState } from "react";

const history = [
  {
    date: "Dec ’24",
    when: "December 10, 2024",
    title: "My first hundred hours",
    copy: "I built the first version with Cursor on parental leave. In the launch demo I picked better sleep as my resolution. With a newborn in the house, that was ambitious.",
    source: "Original LinkedIn demo · 4:07",
    href: "https://www.linkedin.com/posts/dylsell_i-have-always-loved-new-years-resolutions-activity-7272330156088688640-GrD2",
    film: true,
  },
  {
    date: "Apr ’25",
    when: "April 4, 2025",
    title: "What a visitor actually saw",
    copy: "The Internet Archive caught the original site. I’d taken out “How It Works.” You still had to go through the entire interview to find out what a plan looked like.",
    img: "wayback",
    alt: "The red 2025 ResolutionPal site with a single Create Your New Year’s Resolution button.",
    source: "Wayback capture",
    note: "Restored with the original stylesheet and logo.",
    href: "https://web.archive.org/web/20250404093156/https://resolutionpal.com/",
  },
  {
    date: "Feb ’26",
    when: "February 20, 2026",
    title: "Two prompts. One loose end.",
    copy: "I posted about the rebuild. Then people tried it. I’d left the domain pointing at the old, broken version.",
    source: "LinkedIn post and correction",
    href: "https://www.linkedin.com/posts/dylsell_resolutionpal-your-ai-resolution-guide-activity-7430619103037386752-3Spk",
    quote: true,
  },
  {
    date: "Nov ’26",
    when: "November 1, 2026",
    title: "The plan came first",
    copy: "This time you could see an example before answering a single question. Want to read more? Pick a book, find a place to leave it, read for ten minutes three times. That’s a 45-minute first week.",
    img: "november",
    alt: "A cream page with the example reading plan on a sheet of paper, displayed next to Make my plan.",
    source: "November release",
    note: "Rendered from the release code.",
    href: "https://github.com/dylsell/resolutionpal/blob/6f938ed4079aff2ab4431bad0bf5408996657da9/docs/verification.md",
  },
  {
    date: "Dec ’26",
    when: "December 23, 2026",
    title: "What if dinner runs late?",
    copy: "The 2027 planner asks follow-up questions and gives you a fallback for busy days. For the reading goal, it’s one paragraph. Leave the book open to the next one.",
    img: "december",
    alt: "The 2027 planner opens with a mountain illustration, an AI interview and six illustrated starting points.",
    source: "December build",
    note: "Rendered from the December 23 code.",
    href: "https://github.com/dylsell/resolutionpal/tree/21a98885be48d87a5601cad90cc53dc7f087501c",
  },
];

export function ResolutionPal({ page = false }: { page?: boolean }) {
  const [index, select] = useState(0);
  const item = history[index];
  const Heading = page ? "h1" : "h2";
  return (
    <article className="essay resolution">
      <Heading>I rebuild the same app every year.</Heading>
      <p>
        I built Resolution Pal to help people stick to a New Year’s resolution.
        Now it’s also my annual test of AI coding tools. The one flaw in the
        experiment is that I get better at it too.
      </p>
      <div
        className="years"
        role="group"
        aria-label="Explore Resolution Pal by date"
      >
        {history.map(({ date, when }, i) => (
          <button
            key={date}
            aria-label={when}
            aria-pressed={i === index}
            onClick={() => select(i)}
          >
            {date}
          </button>
        ))}
      </div>
      <section
        aria-live="polite"
        aria-atomic="true"
        className="milestone"
        key={index}
      >
        <h3>{item.title}</h3>
        {item.film && (
          <video
            className="firstDemo"
            aria-label="26-second excerpt from my original launch demo"
            preload="none"
            poster="/resolution-pal/launch.jpg"
            src="/resolution-pal/launch.mp4"
            controls
            playsInline
          >
            <track
              kind="captions"
              srcLang="en"
              label="English"
              src="/resolution-pal/launch.vtt"
              default
            />
          </video>
        )}
        {item.img && (
          <a
            className="capture"
            href={"/resolution-pal/" + item.img + ".jpg"}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={"Open full-size image. " + item.alt}
          >
            <Image
              unoptimized
              src={"/resolution-pal/" + item.img + ".jpg"}
              alt={item.alt}
              width={1440}
              height={950}
            />
          </a>
        )}
        {item.quote && (
          <blockquote>
            “~14 months ago it took me ~100 hours to vibe code resolutionpal.com
            <br />
            <br />
            today, I two shot it.”
          </blockquote>
        )}
        <p>{item.copy}</p>
        <div className="citation">
          {item.film && "26-second excerpt. "}
          {item.note}{" "}
          <a
            className="textlink"
            target="_blank"
            rel="noopener noreferrer"
            href={item.href}
          >
            {item.source} ↗
          </a>
        </div>
      </section>
      <div className="progression">
        <a
          className="textlink"
          href="https://resolutionpal.com/"
          target="_blank"
          rel="noopener noreferrer"
        >
          Try Resolution Pal ↗
        </a>
        <button
          className="solid"
          onClick={() => select((index + 1) % history.length)}
        >
          {index === history.length - 1
            ? "Back to 2024"
            : "Next · " + history[index + 1].date + " →"}
        </button>
      </div>
    </article>
  );
}
