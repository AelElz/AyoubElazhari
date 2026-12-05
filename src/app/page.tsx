import { Header } from "@/components/Header";
import { SmoothScroll } from "@/components/SmoothScroll";
import { WebGL } from "@/components/WebGL";
import { Intro } from "@/sections/Intro";
import { ContactPrint } from "@/sections/ContactPrint";
import { Portrait } from "@/sections/Portrait";
import { Footer } from "@/sections/Footer";

export default function Home() {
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
