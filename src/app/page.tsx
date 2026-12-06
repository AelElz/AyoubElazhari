import { DesktopOnly } from "@/components/DesktopOnly";
import { MobileHome } from "@/mobile/MobileHome";

export default function Home() {
  return (
    <>
      {/* phones: light page, no WebGL (hidden by CSS from 768px up) */}
      <MobileHome />
      {/* wide screens: the full WebGL scene, loaded on the client only */}
      <DesktopOnly />
    </>
  );
}
