"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { createStarGeometries } from "./geometry";

/*
 * The cool page's stars: the loader's polished sterling-silver star (same
 * geometry, material and studio lights as HeroStar at chrome = 1), drawn over
 * each [data-star] placeholder. They pop in as they scroll into view, turn with
 * the scroll (every other one the other way) and lean towards the pointer.
 */

const FOV = 30;
const DEG = Math.PI / 180;
const backOut = (t: number) => {
  const c = 1.70158;
  return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
};

/** Renders from the GSAP ticker, after Lenis, so the stars and the scroll share one frame. */
function Driver() {
  const advance = useThree((s) => s.advance);
  useEffect(() => {
    const tick = () => advance(performance.now() / 1000);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance]);
  return null;
}

/** A soft white halo texture for the glowing stars. */
function makeGlow() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  r.addColorStop(0, "rgba(255,255,255,0.9)");
  r.addColorStop(0.22, "rgba(255,255,255,0.5)");
  r.addColorStop(0.55, "rgba(255,255,255,0.12)");
  r.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** 1 world unit = 1 CSS pixel on the z = 0 plane (as on the home page). */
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

function Stars({ els }: { els: HTMLElement[] }) {
  const geo = useMemo(() => createStarGeometries(), []);
  // HeroStar's loader finish (chrome = 1)
  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#e4e4ea",
        metalness: 0.82,
        roughness: 0.2,
        ior: 1.32,
        clearcoat: 1,
        clearcoatRoughness: 0.2,
        emissive: "#ffffff",
        emissiveIntensity: 0.07,
        envMapIntensity: 4,
      }),
    [],
  );
  const rim = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#c4c5cc",
        metalness: 1,
        roughness: 0.14,
        envMapIntensity: 4,
        transparent: true,
        opacity: 0.35,
      }),
    [],
  );
  const glow = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeGlow(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    [],
  );
  const floats = useMemo(() => els.map((el) => el.hasAttribute("data-float")), [els]);
  const groups = useRef<(THREE.Group | null)[]>([]);
  const halos = useRef<(THREE.Mesh | null)[]>([]);
  const pop = useRef(els.map(() => 0));
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useFrame((state, dt) => {
    const { width: vw, height: vh } = state.size;
    const scroll = window.scrollY;
    const t = state.clock.elapsedTime;
    els.forEach((el, i) => {
      const g = groups.current[i];
      if (!g) return;
      // the footer's star is landing here (StarWarp): hold this one until it has
      if (document.documentElement.dataset.warp && el.classList.contains("c-star-hero")) {
        el.classList.add("is-in");
        pop.current[i] = 1;
        g.visible = false;
        return;
      }
      const target = el.classList.contains("is-in") ? 1 : 0;
      pop.current[i] = reduce ? target : THREE.MathUtils.clamp(pop.current[i] + (target ? dt / 1.2 : -dt), 0, 1);
      const p = pop.current[i];
      const r = el.getBoundingClientRect();
      const R = r.width * 0.485 * Math.max(0.001, backOut(p));
      g.visible = p > 0.001 && r.bottom > -r.height && r.top < vh + r.height;
      if (!g.visible) return;
      const f = floats[i] && !reduce;
      // floating stars drift on slow loops around their spot
      const dx = f ? Math.cos(t * 0.5 + i * 1.3) * r.width * 0.18 : 0;
      const dy = f ? Math.sin(t * 0.7 + i * 1.7) * r.width * 0.22 : 0;
      g.position.set(r.left + r.width / 2 - vw / 2 + dx, vh / 2 - (r.top + r.height / 2) + dy, 0);
      g.scale.set(R, R, R);
      const dir = i % 2 ? 1 : -1;
      const spin = reduce ? 0 : scroll * 0.045 * dir + (f ? t * 12 * dir : 0);
      const sway = f ? 0.55 : 0.04;
      g.rotation.set(
        reduce ? 0 : state.pointer.y * 0.12 + Math.sin(t * 0.6 + i) * sway,
        reduce ? 0 : state.pointer.x * 0.18 + Math.cos(t * 0.45 + i) * sway * 1.2,
        -(spin + (1 - p) * -140) * DEG,
      );
      const h = halos.current[i];
      if (h) {
        h.visible = floats[i];
        // the halo stays facing the camera and breathes
        h.rotation.set(-g.rotation.x, -g.rotation.y, 0);
        h.rotation.order = "YXZ";
        h.scale.setScalar(4.6 + (reduce ? 0 : Math.sin(t * 1.4 + i) * 0.6));
      }
    });
  });

  return (
    <>
      {els.map((el, i) => (
        <group key={i} ref={(g) => void (groups.current[i] = g)}>
          <mesh ref={(m) => void (halos.current[i] = m)} material={glow} position={[0, 0, -0.6]} visible={false}>
            <planeGeometry args={[1, 1]} />
          </mesh>
          <mesh geometry={geo.body} material={body} />
          <mesh geometry={geo.ring} material={rim} />
        </group>
      ))}
    </>
  );
}

export default function CoolStars({ root }: { root: HTMLElement }) {
  const els = useMemo(() => [...root.querySelectorAll<HTMLElement>("[data-star]")], [root]);
  return (
    <Canvas
      frameloop="never"
      flat
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, stencil: false }}
      camera={{ fov: FOV, position: [0, 0, 2000], near: 1, far: 12000 }}
      onCreated={() => root.classList.add("c-gl")}
      className="c-stars"
      style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
    >
      <Driver />
      <CameraRig />
      <ambientLight intensity={0.55} />
      <directionalLight position={[400, 900, 1400]} intensity={1.3} />
      <directionalLight position={[-900, -200, 600]} intensity={0.35} />
      <Studio />
      <Stars els={els} />
    </Canvas>
  );
}
