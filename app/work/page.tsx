import ExternalArrow from "@/app/components/ExternalArrow";
import type { Metadata } from "next";
import Link from "next/link";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import Film from "./Film";
import { interview, launches, type Launch } from "./launches";

export const metadata: Metadata = {
  title: "Work",
  description:
    "Four products I helped launch at HubSpot, the demos we gave at INBOUND and what I’m working on at Samsara.",
};

const otherWork = [
  {
    href: "/work/resolution-pal",
    title: "Resolution Pal",
    description:
      "I rebuild the same app every year to see how far AI coding tools have come. Here’s the original launch video and what changed.",
  },
  {
    href: "/work/samsara",
    title: "Samsara Agent Studio",
    description:
      "What happens when the person who knows the delivery route can build an agent? Here’s what our customers tried.",
  },
  {
    href: "/work/product-launch-talks",
    title: "Launch talks & demos",
    description:
      "Watch David Gal and me walk through Agent Studio, or go back to my three INBOUND talks.",
  },
  {
    href: "/work/patents",
    title: "Patents",
    description:
      "Two patents, one application and the people I worked with on each.",
  },
  {
    href: "https://www.samsara.com/blog/introducing-samsara-coach",
    title: "Samsara Coach",
    description:
      "AI coaching for commercial drivers at Samsara.",
  },
];

const earlyWork = [
  {
    title: "Implementation & Messenger",
    text: "I went from helping customers set up HubSpot to building our Facebook Messenger integration. At the time, getting someone to start a conversation with your business was a big part of the problem. I wrote up a few ways to do it.",
    label: "My guide to Messenger",
    href: "https://blog.hubspot.com/marketing/quick-ways-to-get-more-facebook-messages",
  },
  {
    title: "CRM & data quality",
    text: "Which of these six records for the same company do I update? We used machine learning to find likely duplicates and let you decide what to merge. I also worked on imports, properties, setup and field-level permissions.",
    label: "Ari Plaut’s guide to duplicate management",
    href: "https://blog.hubspot.com/customers/the-ultimate-guide-to-your-new-deduplication-tool-hubspot",
  },
  {
    title: "Calling & collaboration",
    text: "After CRM, I joined the Calling team. One question that comes up anytime you build across teams is what to do when your top priority is way down someone else’s list. Ethan Kopit and I wrote about a few things that helped.",
    label: "Our essay on building across teams",
    href: "https://product.hubspot.com/blog/building-products-across-multiple-teams",
  },
];

function LaunchStory({
  launch,
  featured = false,
}: {
  launch: Launch;
  featured?: boolean;
}) {
  return (
    <article
      className={
        featured
          ? "grid items-center gap-6 md:grid-cols-[1.6fr_1fr] md:gap-12"
          : "flex flex-col gap-6"
      }
    >
      <Film launch={launch} />
      <div className="flex flex-1 flex-col items-start">
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.19em] text-amber">
          INBOUND {launch.year} · {featured ? "Launch film" : "On stage"}
        </p>
        <h2
          className={
            featured
              ? "font-display text-5xl sm:text-6xl"
              : "font-display text-4xl"
          }
        >
          <Link href={"/work/" + launch.slug} className="hover:text-amber">
            {launch.title}
          </Link>
        </h2>
        <p className="mt-3 mb-5 text-base leading-relaxed text-muted">
          {launch.summary}
        </p>
        <div className="mt-auto flex flex-wrap gap-x-5 gap-y-3 text-sm">
          <Link
            href={"/work/" + launch.slug}
            className="border-b border-amber/50 pb-1 hover:text-amber"
          >
            Read the story<span className="sr-only"> of {launch.title}</span>
            <span aria-hidden="true" className="ml-2 text-amber">
              →
            </span>
          </Link>
          {launch.slug === "chatspot" && (
            <Link
              href="/work/chatspot#updates"
              className="border-b border-amber/50 pb-1 hover:text-amber"
            >
              Video diary{" "}
              <span aria-hidden="true" className="ml-2 text-amber">
                →
              </span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export default function Work() {
  const [first, ...rest] = launches;
  return (
    <>
      <Nav />
      <main className="mx-auto min-h-screen max-w-6xl px-6 pt-28 pb-24 sm:px-10 sm:pt-36">
        <header className="mb-12 sm:mb-16">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 font-mono text-[11px] uppercase tracking-[0.18em]">
            <p className="text-amber">Work &nbsp; / &nbsp; HubSpot &nbsp; · &nbsp; 2016–2025</p>
            <Link href="/work/samsara" className="text-muted hover:text-amber">
              Now at Samsara · Agent Studio →
            </Link>
          </div>
          <h1 className="mb-5 font-display text-[clamp(3.5rem,8vw,6.5rem)] leading-none tracking-tight">
            From CRM to <em className="text-amber">Breeze.</em>
          </h1>
          <p className="max-w-2xl text-lg leading-relaxed text-muted">
            I spent my first year at HubSpot helping customers get data into
            the CRM. At my last INBOUND, I showed how an agent could take notes
            on a sales call and put them on the right record. A few things
            happened in between.
          </p>
        </header>

        <div className="border-y border-line py-8 sm:py-10">
          <LaunchStory launch={first} featured />
        </div>
        <div className="grid gap-12 py-10 md:grid-cols-3 md:gap-7 lg:gap-9">
          {rest.map((launch) => (
            <LaunchStory key={launch.slug} launch={launch} />
          ))}
        </div>

        <section className="mt-12 border-t border-line py-12 sm:mt-20">
          <h2 className="mb-8 font-display text-4xl sm:text-5xl">
            My first years at HubSpot
          </h2>
          <div className="grid gap-9 md:grid-cols-3">
            {earlyWork.map((entry) => (
              <article key={entry.title} className="flex flex-col items-start">
                <h3 className="mb-3 font-display text-3xl">{entry.title}</h3>
                <p className="mb-5 leading-relaxed text-muted">{entry.text}</p>
                <a
                  className="mt-auto text-sm text-amber hover:underline"
                  href={entry.href}
                >
                  {entry.label} <ExternalArrow />
                </a>
              </article>
            ))}
          </div>
          <p className="mt-10 text-sm leading-relaxed text-muted">
            I got to revisit those projects (and why I came back to HubSpot) with{" "}
            <a
              href={interview}
              className="text-paper underline decoration-amber/60 underline-offset-4 hover:text-amber"
            >
              Connor Jeffers on Go to Market with AI
            </a>
            .
          </p>
        </section>

        <section className="mt-8">
          <h2 className="mb-6 font-mono text-[11px] uppercase tracking-[0.24em] text-amber">
            More work
          </h2>
          {otherWork.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="group flex items-center justify-between gap-5 border-t border-line py-7"
            >
              <div>
                <h3 className="font-display text-3xl transition-colors group-hover:text-amber sm:text-4xl">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {item.description}
                </p>
              </div>
              <span className="text-xl text-amber" aria-hidden="true">
                {item.href.startsWith("/") ? "→" : <ExternalArrow />}
              </span>
            </Link>
          ))}
        </section>
      </main>
      <Footer />
    </>
  );
}
