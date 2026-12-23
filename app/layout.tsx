import type { Metadata } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrument = Instrument_Serif({
  variable: "--font-instrument",
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://www.dylansellberg.com"),
  title: {
    default: "Dylan Sellberg — Product, notes & side projects",
    template: "%s — Dylan Sellberg",
  },
  description:
    "I lead product for Samsara’s agent platform. Here’s what we’ve built at Samsara and what I worked on at HubSpot, from Custom Objects to Breeze.",
  openGraph: {
    title: "Dylan Sellberg — Product, notes & side projects",
    description:
      "A few things I’ve helped build, from ChatSpot and Breeze at HubSpot to Agent Studio at Samsara.",
    url: "https://www.dylansellberg.com",
    siteName: "Dylan Sellberg",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    creator: "@dylsell",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geist.variable} ${geistMono.variable} ${instrument.variable} antialiased grain`}
      >
        {children}
      </body>
    </html>
  );
}
