"use client";

import { Header } from "@/components/Header";
import { SmoothScroll } from "@/components/SmoothScroll";
import { WebGL } from "@/components/WebGL";
import { Intro } from "@/sections/Intro";
import { ContactPrint } from "@/sections/ContactPrint";
import { Portrait } from "@/sections/Portrait";
import { Footer } from "@/sections/Footer";

/** The full desktop experience (wide screens only, see DesktopOnly). */
export default function DesktopHome() {
  return (
    <>
      <SmoothScroll />
      <WebGL />
      <Header />
      <main>
        <Intro />
        <ContactPrint />
        <Portrait />
        <Footer />
      </main>
    </>
  );
}
