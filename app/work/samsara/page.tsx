import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import ExternalArrow from "@/app/components/ExternalArrow";
import Footer from "../../components/Footer";
import Nav from "../../components/Nav";
import {
  collections,
  demo,
  examples,
  launch,
  mcp,
  product,
  report,
  results,
  reviews,
  session,
  spaces,
  voice,
} from "./sources";

const title = "Samsara Agent Studio";
const description =
  "How we launched Agent Studio at Samsara and what fleet teams built, from a call about a missing inspection to a monthly report that takes five minutes.";

export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title: title + " — Dylan Sellberg",
    description,
    url: "/work/samsara",
    images: [
      {
        url: "/samsara/inspection.webp",
        width: 1672,
        height: 941,
        alt: "A driver inspecting a truck",
      },
    ],
  },
};

const adoption = [
  {
    stat: "2,700+",
    label: "Customers using Agent Studio",
    source: "December 2026 results",
    href: results,
  },
  {
    stat: "13×",
    label: "Growth in Agent Studio usage",
    source: "Q2 to Q3 FY27 · PDF",
    href: report,
  },
  {
    stat: "25+",
    label: "Templates at general availability",
    source: "October 13 launch",
    href: examples,
  },
];

const platform = [
  {
    title: "Agent Studio",
    text: "Start with a template or describe the job in your own words. Add your policies, set permissions and try the voice or chat agent yourself.",
    href: product,
  },
  {
    title: "Samsara Assistant",
    text: "Ask which sites have the longest waits or which drivers need coaching. Assistant looks up the answer in your fleet data.",
    href: launch,
  },
  {
    title: "Spaces & connectors",
    text: "Bring in data from other systems, share a report with the team, and schedule an agent to keep it current.",
    href: spaces,
  },
  {
    title: "Samsara MCP",
    text: "Use fleet data in tools like ChatGPT and Claude. We launched with more than 40 read-only tools that respect existing Samsara permissions.",
    href: mcp,
  },
];

const cases = [
  {
    name: "Grand Isle Shipyard",
    photo: "grand-isle",
    metric: "99% less time on reports",
    text: "Each division gets a monthly report in about five minutes. The agent pulls together inspection data, forms and asset records.",
    href: launch,
  },
  {
    name: "S. Bertram Foods",
    photo: "bertram",
    metric: "84% less time reviewing maps",
    text: "Can a driver finish the route in the hours they have left? An agent checks the remaining stops and flags a potential violation three hours ahead.",
    href: reviews,
  },
  {
    name: "StreamTech Industrial",
    photo: "streamtech",
    metric: "500 fewer unassigned hours",
    text: "The team cut unassigned driving by 500 hours in two months. When a truck moves and no one’s logged in, an agent calls to confirm who’s driving.",
    href: examples,
  },
];

const eyebrow = "font-mono text-[11px] uppercase tracking-[0.2em] text-amber";
const external = { target: "_blank", rel: "noopener noreferrer" };

