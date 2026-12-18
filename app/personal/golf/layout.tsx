import type { Metadata } from "next";
export const metadata: Metadata = { title: "Baker Hill Golf", robots: { index: false, follow: false } };
export default function GolfLayout({ children }: { children: React.ReactNode }) {
  return children;
}
