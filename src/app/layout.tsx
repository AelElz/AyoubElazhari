import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

/* Pinyon Script (SIL Open Font License), self-hosted so builds never need the network. */
const pinyon = localFont({
  src: "../fonts/PinyonScript-Regular-latin.woff2",
  weight: "400",
  style: "normal",
  variable: "--font-pinyon",
  display: "swap",
});

/* Pirata One (SIL Open Font License, see src/fonts/PirataOne-OFL.txt): the gothic
   lettering of the opening loader. preload so it is in before the loader starts. */
const pirata = localFont({
  src: "../fonts/PirataOne-Regular.ttf",
  weight: "400",
  style: "normal",
  variable: "--font-pirata",
  display: "block",
});

export const metadata: Metadata = {
  title: "Ayoub Elazhari — Designer, Engineer & Creative Director",
  description:
    "Ayoub Elazhari is a designer, software engineer and creative director. Web development, web design, UI/UX, graphic design, video editing and social media.",
};

export const viewport: Viewport = {
  themeColor: "#4e6951",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${pinyon.variable} ${pirata.variable}`}>
      <body>{children}</body>
    </html>
  );
}
