"use client";

import { Suspense, useEffect, useLayoutEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { Background } from "./Background";
import { HeroStar } from "./HeroStar";
import { PortraitWorld } from "./PortraitWorld";

const FOV = 30;

/** Renders from the GSAP ticker so Lenis, ScrollTrigger and WebGL update in the same frame. */
function Driver() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    // R3F's clock uses whatever unit advance() gets; give it seconds so delta/elapsedTime are in seconds.
    const tick = () => advance(performance.now() / 1000);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance]);
  return null;
}

/** Perspective camera placed so 1 world unit = 1 CSS pixel on the z = 0 plane. */
function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useLayoutEffect(() => {
    const z = size.height / 2 / Math.tan((FOV / 2) * (Math.PI / 180));
    camera.fov = FOV;
    camera.aspect = size.width / size.height;
    camera.position.set(0, 0, z);
    camera.near = Math.max(1, z * 0.05);
    camera.far = z * 6;
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size]);
  return null;
}

/** Studio lighting baked into an environment map (no network fetch). */
function Studio() {
  return (
    <Environment resolution={256} frames={1}>
      <color attach="background" args={["#202020"]} />
      <Lightformer intensity={2.2} position={[0, 5, 3]} rotation-x={Math.PI / 2.4} scale={[12, 4, 1]} />
      <Lightformer intensity={1.4} position={[-6, 1, 2]} rotation-y={Math.PI / 2} scale={[8, 4, 1]} />
      <Lightformer intensity={1.4} position={[6, 0, 2]} rotation-y={-Math.PI / 2} scale={[8, 4, 1]} />
      <Lightformer intensity={0.8} position={[0, -4, 4]} rotation-x={-Math.PI / 2.4} scale={[10, 3, 1]} />
      <Lightformer form="ring" intensity={2.5} position={[2, 2, 6]} scale={2.5} />
    </Environment>
  );
}

export default function Experience() {
  return (
    <Canvas
      frameloop="never"
      flat
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: FOV, position: [0, 0, 2000], near: 1, far: 12000 }}
      style={{ position: "absolute", inset: 0 }}
    >
      <Driver />
      <CameraRig />
      <ambientLight intensity={0.55} />
      <directionalLight position={[400, 900, 1400]} intensity={1.3} />
      <directionalLight position={[-900, -200, 600]} intensity={0.35} />
      <Studio />
      <Background />
      <HeroStar />
      <Suspense fallback={null}>
        <PortraitWorld />
      </Suspense>
    </Canvas>
  );
}