function Archive() {
  return (
    <section id="archive" className="scroll-mt-16 border-t border-line py-16 sm:py-24">
      <p className={eyebrow}>03 — Published by Samsara · 2026</p>
      <h2 className="mt-4 mb-10 font-display text-5xl sm:text-6xl">
        The launch <em className="text-amber">archive.</em>
      </h2>
      <div className="border-t border-line">
        {collections.map(({ title, items }) => (
          <details key={title} className="group border-b border-line">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-6 transition-colors hover:text-amber group-open:text-amber [&::-webkit-details-marker]:hidden">
              <span className="font-display text-3xl sm:text-4xl">{title}</span>
              <span className="flex items-center gap-4 font-mono">
                <span className="text-xs text-muted">{items.length}</span>
                <span
                  aria-hidden
                  className="text-2xl text-amber transition-transform group-open:rotate-45"
                >
                  +
                </span>
              </span>
            </summary>
            <ul className="pb-5">
              {items.map(([name, href, channel, date]) => (
                <li key={href} className="border-t border-line">
                  <a
                    {...external}
                    href={href}
                    className="grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-1 py-4 transition-colors hover:bg-ink-2 hover:text-amber sm:grid-cols-[13rem_1fr_auto] sm:px-3"
                  >
                    <span className="font-mono text-xs text-muted">
                      {date && <>{date} · </>}
                      {channel}
                    </span>
                    <span>{name}</span>
                    <span
                      aria-hidden
                      className="col-start-2 row-span-2 row-start-1 text-amber sm:col-start-3 sm:row-end-2"
                    >
                      <ExternalArrow />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </details>
        ))}
      </div>
      <p className="mt-6 text-sm text-muted">
        Photography from Samsara’s{" "}
        <a {...external} href={voice} className="underline underline-offset-4 hover:text-paper">
          engineering blog
        </a>
        ,{" "}
        <a {...external} href={product} className="underline underline-offset-4 hover:text-paper">
          customer stories
        </a>
        , and{" "}
        <a {...external} href={session} className="underline underline-offset-4 hover:text-paper">
          Beyond program
        </a>
        .
      </p>
    </section>
  );
}

export default function Samsara() {
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-6xl px-6 pt-28 sm:px-10 sm:pt-32">
        <div className="hero-rise">
          <Link
            href="/work"
            className="font-mono text-xs uppercase tracking-[0.2em] text-muted hover:text-amber"
          >
            ← Work
          </Link>
          <div className="mt-10 grid items-center gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:gap-14">
            <div>
              <p className={eyebrow}>Product leadership · 2026</p>
              <h1 className="mt-5 font-display text-[clamp(3.5rem,16.5vw,6.75rem)] lg:text-[min(9vw,6.75rem)] leading-[0.94] tracking-tight">
                Samsara
                <br />
                <em className="text-amber">Agent Studio.</em>
              </h1>
              <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted">
                I lead product for Samsara’s agent platform. We built Agent Studio
                so the person who knows when to call a driver can also build
                the agent that makes the call. We opened early access in June
                and made it available to all customers in October.
              </p>
              <div className="mt-7 flex flex-wrap gap-x-6 gap-y-4 font-mono text-[13px] sm:text-sm">
                <a href={launch} {...external} className="text-amber hover:underline">
                  Press release <ExternalArrow />
                </a>
                <a href="#archive" className="hover:text-amber">
                  Launch archive ↓
                </a>
              </div>
            </div>
            <a
              href={demo}
              {...external}
              className="group relative isolate flex aspect-[4/3] items-end overflow-hidden bg-ink-2 p-4 sm:aspect-video sm:p-8 lg:aspect-[5/4]"
            >
              <Image
                src="/samsara/inspection.webp"
                alt="A driver inspects a truck in the yard"
                fill
                preload
                sizes="(min-width: 1024px) 540px, 95vw"
                className="-z-20 object-cover object-[60%_50%] motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105"
              />
              <span className="absolute inset-0 -z-10 bg-linear-to-t from-black/95 via-black/10 to-transparent" />
              <span className="flex items-center gap-3 sm:gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-amber text-ink group-hover:bg-amber-bright sm:size-14">
                  <svg
                    aria-hidden="true"
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M6 3.5v17L21 12z" />
                  </svg>
                </span>
                <span>
                  <span className="block font-display text-[clamp(1.25rem,6vw,1.875rem)] leading-tight text-white">
                    Watch the launch demo
                  </span>
                  <span className="text-[11px] text-white sm:text-sm">
                    Dylan Sellberg &amp; David Gal · YouTube <ExternalArrow />
                  </span>
                </span>
              </span>
            </a>
          </div>
        </div>

        <div className="mt-14 grid divide-y divide-line border-y border-line sm:mt-20 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          {adoption.map(({ stat, label, source, href }) => (
            <a
              key={stat}
              href={href}
              {...external}
              className="group grid grid-cols-[6rem_1fr] items-center gap-3 py-6 sm:block sm:px-5 sm:py-9 sm:first:pl-0 lg:px-10"
            >
              <span className="block font-display text-4xl text-amber sm:text-6xl">{stat}</span>
              <span className="block text-sm sm:mt-3 sm:text-base">
                {label}
                <span className="mt-1 block font-mono text-xs text-muted group-hover:text-amber">
                  {source} <ExternalArrow />
                </span>
              </span>
            </a>
          ))}
        </div>

        <section className="grid gap-10 py-16 sm:py-24 lg:grid-cols-2 lg:gap-24">
          <div>
            <p className={eyebrow}>01 — The agent platform</p>
            <h2 className="mt-5 mb-6 font-display text-5xl leading-[1.03] sm:text-6xl">
              A truck starts moving. <em className="text-amber">When do you call?</em>
            </h2>
            <div className="space-y-5 leading-relaxed text-muted">
              <p>
                The driver hasn’t filed an inspection report. Call right away
                and you might interrupt someone moving a truck across the yard.
                Wait too long and they’re miles down the road.
              </p>
              <p>
                We check how long the truck’s been moving and whether it’s
                left the yard. If the report is still missing when it’s time to call,
                the agent reaches the driver in the cab. Once the driver files,
                the incident closes. If it stays open, a fleet manager takes over.
              </p>
            </div>
            <a
              {...external}
              href={voice}
              className="mt-6 inline-block font-mono text-sm text-amber hover:underline"
            >
              How we built the voice agent <ExternalArrow />
            </a>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {platform.map(({ title, text, href }) => (
              <li key={title}>
                <a {...external} href={href} className="group block py-5">
                  <h3 className="flex justify-between gap-2 font-display text-3xl group-hover:text-amber">
                    {title}{" "}
                    <span aria-hidden className="font-sans text-lg text-amber">
                      <ExternalArrow />
                    </span>
                  </h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{text}</p>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section className="border-t border-line py-16 sm:py-24">
          <p className={eyebrow}>02 — Customer stories</p>
          <h2 className="mt-4 font-display text-5xl sm:text-6xl">
            What fleet teams <em className="text-amber">built.</em>
          </h2>
          <div className="mt-8 flex max-w-3xl items-start gap-4 sm:items-center sm:gap-6">
            <Image
              src="/samsara/dylan.png"
              alt="Dylan Sellberg"
              width={72}
              height={72}
              className="size-12 shrink-0 rounded-full sm:size-18"
            />
            <p className="leading-relaxed text-muted">
              At{" "}
              <a
                href={session}
                {...external}
                className="text-paper underline decoration-amber underline-offset-4 hover:text-amber"
              >
                Samsara Beyond in June
              </a>
              , I joined Derek Champagne of Grand Isle Shipyard and Adarsh Vulli of Blackwood
              Solutions to talk about agents in the field. By October, Samsara had published results
              from Grand Isle and two other teams.
            </p>
          </div>
          <div className="mt-10 grid gap-12 md:grid-cols-3 md:gap-6">
            {cases.map(({ name, photo, metric, text, href }) => (
              <article key={name} className="flex flex-col items-start">
                <Image
                  src={`/samsara/${photo}.webp`}
                  width={980}
                  height={551}
                  alt=""
                  sizes="(min-width: 768px) 342px, 95vw"
                  className="w-full"
                />
                <h3 className="mt-6 font-mono text-xs uppercase tracking-[0.14em] text-amber">
                  {name}
                </h3>
                <p className="mt-2 font-display text-4xl md:text-[min(3.4vw,2.5rem)]">{metric}</p>
                <p className="mt-3 grow leading-relaxed text-muted">{text}</p>
                <a
                  href={href}
                  {...external}
                  className="mt-5 inline-block font-mono text-sm hover:text-amber"
                  aria-label={`Read Samsara’s results for ${name}`}
                >
                  Read the results{" "}
                  <span className="text-amber">
                    <ExternalArrow />
                  </span>
                </a>
              </article>
            ))}
          </div>
        </section>
        <Archive />
      </main>
      <Footer />
    </>
  );
}
