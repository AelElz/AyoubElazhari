"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { artToScreen, revealRadius, store } from "@/lib/store";
import { createStarGeometries } from "./geometry";

const DEG = Math.PI / 180;
const WHITE = new THREE.Color("#ffffff");
const GLASS_ON_WHITE = new THREE.Color("#c9c9c9");
const RIM_ON_WHITE = new THREE.Color("#a3a3a3");
/* Sterling silver for the opening loader: bright, cold, mirror-polished. */
const SILVER = new THREE.Color("#e4e4ea");
const SILVER_RIM = new THREE.Color("#c4c5cc");

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/**
 * The star that travels through the whole intro: solid white next to "ideas",
 * frosted glass beside the name, then the portal that reveals the photo.
 * It spins with the scroll position and leans with scroll speed and the pointer.
 */
export function HeroStar() {
  const root = useRef<THREE.Group>(null!);
  const tilt = useRef<THREE.Group>(null!);
  const spinGroup = useRef<THREE.Group>(null!);
  const flipGroup = useRef<THREE.Group>(null!);
  const spin = useRef(0);
  const vel = useRef(0);

  const geo = useMemo(() => createStarGeometries(), []);
  const body = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: "#ffffff",
        roughness: 0.38,
        transmission: 0,
        thickness: 0.45,
        ior: 1.32,
        clearcoat: 1,
        clearcoatRoughness: 0.2,
        emissive: "#ffffff",
        emissiveIntensity: 1,
        envMapIntensity: 1.1,
        transparent: true,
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
      }),
    [],
  );

  useFrame((state, dt) => {
    const st = store.star;
    const p = store.portrait;
    const { vw, vh } = store;
    // The open service panel pulls the star to its own spot without touching the scroll values.
    const f = st.focus;
    const sx = st.x + (st.to.x - st.x) * f;
    const sy = st.y + (st.to.y - st.y) * f;
    const rot = st.rot + (st.to.rot - st.rot) * f;
    const hero = artToScreen(sx, sy);
    // The opening loader holds the star big at the centre, then lets it fly to its spot.
    const L = st.loader;
    const x = hero.x + (vw / 2 - hero.x) * L;
    const y = hero.y + (vh / 2 - hero.y) * L;

    let R = (st.size + (st.to.size - st.size) * f) * store.s * 0.485;
    R += (Math.min(vw, vh) * 0.13 - R) * L;
    let alpha = 1;
    if (p.reveal > 0.0001) {
      R = revealRadius(p.reveal);
      alpha = 1 - smooth(0.12, 0.55, p.reveal);
    }
    R *= st.intro;

    const g = root.current;
    g.visible = alpha > 0.01 && R > 0.5;
    if (!g.visible) return;
    g.position.set(x - vw / 2, vh / 2 - y, 0);
    g.scale.set(R, R, R);

    // Spin with scroll; lean with scroll velocity and the pointer.
    const lenis = store.lenis;
    const scroll = lenis ? lenis.scroll : window.scrollY;
    // Frame-rate independent smoothing (critically damped feel, no overshoot).
    const step = Math.min(dt, 0.1);
    const ease = (rate: number) => 1 - Math.exp(-step * rate);
    // Lenis velocity is noisy frame to frame: smooth it before it touches the star.
    vel.current += ((lenis ? lenis.velocity : 0) - vel.current) * ease(4);
    if (store.snap > 0) {
      // a page cut jumped the scroll: take the new spin directly
      store.snap -= 1;
      vel.current = 0;
      spin.current = scroll * 0.045;
    }
    const v = vel.current;
    if (!store.reducedMotion) {
      const target = scroll * 0.045 + THREE.MathUtils.clamp(v * 0.5, -18, 18);
      spin.current += (target - spin.current) * ease(5);
      const t = state.clock.elapsedTime;
      const tx = THREE.MathUtils.clamp(v * 0.006, -0.25, 0.25) + store.pointer.y * 0.12 + Math.sin(t * 0.6) * 0.04;
      const ty = store.pointer.x * 0.18 + Math.cos(t * 0.45) * 0.05;
      tilt.current.rotation.x += (tx - tilt.current.rotation.x) * ease(3);
      tilt.current.rotation.y += (ty - tilt.current.rotation.y) * ease(3);
    } else {
      spin.current = 0;
    }
    st.spin = spin.current;
    spinGroup.current.rotation.z = -(rot + spin.current) * DEG;
    flipGroup.current.rotation.y = st.flip;

    // Material: solid white → frosted glass → grey glass on white.
    body.transmission = st.morph;
    body.emissiveIntensity = (1 - st.morph) * 0.95;
    body.color.copy(WHITE).lerp(GLASS_ON_WHITE, st.light);
    body.opacity = alpha;
    rim.color.copy(WHITE).lerp(RIM_ON_WHITE, st.light);
    rim.emissiveIntensity = 0.6 * (1 - st.light);

    // Loader finish: polished silver that reflects the studio lights as it turns.
    const c = st.chrome;
    if (c > 0.0001) {
      // Mostly metal with a little body light kept, so the face reads bright
      // silver on black instead of mirroring the dark room.
      body.color.lerp(SILVER, c);
      body.metalness = 0.82 * c;
      body.roughness = 0.38 + (0.2 - 0.38) * c;
      body.emissiveIntensity = body.emissiveIntensity * (1 - c) + 0.07 * c;
      body.envMapIntensity = 1.1 + 2.9 * c;
      rim.color.lerp(SILVER_RIM, c);
      rim.metalness = 0.05 + 0.95 * c;
      rim.roughness = 0.28 + (0.14 - 0.28) * c;
      rim.emissiveIntensity *= 1 - c;
      rim.envMapIntensity = 1 + 3 * c;
    } else if (body.metalness !== 0) {
      body.metalness = 0;
      body.roughness = 0.38;
      body.envMapIntensity = 1.1;
      rim.metalness = 0.05;
      rim.roughness = 0.28;
      rim.envMapIntensity = 1;
    }
    rim.opacity = alpha * (0.35 + 0.65 * st.morph);
  });

  return (
    <group ref={root}>
      <group ref={tilt}>
        <group ref={flipGroup}>
          <group ref={spinGroup}>
            <mesh geometry={geo.body} material={body} />
            <mesh geometry={geo.ring} material={rim} />
          </group>
        </group>
      </group>
    </group>
  );
}
