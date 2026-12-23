import type { Metadata } from "next";
import Link from "next/link";
import { Portfolio } from "./scorecard/Portfolio";
import { Masthead } from "./scorecard/Masthead";
import "./scorecard/scorecard.css";

const title = "Dylan Sellberg — Product, notes & side projects";
const description =
  "I lead product for Samsara’s agent platform. Previously I led product for HubSpot AI. A few things I’ve built, what customers did with them, and one baseball puzzle.";
export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/" },
  openGraph: {
    title,
    description,
    url: "/",
    type: "website",
    images: [
      {
        url: "/scorecard/share.jpg",
        width: 1200,
        height: 630,
        alt: "Dylan Sellberg, with two illustrated baseball tickets",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    creator: "@dylsell",
    title,
    description,
    images: ["/scorecard/share.jpg"],
  },
};

export default function Home() {
  return (
    <div id="top" className="scorecard">
      <div className="wrap">
        <Masthead />
        <main>
          <Portfolio
            intro={
              <div className="who">
                <h1>Dylan Sellberg</h1>
                <p>
                  I lead product for <Link href="/work/samsara">Samsara’s</Link>{" "}
                  agent platform. I used to do the same for{" "}
                  <Link href="/work">HubSpot AI</Link>.
                </p>
                <p>
                  My favorite part of building a platform is the first time a
                  customer gives <em>me</em> a demo.
                </p>
              </div>
            }
          />
          <section id="notes">
            <div className="bar sectionhead">
              <h2>Notes to myself</h2>
              <Link href="/work/patents">
                Patents <span className="ext">→</span>
              </Link>
            </div>
            <div className="noteslist">
              <div>
                <h3>Let the demo come last.</h3>
                <p>
                  Build the platform first. Then see what someone else can do
                  with it. If I have to build something special just to get
                  through the demo, I worry.
                </p>
              </div>
              <div>
                <h3>Do a few imports.</h3>
                <p>
                  I started in implementation. Try explaining an import to
                  someone who already has six copies of the same company in
                  their CRM. You’ll have opinions about onboarding.
                </p>
              </div>
              <div>
                <h3>Ask the other team.</h3>
                <p>
                  Our top priority might be tenth on their list. I’d like to
                  find that out in the first meeting.
                </p>
                <a
                  className="textlink"
                  href="https://product.hubspot.com/blog/building-products-across-multiple-teams"
                >
                  My essay with Ethan Kopit <span className="ext">→</span>
                </a>
              </div>
            </div>
          </section>
          <section className="hello" id="hello">
            <div>
              <h2>What are you building?</h2>
              <p>
                I’d love to hear about the first thing a customer did with your
                product that you didn’t see coming.
              </p>
            </div>
            <a className="solid" href="https://www.linkedin.com/in/dylsell/">
              Say hello on LinkedIn <span className="ext">→</span>
            </a>
          </section>
        </main>
        <footer className="bar">
          <a href="#top">Dylan Sellberg ↑</a>
          <div>
            <a href="https://github.com/dylsell">GitHub ↗</a>
            <a href="https://x.com/dylsell">X ↗</a>
            <Link href="/about">More about me →</Link>
            <Link href="/personal" prefetch={false}>
              Personal
            </Link>
          </div>
        </footer>
      </div>
    </div>
  );
}
