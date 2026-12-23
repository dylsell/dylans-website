import type { Metadata } from "next";
import Link from "next/link";
import Nav from "../components/Nav";
import Footer from "../components/Footer";
import Reveal from "../components/Reveal";

export const metadata: Metadata = {
  title: "About",
  description:
    "How I went from helping customers set up HubSpot to building products there, leaving, coming back and eventually joining Samsara.",
};

const chapters = [
  {
    marker: "Getting started",
    title: "My first business was baseball tickets.",
    body: [
      "When I was 11, I met a season ticket holder at a Harley-Davidson dealership. He had Yankees and Mets tickets. I knew how to sell them on eBay. We did a lot of business together.",
    ],
  },
  {
    marker: "HubSpot · The first time",
    title: "I started in implementation.",
    body: [
      "I joined HubSpot in 2016 and spent about a year helping customers get up and running. You learn a lot about a product when you’re the one explaining how to use it.",
      "Take something as simple as importing companies. What happens if the company you’re adding is already in HubSpot? What if it’s in there six times?",
      "I got to work on that problem a few years later. After building bots for Facebook Messenger, I joined the CRM team. We worked on imports, duplicate management and Custom Objects. From there I moved over to Calling.",
    ],
    href: "/work/custom-objects",
    link: "How we built Custom Objects",
  },
  {
    marker: "HubSpot · The second time",
    title: "Back for ChatSpot.",
    body: [
      "I left HubSpot to join Thrive, where I got my first experience selling enterprise software. While I was there, Dharmesh Shah launched ChatSpot. I’d been following it since day one, so when I had the opportunity to come back and work on it, I jumped at it.",
      "In April 2023 I rejoined HubSpot to lead product for AI Innovation. I started recording weekly ChatSpot demos. In September, Jennifer Stone and I got to show it to a few more people at INBOUND.",
      "I went back on stage in ’24 to introduce Breeze and in ’25 to launch Breeze Studio and Marketplace. I’m incredibly thankful for the people I got to build all of this with.",
    ],
    href: "/work/chatspot#updates",
    link: "Watch the weekly updates",
  },
  {
    marker: "Samsara · Today",
    title: "Can the driver make the last stop?",
    body: [
      "I lead product for Samsara’s agent platform. Part of the appeal of joining Samsara was how much I had to learn. I’d spent years thinking about what happens after a sales call. Now I’m learning about what happens on a delivery route.",
      "A safety coordinator at S. Bertram Foods used Agent Studio to compare a driver’s remaining stops with their available driving hours. If the math doesn’t work, the team gets a heads-up three hours before a potential violation. That gives them time to change the plan.",
    ],
    href: "/work/samsara",
    link: "See what customers are building",
  },
  {
    marker: "After hours",
    title: "What I build at home.",
    body: [
      "I build games for my son, who’s pretty quick to let me know when one needs work. I also built a dashboard to check the markets before breakfast and put this site together with the help of an AI agent.",
      "I also rebuild Resolution Pal, an app I made on parental leave, to see what a year of progress in AI coding tools feels like.",
    ],
    href: "/work/resolution-pal",
    link: "See how Resolution Pal changed",
  },
];

export default function About() {
  return (
    <>
      <Nav />
      <main className="min-h-screen px-6 pt-36 pb-24 sm:px-10">
        <div className="mx-auto max-w-3xl">
          <p className="hero-rise mb-6 font-mono text-[11px] uppercase tracking-[0.3em] text-amber">
            About
          </p>
          <h1
            className="hero-rise mb-6 font-display text-6xl leading-[0.98] text-paper sm:text-8xl"
            style={{ animationDelay: "100ms" }}
          >
            The longer
            <br />
            <em className="text-amber">version.</em>
          </h1>
          <p
            className="hero-rise mb-20 text-lg text-muted"
            style={{ animationDelay: "200ms" }}
          >
            I’ve had two first days at HubSpot. I’ll get to that in a minute.
          </p>

          <div className="space-y-16">
            {chapters.map((chapter) => (
              <Reveal key={chapter.marker}>
                <section className="border-t border-line pt-8">
                  <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.25em] text-faint">
                    {chapter.marker}
                  </p>
                  <h2 className="mb-5 font-display text-3xl leading-tight text-paper sm:text-4xl">
                    {chapter.title}
                  </h2>
                  {chapter.body.map((paragraph, i) => (
                    <p
                      key={i}
                      className="mb-4 leading-relaxed text-muted last:mb-0"
                    >
                      {paragraph}
                    </p>
                  ))}
                  {chapter.href && (
                    <Link href={chapter.href} className="inline-block font-mono text-sm text-amber hover:underline">
                      {chapter.link} →
                    </Link>
                  )}
                </section>
              </Reveal>
            ))}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
