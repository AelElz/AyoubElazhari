"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { gsap } from "@/lib/gsap";
import { createStarGeometries } from "./geometry";

/*
 * "The cool Ayoub" transition: the footer's white star crouches, pops and
 * flips into polished silver (the loader's finish) while the page blurs and a
 * glow builds behind it. It spins to the centre as streaks of light rush past
 * (the jump into another world), then grows over the whole screen. Behind it
 * the cool page opens; the star shrinks back down, lands on that page's hero
 * star and bursts into the same glowing dots as the cool page's aura.
 * Runs in its own React root so it lives through the page change. Nothing
 * moves until the 3D scene has drawn its first frames, so the start is smooth.
 */

const FOV = 30;
const DEG = Math.PI / 180;
const WHITE = new THREE.Color("#ffffff");
const SILVER = new THREE.Color("#e4e4ea");
const SILVER_RIM = new THREE.Color("#c4c5cc");

export type WarpFrom = { x: number; y: number; w: number };
type State = {
  flip: number;
  chrome: number;
  k: number;
  spin: number;
  grow: number;
  to: WarpFrom | null;
  l: number;
  /** halo behind the star, 0–1 */
  glow: number;
  /** light streaks rushing out, 0–1 */
  warp: number;
  /** the star is handed over to the cool page's own hero star */
  hide: boolean;
  /** where the star is on screen (CSS px) and its radius */
  px: number;
  py: number;
  pr: number;
};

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

/** The cool page's soft white halo (three/CoolStars.tsx). */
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

/** Calls onReady once the scene (geometry, materials, studio lights) has drawn a few frames. */
function Ready({ onReady }: { onReady: () => void }) {
  const n = useRef(0);
  const done = useRef(false);
  useFrame(() => {
    if (done.current || ++n.current < 3) return;
    done.current = true;
    onReady();
  });
  return null;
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
  const glow = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        map: makeGlow(),
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        opacity: 0,
      }),
    [],
  );
  const g = useRef<THREE.Group>(null!);
  const halo = useRef<THREE.Mesh>(null!);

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
    S.px = x;
    S.py = y;
    S.pr = R;
    g.current.visible = !S.hide;
    g.current.position.set(x - vw / 2, vh / 2 - y, 0);
    g.current.scale.set(R, R, R);
    g.current.rotation.set(0, S.flip, -S.spin * DEG);

    // the halo faces the camera, behind the star, and breathes
    const t = state.clock.elapsedTime;
    const h = R * (4.6 + Math.sin(t * 2.4) * 0.35 + S.warp * 1.2);
    halo.current.position.set(x - vw / 2, vh / 2 - y, -R);
    halo.current.scale.set(h, h, 1);
    glow.opacity = S.glow;
    halo.current.visible = S.glow > 0.003;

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
    <>
      <mesh ref={halo} material={glow} visible={false} renderOrder={-1}>
        <planeGeometry args={[1, 1]} />
      </mesh>
      <group ref={g}>
        <mesh geometry={geo.body} material={body} />
        <mesh geometry={geo.ring} material={rim} />
      </group>
    </>
  );
}

/** The cool page's hero star, once that page is on screen. */
function heroStar(): WarpFrom | null {
  const el = document.querySelector<HTMLElement>(".c-star-hero");
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return r.width ? { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width } : null;
}

type Streak = { a: number; d: number; v: number; age: number };
type Dot = { x: number; y: number; vx: number; vy: number; age: number; life: number; r: number; tw: number };

