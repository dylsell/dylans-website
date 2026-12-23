import type { Metadata } from "next";
import { ResolutionPal } from "@/app/scorecard/ResolutionPal";
import { Masthead } from "@/app/scorecard/Masthead";
import Link from "next/link";
import "@/app/scorecard/scorecard.css";

const title = "Resolution Pal · I rebuild the same app every year";
const description =
  "From a hundred hours on parental leave to a two-prompt rebuild. My annual experiment in coding with AI, told through the original footage, posts and working software.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/work/resolution-pal" },
  openGraph: {
    title,
    description,
    url: "/work/resolution-pal",
    images: ["/resolution-pal/december.jpg"],
    type: "article",
  },
};
export default function Page() {
  return (
    <div className="scorecard">
      <div className="wrap">
        <Masthead />
        <main className="journal">
          <Link className="textlink back" href="/#work">
            ← Selected work
          </Link>
          <ResolutionPal page />
        </main>
      </div>
    </div>
  );
}
