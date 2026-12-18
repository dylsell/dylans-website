import ExternalArrow from "@/app/components/ExternalArrow";
import type { Metadata } from "next";
import Link from "next/link";
import Nav from "../../components/Nav";
import Footer from "../../components/Footer";
import {
  customObjectsInventors,
  entityResolutionInventors,
  formatNames,
} from "../inventors";
import Reveal from "../../components/Reveal";

export const metadata: Metadata = {
  title: "Patents",
  description:
    "Two granted patents and one published application from my time at HubSpot, with credits for my co-inventors.",
};

const patents = [
  {
    number: "US20240211439A1",
    title: "AI/ML Concierge for a Multi-Client Distributed System",
    description:
      "Ask for a report, draft a document or update a contact in your CRM, all in the same conversation.",
    coInventors: ["Dharmesh Shah"],
    href: "https://patents.google.com/patent/US20240211439A1/en",
    featured: true,
  },
  {
    number: "US12386797B2",
    title:
      "Multi-Service Business Platform System Having Entity Resolution Systems and Methods",
    description:
      "Two records have different names and the same website. Are they the same company? We built a way to find likely matches across a CRM.",
    coInventors: entityResolutionInventors,
    href: "https://patents.google.com/patent/US12386797B2/en",
    featured: false,
  },
  {
    number: "US12511256B2",
    title:
      "Multi-Service Business Platform System Having Custom Object Systems and Methods",
    description:
      "A real estate firm tracks listings. A training company tracks courses. We made it possible for both to build reports and workflows around the records they need.",
    coInventors: customObjectsInventors,
    href: "https://patents.google.com/patent/US12511256B2/en",
    featured: false,
  },
];

export default function Patents() {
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
            Intellectual property
          </p>
          <h1 className="mb-6 font-display text-6xl leading-[0.98] text-paper sm:text-7xl">
            Patents <em className="text-amber">&amp; people.</em>
          </h1>
          <p className="mb-16 max-w-xl text-lg text-muted">
            I’m a co-inventor on two patents and one published application
            from my time at HubSpot. The titles are a mouthful, so I’ve
            included a quick explanation of each.
          </p>

          <div className="space-y-6">
            {patents.map((patent, i) => (
              <Reveal key={patent.number} delay={i * 80}>
                <a
                  href={patent.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`group block border p-8 transition-colors hover:bg-ink-2 ${
                    patent.featured
                      ? "border-amber/35 hover:border-amber/60"
                      : "border-line hover:border-amber/30"
                  }`}
                >
                  {patent.featured && (
                    <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-amber">
                      Published application
                    </p>
                  )}
                  <h2 className="mb-3 font-display text-2xl leading-snug text-paper transition-colors group-hover:text-amber sm:text-3xl">
                    {patent.title}
                  </h2>
                  <p className="mb-5 text-sm leading-relaxed text-muted">
                    {patent.description}
                  </p>
                  <div className="space-y-3 text-sm leading-relaxed text-muted">
                    <span className="block font-mono text-xs text-amber">
                      {patent.number} <ExternalArrow />
                    </span>
                    {patent.coInventors.length > 0 && (
                      <span>
                        Co-invented with{" "}
                        <span className="text-paper">
                          {formatNames(patent.coInventors)}
                        </span>
                      </span>
                    )}
                  </div>
                </a>
              </Reveal>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
