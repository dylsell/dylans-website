import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Nav from "../../components/Nav";
import Footer from "../../components/Footer";
import { launches } from "../launches";
import Film from "../Film";
import { stories } from "./stories";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return launches.map(({ slug }) => ({ slug }));
}

async function getLaunch({ params }: Props) {
  const { slug } = await params;
  return launches.find((item) => item.slug === slug) ?? notFound();
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const launch = await getLaunch(props);
  const title = launch.title + " at HubSpot";
  return {
    title,
    description: launch.summary,
    openGraph: {
      title,
      description: launch.summary,
      url: "/work/" + launch.slug,
      images: ["/work/" + launch.slug + ".jpg"],
      type: "article",
    },
  };
}

export default async function LaunchPage(props: Props) {
  const launch = await getLaunch(props);
  const next = launches[launches.indexOf(launch) + 1];
  const Story = stories[launch.slug];
  return (
    <>
      <Nav />
      <main className="mx-auto min-h-screen max-w-[54rem] px-6 pt-28 pb-24 sm:px-12 sm:pt-36">
        <article>
          <header className="mb-9">
            <div className="mb-7 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.19em]">
              <Link href="/work" className="text-muted hover:text-amber">
                ← Work
              </Link>
              <span className="text-amber">HubSpot · {launch.year}</span>
            </div>
            <h1 className="mb-5 font-display text-[clamp(3.35rem,10vw,6rem)] leading-none tracking-tight">
              {launch.title}
              <em className="text-amber">.</em>
            </h1>
            <p className="max-w-2xl text-lg leading-relaxed text-paper/75 sm:text-xl">
              {launch.intro}
            </p>
          </header>
          <figure className="mb-12">
            <Film launch={launch} />
            <figcaption className="mt-4 flex flex-wrap items-baseline justify-between gap-3 text-sm text-muted">
              <span>{launch.caption}</span>
              {launch.talk && (
                <Link
                  className="shrink-0 text-amber hover:underline"
                  href={"/work/product-launch-talks#" + launch.slug}
                >
                  Full talk →
                </Link>
              )}
            </figcaption>
          </figure>
          <div className="space-y-14">
            <Story />
          </div>
        </article>
        <nav
          aria-label="More work"
          className="mt-16 flex items-center justify-between gap-5 border-t border-line pt-7"
        >
          <Link className="text-sm text-muted hover:text-amber" href="/work">
            ← All work
          </Link>
          <Link
            className="text-right font-display text-2xl hover:text-amber sm:text-3xl"
            href={next ? "/work/" + next.slug : "/work/product-launch-talks"}
          >
            {next?.title ?? "Product launch talks"}{" "}
            <span className="text-amber">→</span>
          </Link>
        </nav>
      </main>
      <Footer />
    </>
  );
}
