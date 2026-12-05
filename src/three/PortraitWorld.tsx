"use client";

import { starDistance } from "./starDistance";

import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, useTexture } from "@react-three/drei";
import * as THREE from "three";
import { artToScreen, MOBILE_DROP, revealRadius, store } from "@/lib/store";
import { contactShadowTexture, shadowTexture } from "./textures";
import { createStarGeometries, roundedRectGeometry } from "./geometry";

/*
 * Everything here is laid out in Figma Frame 5 pixels (1920 wide, y down).
 * The root group converts them to screen space; y is negated per object.
 */

const DEG = Math.PI / 180;

const _v = new THREE.Vector3();
const _s = new THREE.Vector3();
/** Set the depth along the camera rays to preserve projected position and size. */
function layerAtDepth(obj: THREE.Object3D, radius: number, camZ: number, zt: number, amount = 1, side: "front" | "back" = "back") {
  if (amount <= 0) return;
  const parent = obj.parent;
  if (!parent) return;
  parent.updateWorldMatrix(true, false);
  _v.copy(obj.position).applyMatrix4(parent.matrixWorld);
  parent.getWorldScale(_s);
  const extent = radius * obj.scale.x * _s.x;
  const edge = side === "front" ? _v.z - extent : _v.z + extent;
  if (side === "front" ? edge >= zt : edge <= zt) return;
  const t = 1 + ((camZ - zt) / (camZ - edge) - 1) * Math.min(1, amount);
  _v.set(_v.x * t, _v.y * t, camZ + (_v.z - camZ) * t);
  parent.worldToLocal(_v);
  obj.position.copy(_v);
  obj.scale.multiplyScalar(t);
}

const PHOTO = { x: -172, y: 166, w: 2358, h: 4190 };
/** Frame 4 is Frame 5's ring scaled by 1/0.8104 around this point. */
const PIVOT = { x: 960, y: 1371, k: 1 / 0.8104 };
/** Orbit centre (behind the head). */
const C = { x: 905, y: 760 };


type Body = { i: number; x: number; y: number; z: number; scale: number; drift: number; foreground?: boolean };
type CardCfg = {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  rx: number;
  ry: number;
  rz: number;
  mobilePosition?: { x: number; y: number };
  body?: Body;
  /** Card picture; defaults to /images/projects/<id>.webp. */
  tex?: string;
};

const CARDS: CardCfg[] = [
  { id: "desk", mobilePosition: { x: 702, y: 361 }, x: 390, y: 854, z: -30, w: 370, h: 213, rx: 0.08, ry: 0.42, rz: 0.04 },
  { id: "language-center", tex: "/images/projects/web-design.webp", x: 575, y: 655, z: -150, w: 410, h: 235, rx: 0.06, ry: 0.5, rz: 0.09,
    body: { i: 1, foreground: true, x: 360, y: 1862, z: -90, scale: 1.3, drift: -1 } },
  { id: "ocp", x: 1290, y: 622, z: 40, w: 350, h: 202, rx: 0.06, ry: -0.42, rz: -0.06,
    body: { i: 0, x: 1585, y: 1500, z: 80, scale: 1.6, drift: 1 } },
  { id: "crowd", mobilePosition: { x: 1218, y: 416 }, x: 1452, y: 858, z: 120, w: 410, h: 236, rx: 0.02, ry: -1.02, rz: -0.03 },
  { id: "fikra", tex: "/images/projects/graphic-design.webp", x: 660, y: 1096, z: 200, w: 450, h: 341, rx: -0.2, ry: 0.36, rz: 0.04,
    body: { i: 3, x: 572, y: 2920, z: 110, scale: 1.25, drift: -1 } },
  { id: "hack-the-box", tex: "/images/projects/ui-ux-design.webp", x: 1128, y: 1120, z: 230, w: 500, h: 285, rx: -0.22, ry: -0.14, rz: -0.03,
    body: { i: 2, foreground: true, x: 1545, y: 2322, z: 110, scale: 1.2, drift: 1 } },
];

/** Grey glass stars from Frame 5: centre, inner size, CSS rotation (deg), depth. */
const STARS = [
  { x: 1302, y: 830, size: 157, rot: 26.83, z: -60 },
  { x: 116, y: 1210, size: 363, rot: -22.12, z: 40 },
  { x: 500, y: 1257, size: 165, rot: -30, z: 70 },
  { x: 1588, y: 1810, size: 363, rot: 30, z: 50 },
  { x: 1411, y: 2924, size: 363, rot: 30, z: -60 },
  { x: 650, y: 3310, size: 363, rot: -30, z: 60 },
];

