import Link from "next/link";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import Reveal from "./components/Reveal";
import AgentLine from "./components/AgentLine";

const proof = [
  {
    stat: "03",
    label: "Inventions",
    note: "Two patents and a published application",
  },
  {
    stat: "03",
    label: "INBOUND keynotes",
    note: "ChatSpot in ’23, Breeze in ’24 and Breeze Agents in ’25",
  },
  {
    stat: "80+",
    label: "AI features shipped",
    note: "We brought them together as Breeze",
  },
  {
    stat: "2,700+",
    label: "Agent Studio customers",
    note: "As of December 2026",
  },
];

const shippingLog = [
  {
    year: "2023",
    name: "ChatSpot",
    href: "/work/chatspot",
    note: "Ask a question about your CRM in plain English.",
  },
  {
    year: "2024",
    name: "Breeze",
    href: "/work/breeze",
    note: "We brought ChatSpot into HubSpot, along with four agents and Breeze Intelligence.",
  },
  {
    year: "2025",
    name: "Breeze Agents",
    href: "/work/breeze-agents",
    note: "Choose an agent in Marketplace, then tailor it to your team in Studio.",
  },
  {
    year: "2026",
    name: "Samsara Agent Studio",
    note: "Fleet teams can build their own voice and chat agents.",
    href: "/work/samsara",
  },
];

function SectionHeader({
  index,
  title,
  heading,
}: {
  index: string;
  title: string;
  heading: React.ReactNode;
}) {
  return (
    <div className="mb-12 sm:mb-16">
      <p className="mb-4 font-mono text-[11px] uppercase tracking-[0.3em] text-amber">
        {index} — {title}
      </p>
      <h2 className="font-display text-4xl leading-[1.05] text-paper sm:text-6xl">
        {heading}
      </h2>
    </div>
  );
}

