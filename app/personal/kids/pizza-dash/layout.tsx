import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "Bradley’s Pizza Dash",
  description: "Race with Nellie, grab pizza slices and chase paw coins from Tampa Bay to Rocket Reef.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