const SIDE = [
  { tex: "/images/side/side-from-idea-to-launch.png", x: 222, y: 441, w: 592, h: 455, rz: 14.97, from: -1 },
  { tex: "/images/side/side-made-for-your-audience.png", x: 1700, y: 441, w: 567, h: 537, rz: -9.3, from: 1 },
];
const ARROWS = [
  { tex: "/figma/f5-arrow3.png", x: 266, y: 775, w: 324, h: 60.5, rot: 53.59 },
  { tex: "/figma/f5-arrow4.png", x: 1624, y: 733, w: 200, h: 27.5, rot: 125.13 },
];

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const backOut = (t: number) => {
  const c1 = 1.5;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

const photoVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const photoFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec2 uCenter;
  uniform float uR;
  uniform float uRot;
  uniform float uMask;
  uniform float uDpr;
  uniform float uViewH;
  varying vec2 vUv;

  ${starDistance}
  void main() {
    vec4 c = texture2D(uMap, vUv);
    float a = c.a;
    if (uMask > 0.5) {
      vec2 f = gl_FragCoord.xy / uDpr;
      vec2 p = vec2(f.x - uCenter.x, (uViewH - f.y) - uCenter.y);
      p.y = -p.y;
      float cs = cos(uRot), sn = sin(uRot);
      p = mat2(cs, sn, -sn, cs) * p;
      float d = sdStar5(p, uR, 0.382);
      a *= 1.0 - smoothstep(-1.5, 1.5, d);
    }
    if (a < 0.02) discard;
    gl_FragColor = vec4(c.rgb, a);
    #include <colorspace_fragment>
  }
`;

const arrowFrag = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uProgress;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    c.a *= 1.0 - smoothstep(uProgress - 0.04, uProgress, vUv.x);
    if (c.a < 0.01) discard;
    gl_FragColor = c;
    #include <colorspace_fragment>
  }
`;

export function PortraitWorld() {
  const dpr = useThree((s) => s.viewport.dpr);
  const camera = useThree((s) => s.camera);
  const root = useRef<THREE.Group>(null!);
  const rig = useRef<THREE.Group>(null!);
  const cardRefs = useRef<THREE.Group[]>([]);
  const starRefs = useRef<THREE.Group[]>([]);
  const sideRefs = useRef<THREE.Mesh[]>([]);
  const ground = useRef<THREE.Group>(null!);
  const shadows = useRef<THREE.Group>(null!);

  const photoTex = useTexture("/images/ayoub-portrait-4k-v4.webp", (t) => {
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
  });
  const cardTex = useTexture(CARDS.map((card) => card.tex ?? `/images/projects/${card.id}.webp`), (textures) => {
    textures.forEach((texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 8;
    });
  });
  const sideTex = useTexture(
    SIDE.map((s) => s.tex),
    (ts) => ts.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace)),
  );
  const arrowTex = useTexture(
    ARROWS.map((a) => a.tex),
    (ts) => ts.forEach((t) => (t.colorSpace = THREE.SRGBColorSpace)),
  );

  const assets = useMemo(() => {
    const star = createStarGeometries();
    const starRadius = Math.max(...[star.body, star.ring].map((geometry) => {
      geometry.computeBoundingSphere();
      const bounds = geometry.boundingSphere!;
      return bounds.center.length() + bounds.radius;
    }));
    const shadow = shadowTexture();
    const contact = contactShadowTexture();
    const mediaSlab = new THREE.MeshPhysicalMaterial({
      color: "#f4f4f4",
      roughness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.12,
      envMapIntensity: 1.1,
    });
    const starBody = new THREE.MeshPhysicalMaterial({
      color: "#b4b4b4",
      transmission: 0.8,
      roughness: 0.42,
      thickness: 0.45,
      ior: 1.3,
      clearcoat: 1,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.1,
    });
    const starRim = new THREE.MeshStandardMaterial({ color: "#9a9a9a", roughness: 0.3 });
    const groundBody = new THREE.MeshPhysicalMaterial({
      color: "#8d8d8d",
      transmission: 0.55,
      roughness: 0.5,
      thickness: 0.3,
      clearcoat: 1,
      clearcoatRoughness: 0.3,
      transparent: true,
    });
    const groundRim = new THREE.MeshStandardMaterial({ color: "#7c7c7c", roughness: 0.4, transparent: true });
    const shadowMat = new THREE.MeshBasicMaterial({
      color: "#000000",
      alphaMap: shadow,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
    });
    const faceGeo = new Map<string, THREE.BufferGeometry>();
    CARDS.forEach((c) => faceGeo.set(c.id, roundedRectGeometry(c.w - 16, c.h - 16, 10)));
    return { star, starRadius, shadow, contact, mediaSlab, starBody, starRim, groundBody, groundRim, shadowMat, faceGeo };
  }, []);

  const photoMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uMap: { value: photoTex },
          uCenter: { value: new THREE.Vector2() },
          uR: { value: 0 },
          uRot: { value: 0 },
          uMask: { value: 1 },
          uDpr: { value: 1 },
          uViewH: { value: 1 },
        },
        vertexShader: photoVert,
        fragmentShader: photoFrag,
        alphaToCoverage: true,
      }),
    [photoTex],
  );

  const arrowMats = useMemo(
    () =>
      arrowTex.map(
        (t) =>
          new THREE.ShaderMaterial({
            uniforms: { uMap: { value: t }, uProgress: { value: 0 } },
            vertexShader: photoVert,
            fragmentShader: arrowFrag,
            transparent: true,
            depthWrite: false,
          }),
      ),
    [arrowTex],
  );

  /* Project cards and side cards in black and white: saturation taken to 0 in the shader. */
  const cardMats = useMemo(() => cardTex.map((t) => mono(new THREE.MeshBasicMaterial({ map: t, toneMapped: false }))), [cardTex]);

  const sideMats = useMemo(
    () => sideTex.map((t) => mono(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }))),
    [sideTex],
  );

  const linkCorner = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const P = store.portrait;
    const el = P.el;
    const g = root.current;
    if (!el) {
      g.visible = false;
      return;
    }
    const rect = el.getBoundingClientRect();
    P.top = rect.top;
    P.height = rect.height;
    const { vw, vh, w } = store;
    g.visible = rect.top < vh + 50 && rect.bottom > -50;
    if (!g.visible) return;

    g.position.set(store.wx - vw / 2, vh / 2 - rect.top - (store.mobile ? MOBILE_DROP * w : 0), 0);
    g.scale.setScalar(w);

    // Frame 4 → Frame 5: the whole ring scene settles from 1.234× to 1×.
    const settle = easeInOut(clamp01(P.settle));
    const k = lerp(PIVOT.k, 1, settle);
    rig.current.scale.setScalar(k);

    // Photo reveal through the star.
    const c = artToScreen(store.star.x, store.star.y);
    const u = photoMat.uniforms;
    u.uCenter.value.set(c.x, c.y);
    u.uR.value = revealRadius(P.reveal) * 0.97;
    u.uRot.value = (store.star.rot + store.star.spin) * DEG;
    u.uMask.value = P.reveal >= 0.999 ? 0 : 1;
    u.uDpr.value = dpr;
    u.uViewH.value = vh;

    // Cards orbit in around the head, then some of them travel down the page.
    const links = el.getElementsByClassName("portrait-card-link");
    CARDS.forEach((cfg, i) => {
      const link = cfg.body ? links[cfg.body.i] as HTMLAnchorElement | undefined : undefined;
      const landed = !!cfg.body && P.migrate[cfg.body.i] >= 0.95;
      if (link && !landed && !link.hidden) link.hidden = true;
      const card = cardRefs.current[i];
      if (!card) return;
      const t = clamp01((P.orbit - i * 0.075) / 0.55);
      const e = easeOut(t);
      card.visible = e > 0.001;
      if (!card.visible) return;
      const position = (store.mobile && cfg.mobilePosition) || cfg;
      const dx = position.x - C.x;
      const a0 = Math.atan2(dx, cfg.z);
      const r0 = Math.hypot(dx, cfg.z);
      const a = a0 - (1 - e) * 2.7;
      const r = r0 * (0.45 + 0.55 * e);
      let px = C.x + Math.sin(a) * r;
      let pz = Math.cos(a) * r;
      let py = C.y + (position.y - C.y) * (0.5 + 0.5 * e);
      let sc = 0.25 + 0.75 * e;
      let ry = cfg.ry - (1 - e) * 2.7;
      let rz = cfg.rz;
      let rx = cfg.rx;
      let layerAmount = 0;
      if (cfg.body) {
        const m = easeInOut(clamp01(P.migrate[cfg.body.i]));
        layerAmount = easeInOut(clamp01(m / 0.3));
        if (m > 0) {
          const arc = Math.sin(Math.PI * m);
          // Leave the ring (undo the settle scale) and land in page space.
          const inv = 1 / k;
          const bx = PIVOT.x + (cfg.body.x - PIVOT.x) * inv;
          const by = PIVOT.y + (cfg.body.y - PIVOT.y) * inv;
          px = lerp(px, bx, m) + arc * cfg.body.drift * 140;
          py = lerp(py, by, m);
          pz = lerp(pz, cfg.body.z, m) + arc * 260;
          sc = lerp(sc, cfg.body.scale * inv, m);
          ry += arc * 0.55 * cfg.body.drift;
          rz += arc * 0.2 * cfg.body.drift;
          rx -= arc * 0.15;
        }
      }
      card.position.set(px, -py, pz);
      card.rotation.set(rx, ry, rz);
      card.scale.setScalar(sc);
      if (layerAmount > 0) {
        const radius = 0.5 * Math.hypot(cfg.w, cfg.h) + 12;
        const foreground = cfg.body?.foreground;
        layerAtDepth(card, radius, camera.position.z, (foreground ? 2 : -200) * w, layerAmount, foreground ? "front" : "back");
      }
      if (link && landed && cfg.body) {
        card.updateWorldMatrix(true, false);
        let left = vw, right = 0, top = vh, bottom = 0;
        for (const x of [-cfg.w * 0.46, cfg.w * 0.46]) {
          for (const y of [-cfg.h * 0.39, cfg.h * 0.39]) {
            linkCorner.set(x, y, 0).applyMatrix4(card.matrixWorld).project(camera);
            const sx = (1 + linkCorner.x) * vw / 2;
            const sy = (1 - linkCorner.y) * vh / 2;
            left = Math.min(left, sx);
            right = Math.max(right, sx);
            top = Math.min(top, sy);
            bottom = Math.max(bottom, sy);
          }
        }
        left = Math.max(0, left);
        right = Math.min(vw, right);
        if (!cfg.body.foreground) {
          const middle = (left + right) / 2;
          if (cfg.body.x < 960) right = middle;
          else left = middle;
        }
        const outside = right - left < 8 || bottom < 0 || top > vh;
        if (link.hidden !== outside) link.hidden = outside;
        if (!link.hidden) {
          link.style.left = `${left}px`;
          link.style.top = `${top - rect.top}px`;
          link.style.width = `${right - left}px`;
          link.style.height = `${bottom - top}px`;
        }
      }
    });

    // Side cards and arrows arrive with the settle.
    SIDE.forEach((s, i) => {
      const m = sideRefs.current[i];
      if (!m) return;
      const p = easeOut(clamp01((P.settle - 0.3) / 0.6));
      m.visible = !store.mobile && p > 0.001;
      m.position.set(s.x + (1 - p) * s.from * 420, -s.y + (1 - p) * 60, 80 - (1 - p) * 300);
      m.rotation.set(0, (1 - p) * s.from * -0.9, s.rz * DEG * (0.4 + 0.6 * p));
      sideMats[i].opacity = p;
    });
    arrowMats.forEach((mat, i) => {
      mat.uniforms.uProgress.value = store.mobile ? 0 : clamp01((P.settle - 0.6) / 0.35) * 1.05;
    });

    // Grey glass stars pop in as they scroll into view, then turn with the scroll.
    const scroll = store.lenis ? store.lenis.scroll : window.scrollY;
    STARS.forEach((s, i) => {
      const grp = starRefs.current[i];
      if (!grp) return;
      // the three stars in the first screen of Frame 5 pop with the settle; the rest as they scroll in
      const pop = i <= 2 ? clamp01((P.settle - 0.45 - i * 0.12) / 0.4) : clamp01(P.stars[i] ?? 0);
      const e = backOut(pop);
      grp.visible = pop > 0.001;
      if (!grp.visible) return;
      grp.position.set(s.x, -s.y, s.z);
      const R = s.size * 0.485 * Math.max(0.001, e);
      grp.scale.set(R, R, R);
      const dir = i % 2 ? 1 : -1;
      grp.rotation.set(
        Math.sin(scroll * 0.002 + i) * 0.25,
        Math.cos(scroll * 0.0016 + i) * 0.35,
        -(s.rot + (1 - pop) * -140 + (store.reducedMotion ? 0 : scroll * 0.03 * dir)) * DEG,
      );
      // The lower stars sit behind the trousers, even when a tip tilts towards the camera.
      if (i > 2) layerAtDepth(grp, assets.starRadius, camera.position.z, -20 * w);
    });

    // The ground star the figure stands on.
    const gp = easeOut(clamp01(P.ground));
    ground.current.visible = gp > 0.001;
    ground.current.position.set(1017, -4140, -120);
    ground.current.scale.setScalar(1120 * (0.6 + 0.4 * gp));
    assets.groundBody.opacity = gp;
    assets.groundRim.opacity = gp;
    ground.current.rotation.set(-1.12, 0, (scroll * 0.004 + (1 - gp) * 40) * DEG);
    // Its near half tilts towards the camera: push it behind the photo so the shoes stay on top.
    if (ground.current.visible) layerAtDepth(ground.current, assets.starRadius, camera.position.z, -20 * w);
    shadows.current.visible = gp > 0.001;
  });

  return (
    <group ref={root} visible={false}>
      <group ref={rig} position={[PIVOT.x, -PIVOT.y, 0]}>
        <group position={[-PIVOT.x, PIVOT.y, 0]}>
          {/* Photo (real head composited on the hoodie body) */}
          <mesh position={[PHOTO.x + PHOTO.w / 2, -(PHOTO.y + PHOTO.h / 2), 0]} material={photoMat}>
            <planeGeometry args={[PHOTO.w, PHOTO.h]} />
          </mesh>

          {/* 3D cards */}
          {CARDS.map((cfg, i) => (
              <group key={cfg.id} ref={(el) => void (el && (cardRefs.current[i] = el))} visible={false}>
                <mesh position={[18, -34, -40]} material={assets.shadowMat}>
                  <planeGeometry args={[cfg.w * 1.35, cfg.h * 1.45]} />
                </mesh>
                <RoundedBox
                  args={[cfg.w, cfg.h, 18]}
                  radius={9}
                  smoothness={4}
                  material={assets.mediaSlab}
                />
                <mesh geometry={assets.faceGeo.get(cfg.id)} position={[0, 0, 9.6]} material={cardMats[i]} />
              </group>
          ))}

          {/* Side cards + hand-drawn arrows */}
          {SIDE.map((s, i) => (
            <mesh key={s.tex} ref={(el) => void (el && (sideRefs.current[i] = el))} material={sideMats[i]} visible={false}>
              <planeGeometry args={[s.w, s.h]} />
            </mesh>
          ))}
          {ARROWS.map((a, i) => (
            <mesh key={a.tex} position={[a.x, -a.y, 60]} rotation={[0, 0, -a.rot * DEG]} material={arrowMats[i]}>
              <planeGeometry args={[a.w, a.h]} />
            </mesh>
          ))}

          {/* Grey glass stars */}
          {STARS.map((s, i) => (
            <group key={i} ref={(el) => void (el && (starRefs.current[i] = el))} position={[s.x, -s.y, s.z]} visible={false}>
              <mesh geometry={assets.star.body} material={assets.starBody} />
              <mesh geometry={assets.star.ring} material={assets.starRim} />
            </group>
          ))}
        </group>
      </group>

      {/* Ground star and contact shadows under the feet */}
      <group ref={ground} position={[1017, -4140, -120]} visible={false}>
        <mesh geometry={assets.star.body} material={assets.groundBody} />
        <mesh geometry={assets.star.ring} material={assets.groundRim} />
      </group>
      <group ref={shadows} visible={false}>
        <mesh position={[750, -4150, -8]}>
          <planeGeometry args={[560, 150]} />
          <meshBasicMaterial map={assets.contact} transparent depthWrite={false} />
        </mesh>
        <mesh position={[1300, -4120, -8]}>
          <planeGeometry args={[680, 170]} />
          <meshBasicMaterial map={assets.contact} transparent depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

/** Grayscale a basic material after its texture is sampled (Rec. 709 luminance). */
function mono<T extends THREE.Material>(mat: T): T {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <map_fragment>",
      "#include <map_fragment>\n diffuseColor.rgb = vec3(dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)));",
    );
  };
  return mat;
}