export default function Home() {
  return (
    <>
      <Nav />
      <main className="min-h-screen">
        {/* ── Hero ─────────────────────────────────────────────── */}
        <section className="flex min-h-screen flex-col justify-center px-6 pt-24 pb-16 sm:px-10">
          <div className="mx-auto w-full max-w-6xl">
            <p
              className="hero-rise mb-8 font-mono text-[11px] uppercase tracking-[0.3em] text-amber"
              style={{ animationDelay: "0ms" }}
            >
              Dylan Sellberg · Sr. Director of Product at Samsara · Previously at HubSpot
            </p>
            <h1
              className="hero-rise mb-10 font-display text-[17vw] leading-[0.95] tracking-tight text-paper sm:text-8xl md:text-9xl"
              style={{ animationDelay: "120ms" }}
            >
              I teach software
              <br />
              to <em className="text-amber">do the work.</em>
            </h1>
            <div
              className="hero-rise max-w-2xl"
              style={{ animationDelay: "240ms" }}
            >
              <p className="mb-8 text-lg leading-relaxed text-muted sm:text-xl">
                I lead product for Samsara’s agent platform. One of our
                customers used{" "}
                <Link
                  href="/work/samsara"
                  className="text-paper underline decoration-amber/70 underline-offset-4 transition-colors hover:text-amber"
                >
                  Agent Studio
                </Link>{" "}
                to solve a pretty specific problem. A truck is moving and
                nobody’s logged in. Who’s driving? Their agent calls and asks.
              </p>
              <AgentLine />
            </div>
          </div>
        </section>

        {/* ── Proof strip ──────────────────────────────────────── */}
        <section className="border-y border-line">
          <div className="mx-auto grid max-w-6xl grid-cols-2 lg:grid-cols-4">
            {proof.map((item, i) => (
              <div
                key={item.label}
                className={`border-line px-6 py-10 max-lg:even:border-l sm:px-10 ${
                  i > 0 ? "lg:border-l" : ""
                } ${i >= 2 ? "max-lg:border-t" : ""}`}
              >
                <Reveal delay={i * 90}>
                  <p className="font-display text-5xl text-paper sm:text-6xl">
                    {item.stat}
                  </p>
                  <p className="mt-3 font-mono text-[11px] uppercase tracking-[0.2em] text-amber">
                    {item.label}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-muted">
                    {item.note}
                  </p>
                </Reveal>
              </div>
            ))}
          </div>
        </section>

        {/* ── The arc ──────────────────────────────────────────── */}
        <section className="px-6 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <SectionHeader
                index="01"
                title="How I got here"
                heading={
                  <>
                    My first product job
                    <br />
                    was building <em className="text-amber">bots.</em>
                  </>
                }
              />
            </Reveal>

            <div className="grid gap-14 lg:grid-cols-2 lg:gap-20">
              <Reveal>
                <div className="border-t border-line pt-8">
                  <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.25em] text-faint">
                    HubSpot
                  </p>
                  <h3 className="mb-5 font-display text-3xl text-paper">
                    From Messenger to ChatSpot
                  </h3>
                  <p className="mb-6 leading-relaxed text-muted">
                    I started at HubSpot in 2016 helping customers get set up.
                    When I moved into product, I worked on our Facebook Messenger
                    integration. I had no idea how much time I’d end up spending
                    thinking about what you could do in a chat window. I came
                    back to HubSpot for ChatSpot in 2023 and eventually led
                    product for HubSpot AI.
                  </p>
                  <ul className="space-y-2.5 font-mono text-[13px] text-muted">
                    {[
                      "Custom Objects and duplicate management",
                      "ChatSpot, our AI assistant for HubSpot",
                      "Breeze Copilot, Agents and Intelligence",
                      "Breeze Studio and Marketplace",
                    ].map((line) => (
                      <li key={line} className="flex gap-3">
                        <span className="select-none text-amber">→</span>
                        {line}
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>

              <Reveal delay={120}>
                <div className="border-t border-line pt-8">
                  <p className="mb-5 font-mono text-[11px] uppercase tracking-[0.25em] text-faint">
                    Samsara
                  </p>
                  <h3 className="mb-5 font-display text-3xl text-paper">
                    Which gate do I use?
                  </h3>
                  <p className="mb-6 leading-relaxed text-muted">
                    Say you’re making your first delivery to a distribution
                    center. You need to know where to park and whether you need
                    a safety vest. The team that knows the answers can build an
                    agent that calls as you arrive. And if you have another
                    question, you can just ask.
                  </p>
                  <ul className="space-y-2.5 font-mono text-[13px] text-muted">
                    {[
                      "Samsara Assistant for questions about the fleet",
                      "Agent Studio for custom voice and chat agents",
                      "Samsara MCP for access from other AI tools",
                    ].map((line) => (
                      <li key={line} className="flex gap-3">
                        <span className="select-none text-amber">→</span>
                        {line}
                      </li>
                    ))}
                  </ul>
                  <Link
                    className="mt-7 inline-block font-mono text-sm text-amber hover:underline"
                    href="/work/samsara"
                  >
                    See what fleet teams built →
                  </Link>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* ── Shipping log ─────────────────────────────────────── */}
        <section className="border-t border-line px-6 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <SectionHeader
                index="02"
                title="Launches"
                heading={
                  <>
                    Here’s what <em className="text-amber">we shipped.</em>
                  </>
                }
              />
            </Reveal>

            <div className="border-t border-line">
              {shippingLog.map((row, i) => (
                <Reveal key={row.name} delay={i * 70}>
                  <Link
                    href={row.href}
                    className="group grid grid-cols-[auto_1fr_auto] items-baseline gap-x-4 border-b border-line py-6 transition-colors hover:bg-ink-2 sm:grid-cols-[90px_1fr_auto] sm:gap-x-10 sm:px-4"
                  >
                    <p className="font-mono text-sm text-faint">{row.year}</p>
                    <div>
                      <p className="font-display text-2xl text-paper transition-colors group-hover:text-amber sm:text-3xl">
                        {row.name}
                      </p>
                      <p className="mt-1 text-sm leading-relaxed text-muted">
                        {row.note}
                      </p>
                    </div>
                    <span aria-hidden="true" className="text-amber transition-transform group-hover:translate-x-1">
                      →
                    </span>
                  </Link>
                </Reveal>
              ))}
            </div>

            <Reveal>
              <div className="mt-10 flex flex-wrap gap-8">
                <Link
                  href="/work/product-launch-talks"
                  className="group font-mono text-[12px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-amber"
                >
                  Watch the launches{" "}
                  <span className="inline-block transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>
                <Link
                  href="/work/patents"
                  className="group font-mono text-[12px] uppercase tracking-[0.2em] text-muted transition-colors hover:text-amber"
                >
                  Read the patents{" "}
                  <span className="inline-block transition-transform group-hover:translate-x-1">
                    →
                  </span>
                </Link>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ── After hours ──────────────────────────────────────── */}
        <section className="border-t border-line px-6 py-24 sm:px-10 sm:py-32">
          <div className="mx-auto max-w-6xl">
            <Reveal>
              <SectionHeader
                index="03"
                title="After hours"
                heading={
                  <>
                    I made my son
                    <br />
                    <em className="text-amber">a few games.</em>
                  </>
                }
              />
            </Reveal>

            <Reveal>
              <p className="mb-12 max-w-2xl text-lg leading-relaxed text-muted">
                There are 10 now. (I got a little carried away.) In one of
                them, you collect slices of pizza as you run. Two slices make
                a quarter, four make a half and a whole pizza gives you a
                speed boost. I figured I could sneak in a little math.
              </p>
            </Reveal>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  href: "/work",
                  label: "01",
                  title: "The work",
                  note: "Product launches, demos and patents",
                },
                {
                  href: "/about",
                  label: "02",
                  title: "The longer story",
                  note: "How I got into product",
                },
                {
                  href: "/personal",
                  label: "03",
                  title: "Family games",
                  note: "You’ll need the family password.",
                },
              ].map((card, i) => (
                <Reveal key={card.href} delay={i * 80}>
                  <Link
                    href={card.href}
                    className="group block border border-line p-6 transition-colors hover:border-amber/40 hover:bg-ink-2 sm:p-8"
                  >
                    <p className="mb-6 font-mono text-[11px] tracking-[0.2em] text-faint">
                      {card.label}
                    </p>
                    <p className="font-display text-2xl text-paper transition-colors group-hover:text-amber">
                      {card.title}
                    </p>
                    <p className="mt-2 text-sm text-muted">{card.note}</p>
                    <p className="mt-6 font-mono text-sm text-faint transition-all group-hover:translate-x-1 group-hover:text-amber">
                      →
                    </p>
                  </Link>
                </Reveal>
              ))}
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
