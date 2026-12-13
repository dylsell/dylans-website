import type { Metadata } from "next";
import "./_arcade/arcade.css";

export const metadata: Metadata = {
  title: "Bradley’s Arcade",
  robots: { index: false, follow: false },
};

export default function KidsLayout({ children }: { children: React.ReactNode }) {
  return <div className="arcade">{children}</div>;
}
