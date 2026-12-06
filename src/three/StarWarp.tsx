"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { createStarGeometries } from "./geometry";

/*
 * "The cool Ayoub" transition: the footer's white star turns to polished silver
 * as it flips (the loader's finish), the page blurs behind it, then the star
 * spins to the centre and grows over the whole screen. Behind it the cool page
 * opens; the star shrinks back down and lands on that page's hero star.
 * Runs in its own React root so it lives through the page change.
 */

const FOV = 30;
const DEG = Math.PI / 180;
const WHITE = new THREE.Color("#ffffff");
const SILVER = new THREE.Color("#e4e4ea");
const SILVER_RIM = new THREE.Color("#c4c5cc");

export type WarpFrom = { x: number; y: number; w: number };
type State = { flip: number; chrome: number; k: number; spin: number; grow: number; to: WarpFrom | null; l: number };

function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);
  useEffect(() => {
    const z = size.height / 2 / Math.tan((FOV / 2) * DEG);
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

/** Same studio as the home page. */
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

function Star({ from, S }: { from: WarpFrom; S: State }) {
  const geo = useMemo(() => createStarGeometries(), []);
  // HeroStar's materials: solid white, then the loader's silver as `chrome` goes to 1
  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.38,
        ior: 1.32,
        clearcoat: 1,
        clearcoatRoughness: 0.2,
        emissive: "#ffffff",
        emissiveIntensity: 0.95,
        envMapIntensity: 1.1,
      }),
    [],
  );
  const rim = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#ffffff",
        emissive: "#ffffff",
        emissiveIntensity: 0.6,
        roughness: 0.28,
        metalness: 0.05,
        transparent: true,
        opacity: 0.35,
      }),
    [],
  );
  const g = useRef<THREE.Group>(null!);

  useFrame((state) => {
    const { width: vw, height: vh } = state.size;
    let x = from.x + (vw / 2 - from.x) * S.k;
    let y = from.y + (vh / 2 - from.y) * S.k;
    // landing: from the centre onto the cool page's hero star
    if (S.to) {
      x = vw / 2 + (S.to.x - vw / 2) * S.l;
      y = vh / 2 + (S.to.y - vh / 2) * S.l;
    }
    const R = from.w * 0.485 * S.grow;
    g.current.position.set(x - vw / 2, vh / 2 - y, 0);
    g.current.scale.set(R, R, R);
    g.current.rotation.set(0, S.flip, -S.spin * DEG);

    const c = S.chrome;
    body.color.copy(WHITE).lerp(SILVER, c);
    body.metalness = 0.82 * c;
    body.roughness = 0.38 + (0.2 - 0.38) * c;
    body.emissiveIntensity = 0.95 * (1 - c) + 0.07 * c;
    body.envMapIntensity = 1.1 + 2.9 * c;
    rim.color.copy(WHITE).lerp(SILVER_RIM, c);
    rim.metalness = 0.05 + 0.95 * c;
    rim.roughness = 0.28 + (0.14 - 0.28) * c;
    rim.emissiveIntensity = 0.6 * (1 - c);
    rim.envMapIntensity = 1 + 3 * c;
  });

  return (
    <group ref={g}>
      <mesh geometry={geo.body} material={body} />
      <mesh geometry={geo.ring} material={rim} />
    </group>
  );
}

/** The cool page's hero star, once that page is on screen. */
function heroStar(): WarpFrom | null {
  const el = document.querySelector<HTMLElement>(".c-star-hero");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null;
}

export default function StarWarp({
  from,
  onCovered,
  onDone,
}: {
  from: WarpFrom;
  onCovered: () => void;
  onDone: () => void;
}) {
  const veil = useRef<HTMLDivElement>(null);
  const S = useMemo<State>(() => ({ flip: 0, chrome: 0, k: 0, spin: 0, grow: 1, to: null, l: 0 }), []);
  const cb = useRef({ onCovered, onDone });
  cb.current = { onCovered, onDone };

  useEffect(() => {
    const v = { blur: 0, dark: 0 };
    const paint = () => {
      const el = veil.current;
      if (!el) return;
      const b = `blur(${v.blur.toFixed(1)}px)`;
      el.style.backdropFilter = b;
      el.style.setProperty("-webkit-backdrop-filter", b);
      el.style.backgroundColor = `rgba(11, 11, 11, ${Math.min(1, (v.blur / 16) * 0.45 + v.dark).toFixed(3)})`;
    };
    // big enough that the star's face covers the whole screen
    const cover = (1.7 * Math.hypot(window.innerWidth, window.innerHeight)) / Math.max(20, from.w);
    const html = document.documentElement;
    let land: gsap.core.Timeline | null = null;
    let wait = 0;

    const arrive = () => {
      const to = heroStar();
      if (!to && wait++ < 180) return void requestAnimationFrame(arrive);
      S.to = to ?? { x: window.innerWidth / 2, y: window.innerHeight / 2, w: from.w };
      v.blur = 0;
      land = gsap.timeline({
        onUpdate: paint,
        onComplete: () => {
          delete html.dataset.warp;
          cb.current.onDone();
        },
      });
      land
        .to(S, { grow: S.to.w / from.w, duration: 1.5, ease: "expo.out" }, 0)
        .to(S, { l: 1, duration: 1.5, ease: "power3.out" }, 0)
        .to(S, { spin: 1080, duration: 1.5, ease: "power3.out" }, 0)
        .to(v, { dark: 0, duration: 0.9, ease: "power2.out" }, 0.25);
    };

    const tl = gsap.timeline({ onUpdate: paint });
    tl.to(v, { blur: 16, duration: 1.2, ease: "power2.out" }, 0)
      .to(S, { flip: Math.PI * 2, duration: 1.5, ease: "power3.inOut" }, 0)
      .to(S, { chrome: 1, duration: 1.1, ease: "power2.inOut" }, 0.2)
      .to(S, { k: 1, duration: 1.1, ease: "power3.inOut" }, 1.15)
      .to(S, { spin: 540, duration: 1.45, ease: "power2.in" }, 1.25)
      .to(S, { grow: cover, duration: 1.1, ease: "expo.in" }, 1.6)
      .to(v, { dark: 1, duration: 0.4, ease: "power1.in" }, 2.3)
      .call(
        () => {
          // the star holds the screen: open the cool page behind it, then land
          html.dataset.warp = "on";
          cb.current.onCovered();
          requestAnimationFrame(arrive);
        },
        [],
        2.72,
      );
    return () => {
      tl.kill();
      land?.kill();
      delete html.dataset.warp;
    };
  }, [S, from.w]);

  return (
    <div className="star-warp" aria-hidden>
      <div className="star-warp-veil" ref={veil} />
      <Canvas
        flat
        dpr={[1, 1.75]}
        gl={{ antialias: true, alpha: true, stencil: false }}
        camera={{ fov: FOV, position: [0, 0, 2000], near: 1, far: 12000 }}
        style={{ position: "absolute", inset: 0 }}
      >
        <CameraRig />
        <ambientLight intensity={0.55} />
        <directionalLight position={[400, 900, 1400]} intensity={1.3} />
        <directionalLight position={[-900, -200, 600]} intensity={0.35} />
        <Studio />
        <Star from={from} S={S} />
      </Canvas>
    </div>
  );
}