export default function StarWarp({
  from,
  onReady,
  onCovered,
  onDone,
}: {
  from: WarpFrom;
  onReady?: () => void;
  onCovered: () => void;
  onDone: () => void;
}) {
  const veil = useRef<HTMLDivElement>(null);
  const lines = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const S = useMemo<State>(
    () => ({
      flip: 0,
      chrome: 0,
      k: 0,
      spin: 0,
      grow: 1,
      to: null,
      l: 0,
      glow: 0,
      warp: 0,
      hide: false,
      px: from.x,
      py: from.y,
      pr: from.w * 0.485,
    }),
    [from],
  );
  const cb = useRef({ onReady, onCovered, onDone });
  cb.current = { onReady, onCovered, onDone };
  // phones: a lighter blur, fewer streaks and a lower pixel ratio keep it smooth
  const [small] = useState(() => typeof window !== "undefined" && window.innerWidth < 768);

  useEffect(() => {
    if (!ready) return;
    cb.current.onReady?.();

    const v = { blur: 0, dark: 0 };
    const maxBlur = small ? 9 : 16;
    let lastBlur = -1;
    const paint = () => {
      const el = veil.current;
      if (!el) return;
      // the blur is the costly part: only touch it when it visibly changes
      const bl = Math.round(v.blur * 2) / 2;
      if (bl !== lastBlur) {
        lastBlur = bl;
        const b = bl > 0 ? `blur(${bl}px)` : "none";
        el.style.backdropFilter = b;
        el.style.setProperty("-webkit-backdrop-filter", b);
      }
      el.style.backgroundColor = `rgba(11, 11, 11, ${Math.min(1, (v.blur / maxBlur) * 0.5 + v.dark).toFixed(3)})`;
    };

    // ── light streaks and the landing burst, on a 2D canvas under the star ──
    const cv = lines.current!;
    const ctx = cv.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio || 1, small ? 1.5 : 2);
    const W = window.innerWidth;
    const H = window.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    const reach = Math.hypot(W, H);
    const spawn = (s: Streak, fresh: boolean) => {
      s.a = Math.random() * Math.PI * 2;
      s.v = 0.55 + Math.random() * 0.9;
      s.d = fresh ? S.pr * 0.8 + Math.random() * reach * 0.55 : S.pr * 0.7 + Math.random() * Math.min(W, H) * 0.12;
      s.age = fresh ? Math.random() : 0;
      return s;
    };
    const streaks: Streak[] = Array.from({ length: small ? 80 : 150 }, () => spawn({ a: 0, d: 0, v: 1, age: 0 }, true));
    const dots: Dot[] = [];
    const burst = (at: WarpFrom) => {
      const n = small ? 46 : 80;
      const k = Math.max(0.6, at.w / 120);
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2;
        const sp = (220 + Math.random() * 760) * k;
        dots.push({
          x: at.x + Math.cos(a) * at.w * 0.3,
          y: at.y + Math.sin(a) * at.w * 0.3,
          vx: Math.cos(a) * sp,
          vy: Math.sin(a) * sp,
          age: 0,
          life: 0.9 + Math.random() * 0.9,
          r: 0.7 + Math.random() * 1.5,
          tw: Math.random() * Math.PI * 2,
        });
      }
    };

    let prev = performance.now();
    const draw = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - prev) / 1000);
      prev = now;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";

      const w = S.warp;
      if (w > 0.002) {
        const cx = S.px;
        const cy = S.py;
        for (const s of streaks) {
          const speed = (40 + 2400 * w * w) * s.v * (0.35 + s.d / (Math.min(W, H) * 0.5));
          s.d += speed * dt;
          s.age += dt;
          if (s.d > reach) spawn(s, false);
          const tail = Math.max(1, Math.min(s.d - S.pr * 0.5, speed * (0.02 + 0.05 * w)));
          const al = w * Math.min(1, s.age * 3) * Math.min(1, (s.d - S.pr * 0.6) / 80);
          if (al <= 0.01) continue;
          const ca = Math.cos(s.a);
          const sa = Math.sin(s.a);
          ctx.strokeStyle = `rgba(255,255,255,${(al * 0.85).toFixed(3)})`;
          ctx.lineWidth = 0.6 + s.v * (0.8 + w);
          ctx.beginPath();
          ctx.moveTo(cx + ca * (s.d - tail), cy + sa * (s.d - tail));
          ctx.lineTo(cx + ca * s.d, cy + sa * s.d);
          ctx.stroke();
        }
      }

      // landing burst: the cool page's aura dots, thrown out and slowing down
      const t = now / 1000;
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.age += dt;
        if (d.age >= d.life) {
          dots.splice(i, 1);
          continue;
        }
        const drag = Math.exp(-3.2 * dt);
        d.vx *= drag;
        d.vy = d.vy * drag - 14 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        const life = d.age / d.life;
        const al = Math.min(1, life * 8) * (1 - life) * (0.6 + 0.4 * Math.sin(t * 9 + d.tw));
        ctx.fillStyle = `rgba(255,255,255,${(al * 0.18).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r * 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = `rgba(255,255,255,${al.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    gsap.ticker.add(draw);

    // big enough that the star's face covers the whole screen
    const cover = (1.7 * Math.hypot(W, H)) / Math.max(20, from.w);
    const html = document.documentElement;
    let land: gsap.core.Timeline | null = null;
    let wait = 0;

    const arrive = () => {
      const to = heroStar();
      if (!to && wait++ < 180) return void requestAnimationFrame(arrive);
      const at = to ?? { x: W / 2, y: H / 2, w: from.w };
      S.to = at;
      S.warp = 0;
      v.blur = 0;
      land = gsap.timeline({
        onUpdate: paint,
        onComplete: () => {
          delete html.dataset.warp;
          cb.current.onDone();
        },
      });
      land
        .to(S, { grow: at.w / from.w, duration: 1.45, ease: "expo.out" }, 0)
        .to(S, { l: 1, duration: 1.45, ease: "power3.out" }, 0)
        // ends on a whole turn of the star's points, so it matches the page's star
        .to(S, { spin: 1440, duration: 1.6, ease: "power3.out" }, 0)
        .to(v, { dark: 0, duration: 0.9, ease: "power2.out" }, 0.25)
        // touchdown: a flash of glow and the aura bursts out of the star
        .to(S, { glow: 1, duration: 0.18, ease: "power2.out" }, 1.0)
        .call(() => burst(at), [], 1.05)
        .to(S, { glow: 0, duration: 0.9, ease: "power2.inOut" }, 1.2)
        .call(
          () => {
            // hand over to the cool page's own chrome star
            S.hide = true;
            delete html.dataset.warp;
          },
          [],
          1.7,
        )
        .to({}, { duration: 0.1 }, 2.0);
    };

    const tl = gsap.timeline({ onUpdate: paint });
    tl
      // the star crouches, then pops as it flips into chrome
      .to(S, { grow: 0.8, duration: 0.22, ease: "power2.in" }, 0)
      .to(S, { grow: 1.45, duration: 0.7, ease: "back.out(2.4)" }, 0.22)
      .to(S, { flip: Math.PI * 2, duration: 1.25, ease: "power3.inOut" }, 0.1)
      .to(S, { chrome: 1, duration: 0.9, ease: "power2.inOut" }, 0.2)
      .to(v, { blur: maxBlur, duration: 1.0, ease: "power2.out" }, 0)
      .to(S, { glow: 0.85, duration: 0.8, ease: "power2.out" }, 0.3)
      // to the centre, spinning faster, as the light starts to rush past
      .to(S, { k: 1, duration: 1.0, ease: "power3.inOut" }, 0.95)
      .to(S, { spin: 540, duration: 1.55, ease: "power2.in" }, 0.95)
      .to(S, { warp: 1, duration: 1.2, ease: "power2.in" }, 0.9)
      .to(S, { glow: 1, duration: 0.6, ease: "power1.in" }, 1.6)
      // then it fills the screen
      .to(S, { grow: cover, duration: 1.0, ease: "expo.in" }, 1.55)
      .to(v, { dark: 1, duration: 0.35, ease: "power1.in" }, 2.15)
      .call(
        () => {
          // the star holds the screen: open the cool page behind it, then land
          html.dataset.warp = "on";
          cb.current.onCovered();
          requestAnimationFrame(arrive);
        },
        [],
        2.55,
      );
    return () => {
      tl.kill();
      land?.kill();
      gsap.ticker.remove(draw);
      delete html.dataset.warp;
    };
  }, [ready, S, from.w, small]);

  return (
    <div className="star-warp" aria-hidden>
      <div className="star-warp-veil" ref={veil} />
      <canvas className="star-warp-lines" ref={lines} />
      <Canvas
        flat
        dpr={small ? [1, 1.25] : [1, 1.75]}
        gl={{ antialias: true, alpha: true, stencil: false, powerPreference: "high-performance" }}
        camera={{ fov: FOV, position: [0, 0, 2000], near: 1, far: 12000 }}
        style={{ position: "absolute", inset: 0 }}
      >
        <CameraRig />
        <ambientLight intensity={0.55} />
        <directionalLight position={[400, 900, 1400]} intensity={1.3} />
        <directionalLight position={[-900, -200, 600]} intensity={0.35} />
        <Studio />
        <Star from={from} S={S} />
        <Ready onReady={() => setReady(true)} />
      </Canvas>
    </div>
  );
}
