import Link from "next/link";
import { useState, useRef } from "react";
import { ResolutionPal } from "./ResolutionPal";
import { launches, type Launch } from "@/app/work/launches";
import { demo, launch, results } from "@/app/work/samsara/sources";
import { Gift, Book, House, Wave, Timer } from "./Ink";

export const work = [
  {
    title: "My agent took notes. Theirs sent a gift.",
    label: "HubSpot · Breeze",
    slug: "breeze-agents",
    Icon: Gift,
  },
  {
    title: "I rebuild the same app every year.",
    label: "Personal · Resolution Pal",
    slug: "resolution-pal",
    Icon: Book,
  },
  {
    title: "One house, ten buyers. Where does the price go?",
    label: "HubSpot · Custom Objects",
    slug: "custom-objects",
    Icon: House,
  },
  {
    title: "How a shipyard cut reporting time by 99%.",
    label: "Samsara · Agent Studio",
    slug: "samsara",
    Icon: Wave,
  },
  {
    title: "The week we went back to GPT-3.5.",
    label: "HubSpot · ChatSpot",
    slug: "chatspot",
    Icon: Timer,
  },
] as const;

export type Project = (typeof work)[number];

function Films({ slug }: { slug: Launch["slug"] }) {
  const [playing, setPlaying] = useState<Launch["slug"] | null>(null);
  const ref = useRef<HTMLVideoElement>(null);
  const clips = launches
    .filter(
      (c) =>
        slug === c.slug || (slug === "breeze-agents" && c.slug === "breeze"),
    )
    .sort((a, b) => b.year.localeCompare(a.year));
  const active = clips.find((c) => c.slug === playing);
  return (
    <>
      <div className="links">
        {clips.map((clip, i) => (
          <button
            key={clip.slug}
            className={i ? "txt" : "solid"}
            onClick={() => {
              if (playing === clip.slug && ref.current) {
                ref.current.play().catch(() => {});
                ref.current.scrollIntoView({ block: "nearest" });
              }
              setPlaying(clip.slug);
            }}
          >
            {i
              ? "The 2024 launch"
              : slug === "custom-objects"
                ? "Play the launch"
                : "Play my demo"}{" "}
            · {clip.duration}
          </button>
        ))}
      </div>
      {active && (
        <video
          ref={ref}
          className="film-player"
          autoPlay
          playsInline
          controls
          key={active.slug}
          aria-label={active.caption}
          onLoadedMetadata={(e) =>
            e.currentTarget.scrollIntoView({ block: "nearest" })
          }
          src={"/work/" + active.slug + ".mp4"}
        >
          <track
            kind="captions"
            label="English"
            srcLang="en"
            default
            src={"/work/" + active.slug + ".vtt"}
          />
        </video>
      )}
    </>
  );
}

export function Story({ project }: { project: Project }) {
  const { title, slug } = project;
  if (slug === "resolution-pal") return <ResolutionPal />;
  return (
    <article className="essay">
      <h2>{title}</h2>
      {slug === "breeze-agents" && (
        <>
          <p>
            I’d been on HubSpot’s Calling team, so when I got to demo Breeze
            Studio I knew exactly what I wanted. Put the follow-ups at the top
            of my call notes. One line of instructions did the trick.
          </p>
          <p>
            Cheema, an engineer at Sendoso, plugged in a tool that let an agent
            send someone a gift. Same platform. That’s the demo I wouldn’t have
            thought to give.
          </p>
          <p>
            I led product for the AI platform and agent experiences. Our
            engineering and design teams made it possible to change what an
            agent knew and which tools it could use.
          </p>
          <Films slug={slug} />
          <div className="links">
            <a
              className="textlink"
              href="https://www.youtube.com/watch?v=qHXMlj6fdrI&t=1663s"
            >
              Watch the beta teams ↗
            </a>
            <Link className="textlink" href="/work/breeze-agents">
              More on Breeze Studio →
            </Link>
          </div>
        </>
      )}
      {slug === "custom-objects" && (
        <>
          <p>
            Put the asking price on every buyer’s record. Now the seller drops
            the price. You have ten updates to make.
          </p>
          <p>
            I was the PM for Custom Objects. We gave brokers a way to create a
            listing once and link it to all ten buyers. A school could do the
            same for a course and its students.
          </p>
          <p>
            We required an API call to set up a new record type. Changing a data
            model is hard to undo. Once it existed, imports, workflows and
            reports had to work on day one.
          </p>
          <blockquote>
            “Now our customers can fit our object model around their business
            model.”
          </blockquote>
          <cite>
            <a href="https://www.fool.com/earnings/call-transcripts/2020/11/06/hubspot-inc-hubs-q3-2020-earnings-call-transcript/#:~:text=Prior%20to%20this%20release">
              Brian Halligan on Custom Objects · 2020 ↗
            </a>
          </cite>
          <Films slug={slug} />
          <div className="links">
            <a
              className="textlink"
              href="https://product.hubspot.com/blog/custom-objects"
            >
              My launch essay ↗
            </a>
            <Link className="textlink" href="/work/custom-objects">
              The full story →
            </Link>
          </div>
        </>
      )}
      {slug === "samsara" && (
        <>
          <p>
            Grand Isle Shipyard had to turn hundreds of inspections into a
            monthly report for each division. Someone had to go through the
            forms, inspection reports and equipment records to put it together.
          </p>
          <p>
            I lead product for Agent Studio at Samsara. It lets the people who
            know a job build an agent for it. Grand Isle’s team built one that
            puts the report together in about five minutes per division.
          </p>
          <p>
            In December 2026, Samsara reported more than 2,700 customers using
            Agent Studio.
          </p>
          <div className="links">
            <a className="solid" href={demo}>
              Watch our launch demo ↗
            </a>
            <Link className="textlink" href="/work/samsara">
              More on Agent Studio →
            </Link>
          </div>
          <div className="links">
            <a className="textlink" href={launch}>
              Customer results ↗
            </a>
            <a className="textlink" href={results}>
              Adoption ↗
            </a>
          </div>
        </>
      )}
      {slug === "chatspot" && (
        <>
          <p>
            A month after adding GPT-4 to ChatSpot, we moved some responses back
            to GPT-3.5. Try researching a long list of companies and you’ll feel
            every extra second.
          </p>
          <p>
            I’d promised to post an update on Mondays. We made 19 of them. A few
            Mondays fell on Wednesday.
          </p>
          <p>
            The May 8 update covers speed. On June 20, I pointed people to a
            workaround because even “create contact” was unreliable. Eight days
            later I could finally show several of those prompts working again.
          </p>
          <Films slug={slug} />
          <div className="links">
            <a
              className="textlink"
              href="https://blog.chatspot.ai/faster-in-more-ways-than-one"
            >
              The May 8 post ↗
            </a>
            <Link className="textlink" href="/work/chatspot#updates">
              All 19 demos →
            </Link>
          </div>
        </>
      )}
    </article>
  );
}
