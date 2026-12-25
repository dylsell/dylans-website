import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Bradley’s Wildlight",
  description: "Team up with a wild friend, explore five islands and find all 150 creatures.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
