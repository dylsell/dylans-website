import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Baker Hill Mini Golf • Bradley’s Arcade",
  description: "Putt all 18 holes at Baker Hill with Nelly.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
