import type { Metadata } from "next";
import Link from "next/link";
import ExternalArrow from "@/app/components/ExternalArrow";
import Nav from "../../components/Nav";
import Footer from "../../components/Footer";
import Reveal from "../../components/Reveal";
import { demoId } from "../samsara/sources";
import TalkVideo from "./TalkVideo";

export const metadata: Metadata = {
  title: "Launch talks & demos",
  description:
    "The launch walkthrough for Samsara Agent Studio and three INBOUND keynotes for ChatSpot, Breeze, and Breeze Agents.",
};

const talks = [
  {
    year: "2023",
    slug: "chatspot",
    id: "hT4NvY1vbK0",
    title: "Meet ChatSpot",
    event: "INBOUND 2023",
    location: "Boston, MA",
    label: "With Jennifer Stone",
    description:
      "Jennifer Stone and I showed how the ChatSpot beta worked six months after the alpha launched. We followed a company search from the first prompt to the results, then demonstrated how to add a contact, log a note and build a report in plain English.",
    tags: ["AI assistant", "CRM", "Natural language"],
  },
  {
    year: "2024",
    slug: "breeze",
    id: "QP0SHDV_7Ts",
    title: "Meet Breeze",
    event: "INBOUND 2024",
    location: "Boston, MA",
    label: "With Kieran Flanagan",
    description:
      "Kieran Flanagan shared how he used AI in his own marketing work. I introduced the three parts of Breeze and showed what our teams had built, from Copilot inside a deal record to four specialist agents and data enrichment with Breeze Intelligence.",
    tags: ["AI platform", "Copilot", "Agents", "Intelligence"],
  },
  {
    year: "2025",
    slug: "breeze-agents",
    id: "qHXMlj6fdrI",
    title: "Breeze Agents: Your New Digital Teammates",
    event: "INBOUND 2025",
    location: "San Francisco, CA",
    label: "Breeze Studio and Marketplace",
    description:
      "Our teams brought more than 20 agents and assistants to Breeze Marketplace. I showed how to install Call Recap Agent, change its instructions in Studio and verify the note it logged on a CRM record.",
    tags: ["AI agents", "Agentic AI", "Marketplace"],
  },
  {
    year: "2026",
    slug: "samsara",
    id: demoId,
    poster: "/samsara/studio.webp",
    title: "Introducing Samsara Agent Studio",
    event: "Samsara",
    location: "June 24, 2026",
    label: "Agents for physical operations",
    description:
      "David Gal and I walked through the new tools we introduced at Samsara Beyond. In Agent Studio, fleet teams can set permissions and preview how an agent behaves before it goes live. We opened early access with 15+ templates and expanded to 25+ at general availability in October.",
    tags: ["Agent Studio", "Voice agents", "Fleet operations"],
  },
];

export default function ProductLaunchTalks() {
  return (
    <>
      <Nav />
      <main className="min-h-screen px-6 pt-36 pb-24 sm:px-10">
        <div className="mx-auto max-w-3xl">
          <Link
            href="/work"
            className="mb-10 inline-block font-mono text-[11px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-amber"
          >
            ← Work
          </Link>

          <p className="mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-amber">
            Work · Speaking
          </p>
          <h1 className="mb-6 font-display text-6xl leading-[0.98] text-paper sm:text-7xl">
            Launch talks <em className="text-amber">&amp; demos.</em>
          </h1>
          <p className="mb-20 max-w-xl text-lg text-muted">
            From three years on the INBOUND main stage at HubSpot to
            launching Agent Studio at Samsara.
          </p>

          <div className="space-y-20">
            {[...talks].reverse().map((talk) => (
              <Reveal key={talk.id}>
                <article id={talk.slug} className="scroll-mt-24 border-t border-line pt-8">
                  <div className="mb-4 flex items-baseline justify-between gap-4">
                    <p className="font-mono text-[11px] uppercase tracking-[0.25em] text-amber">
                      {talk.label}
                    </p>
                    <p className="font-display text-3xl text-muted">
                      {talk.year}
                    </p>
                  </div>
                  <h2 className="mb-1 font-display text-3xl text-paper sm:text-4xl">
                    {talk.title}
                  </h2>
                  <p className="mb-6 font-mono text-[12px] text-muted">
                    {talk.event} · {talk.location}
                  </p>

                  <TalkVideo id={talk.id} title={talk.title} poster={talk.poster} />

                  <div className="mb-6 flex flex-wrap gap-x-7 gap-y-3 font-mono text-sm text-amber">
                    <a
                      className="hover:underline"
                      href={`https://www.youtube.com/watch?v=${talk.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Watch on YouTube <ExternalArrow />
                    </a>
                    <Link href={"/work/" + talk.slug} className="hover:underline">
                      {talk.id === demoId ? "Explore the agent platform" : "Read the story"} →
                    </Link>
                  </div>
                  <p className="mb-6 leading-relaxed text-muted">
                    {talk.description}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    {talk.tags.map((tag) => (
                      <span
                        key={tag}
                        className="border border-line px-3 py-1 font-mono text-[11px] uppercase tracking-[0.15em] text-muted"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
