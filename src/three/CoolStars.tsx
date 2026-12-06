"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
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
  const groups = useRef<(THREE.Group | null)[]>([]);
  const pop = useRef(els.map(() => 0));
  const reduce = useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);

  useFrame((state, dt) => {
    const { width: vw, height: vh } = state.size;
    const scroll = window.scrollY;
    const t = state.clock.elapsedTime;
    els.forEach((el, i) => {
      const g = groups.current[i];
      if (!g) return;
      const target = el.classList.contains("is-in") ? 1 : 0;
      pop.current[i] = reduce ? target : THREE.MathUtils.clamp(pop.current[i] + (target ? dt / 1.2 : -dt), 0, 1);
      const p = pop.current[i];
      const r = el.getBoundingClientRect();
      const R = r.width * 0.485 * Math.max(0.001, backOut(p));
      g.visible = p > 0.001 && r.bottom > -r.height && r.top < vh + r.height;
      if (!g.visible) return;
      g.position.set(r.left + r.width / 2 - vw / 2, vh / 2 - (r.top + r.height / 2), 0);
      g.scale.set(R, R, R);
      const dir = i % 2 ? 1 : -1;
      const spin = reduce ? 0 : scroll * 0.045 * dir;
      g.rotation.set(
        reduce ? 0 : state.pointer.y * 0.12 + Math.sin(t * 0.6 + i) * 0.04,
        reduce ? 0 : state.pointer.x * 0.18 + Math.cos(t * 0.45 + i) * 0.05,
        -(spin + (1 - p) * -140) * DEG,
      );
    });
  });

  return (
    <>
      {els.map((el, i) => (
        <group key={i} ref={(g) => void (groups.current[i] = g)}>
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
      flat
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, stencil: false }}
      camera={{ fov: FOV, position: [0, 0, 2000], near: 1, far: 12000 }}
      onCreated={() => root.classList.add("c-gl")}
      className="c-stars"
      style={{ position: "fixed", inset: 0, pointerEvents: "none" }}
    >
      <CameraRig />
      <ambientLight intensity={0.55} />
      <directionalLight position={[400, 900, 1400]} intensity={1.3} />
      <directionalLight position={[-900, -200, 600]} intensity={0.35} />
      <Studio />
      <Stars els={els} />
    </Canvas>
  );
}
