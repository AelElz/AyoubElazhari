"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { starDistance } from "./starDistance";
import { artToScreen, revealRadius, store, markGLReady } from "@/lib/store";
import { media, mediaIsRemote } from "@/lib/media";

const VIDEO_ASPECT = 1920 / 1080;

const quadVert = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.9999, 1.0);
  }
`;

/* Separable 9-tap gaussian (linear-sampling offsets). Pass 1 reads the video with cover mapping. */
const blurFrag = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uDir;
  uniform vec2 uScale;
  uniform float uShift;
  uniform float uFromVideo;
  varying vec2 vUv;
  vec2 mapUv(vec2 uv) {
    if (uFromVideo < 0.5) return uv;
    return clamp(((uv - vec2(0.0, uShift)) - 0.5) * uScale + 0.5, 0.001, 0.999);
  }
  void main() {
    vec4 c = texture2D(tMap, mapUv(vUv)) * 0.2270270270;
    vec2 o1 = uDir * 1.3846153846;
    vec2 o2 = uDir * 3.2307692308;
    c += texture2D(tMap, mapUv(vUv + o1)) * 0.3162162162;
    c += texture2D(tMap, mapUv(vUv - o1)) * 0.3162162162;
    c += texture2D(tMap, mapUv(vUv + o2)) * 0.0702702703;
    c += texture2D(tMap, mapUv(vUv - o2)) * 0.0702702703;
    gl_FragColor = c;
  }
`;

/* Final background: sharp video ↔ frosted video, dimming, and the white sheet that rises in Frame 7. */
const bgFrag = /* glsl */ `
  uniform sampler2D uVideo;
  uniform sampler2D uBlurTex;
  uniform vec2 uScale;
  uniform vec2 uRes;
  uniform float uBlur;
  uniform float uDim;
  uniform float uShift;
  uniform float uSheet;
  uniform float uBlack;
  uniform float uFeather;
  uniform bool uDissolve;
  uniform vec2 uPrintBounds;
  uniform vec2 uStarCenter;
  uniform float uStarRadius;
  uniform float uStarAngle;
  ${starDistance}
  varying vec2 vUv;
  void main() {
    vec2 uv = clamp(((vUv - vec2(0.0, uShift)) - 0.5) * uScale + 0.5, 0.001, 0.999);
    vec3 col = texture2D(uVideo, uv).rgb;
    if (uBlur > 0.001) col = mix(col, texture2D(uBlurTex, vUv).rgb, uBlur);
    col = mix(col, vec3(1.0), 0.1 * uBlur);
    col *= 1.0 - uDim;
    col = mix(col, vec3(0.0), uBlack);
    float y = (1.0 - vUv.y) * uRes.y;
    // at rest the sheet's soft edge sits fully below the screen (no white band at the bottom)
    float top = (uRes.y + uFeather + 2.0) * (1.0 - uSheet);
    float m = uDissolve || uSheet >= 1.0 ? uSheet : smoothstep(top - uFeather, top + 1.5, y);
    col = mix(col, vec3(1.0), m);
    // Leave the DOM print visible through the canvas. The same star aperture
    // used by the portrait opens the white project backdrop over the print.
    if (y >= uPrintBounds.x && y < uPrintBounds.y) {
      vec2 p = vec2(vUv.x * uRes.x - uStarCenter.x, uStarCenter.y - y);
      float cs = cos(uStarAngle), sn = sin(uStarAngle);
      if (uStarRadius <= 0.0 || sdStar5(mat2(cs, sn, -sn, cs) * p, uStarRadius, 0.382) > 0.0) discard;
      col = vec3(1.0);
    }
    // the loader's black is see-through (premultiplied: col is already black there),
    // so the metal name behind the canvas shows; the star still draws on top
    gl_FragColor = vec4(col, 1.0 - uBlack);
    #include <colorspace_fragment>
  }
`;

export function Background() {
  const print = useRef<HTMLElement | null>(null);
  useEffect(() => { print.current = document.getElementById("contact-print"); }, []);
  const gl = useThree((s) => s.gl);
  const size = useThree((s) => s.size);

  const { video, videoTex, posterTex } = useMemo(() => {
    const video = document.createElement("video");
    // WebGL can only read a cross-origin video when it is fetched with CORS
    if (mediaIsRemote) video.crossOrigin = "anonymous";
    video.src = media(window.innerWidth < 900 ? "/video/background-720.mp4" : "/video/background-1080.mp4");
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");
    const videoTex = new THREE.VideoTexture(video);
    videoTex.colorSpace = THREE.SRGBColorSpace;
    // mipmaps let the small blur pass read a pre-averaged frame (no blocky aliasing)
    videoTex.generateMipmaps = true;
    videoTex.minFilter = THREE.LinearMipmapLinearFilter;
    const posterTex = new THREE.TextureLoader().load("/video/background-poster.jpg", () => {
      requestAnimationFrame(() => requestAnimationFrame(markGLReady));
    }, undefined, markGLReady);
    posterTex.colorSpace = THREE.SRGBColorSpace;
    posterTex.minFilter = THREE.LinearMipmapLinearFilter;
    return { video, videoTex, posterTex };
  }, []);

  const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false } as const;
  const rts = useMemo(() => [new THREE.WebGLRenderTarget(1, 1, rtOpts), new THREE.WebGLRenderTarget(1, 1, rtOpts)], []); // eslint-disable-line react-hooks/exhaustive-deps

  const blur = useMemo(() => {
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const material = new THREE.ShaderMaterial({
      uniforms: {
        tMap: { value: null },
        uDir: { value: new THREE.Vector2() },
        uScale: { value: new THREE.Vector2(1, 1) },
        uShift: { value: 0 },
        uFromVideo: { value: 1 },
      },
      vertexShader: quadVert,
      fragmentShader: blurFrag,
      depthTest: false,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { scene, camera, material };
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uVideo: { value: posterTex },
          uBlurTex: { value: rts[1].texture },
          uScale: { value: new THREE.Vector2(1, 1) },
          uRes: { value: new THREE.Vector2(1, 1) },
          uBlur: { value: 0 },
          uDim: { value: 0 },
          uShift: { value: 0 },
          uSheet: { value: 0 },
          uBlack: { value: 0 },
          uFeather: { value: 30 },
          uPrintBounds: { value: new THREE.Vector2() },
          uStarCenter: { value: new THREE.Vector2() },
          uStarRadius: { value: 0 },
          uStarAngle: { value: 0 },
          uDissolve: { value: false },
        },
        vertexShader: quadVert,
        fragmentShader: bgFrag,
        depthTest: false,
        depthWrite: false,
      }),
    [posterTex, rts],
  );

  useEffect(() => {
    const onReady = () => {
      material.uniforms.uVideo.value = videoTex;
    };
    video.addEventListener("loadeddata", onReady);
    if (!store.reducedMotion) video.play().catch(() => {});
    else video.addEventListener("loadeddata", () => video.pause(), { once: true });
    const unlock = () => {
      if (video.paused && !store.reducedMotion && store.bg.sheet < 0.999) video.play().catch(() => {});
    };
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("touchstart", unlock, { once: true, passive: true });
    return () => {
      video.removeEventListener("loadeddata", onReady);
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("touchstart", unlock);
      video.pause();
      video.removeAttribute("src");
      video.load();
      videoTex.dispose();
      posterTex.dispose();
      rts.forEach((rt) => rt.dispose());
    };
  }, [video, videoTex, posterTex, material, rts]);

  useEffect(() => {
    const w = Math.max(200, Math.round(size.width / 4));
    const h = Math.max(90, Math.round((w * size.height) / size.width));
    rts.forEach((rt) => rt.setSize(w, h));
    const rs = size.width / size.height;
    const scale = rs > VIDEO_ASPECT ? new THREE.Vector2(1, VIDEO_ASPECT / rs) : new THREE.Vector2(rs / VIDEO_ASPECT, 1);
    material.uniforms.uScale.value.copy(scale);
    blur.material.uniforms.uScale.value.copy(scale);
    material.uniforms.uRes.value.set(size.width, size.height);
  }, [size, rts, material, blur]);

  useFrame(() => {
    const { blur: b, dim, shift, sheet } = store.bg;
    const u = material.uniforms;
    const bounds = print.current?.getBoundingClientRect();
    u.uPrintBounds.value.set(bounds?.top ?? 0, bounds?.bottom ?? 0);
    if (bounds && bounds.top < size.height && bounds.bottom > 0) {
      const c = artToScreen(store.star.x, store.star.y);
      u.uStarCenter.value.set(c.x, c.y);
      u.uStarRadius.value = store.portrait.reveal > 0 ? revealRadius(store.portrait.reveal) * 0.97 : 0;
      u.uStarAngle.value = THREE.MathUtils.degToRad(store.star.rot + store.star.spin);
    }
    u.uBlur.value = b;
    u.uDim.value = dim;
    u.uShift.value = shift;
    u.uSheet.value = sheet;
    u.uBlack.value = store.bg.black;
    u.uFeather.value = 48 * store.s;
    u.uDissolve.value = store.mobile || store.reducedMotion;

    const covered = sheet >= 0.999;
    if (covered && !video.paused) video.pause();
    else if (!covered && video.paused && !store.reducedMotion && video.readyState >= 2) video.play().catch(() => {});

    if (b > 0.001 && !covered) {
      const bu = blur.material.uniforms;
      const [a, c] = rts;
      bu.uShift.value = shift;
      const px = (spread: number) => [spread / a.width, spread / a.height];
      const passes: [THREE.Texture, THREE.WebGLRenderTarget, number, number, number][] = [
        [u.uVideo.value, a, px(2)[0], 0, 1],
        [a.texture, c, 0, px(2)[1], 0],
        [c.texture, a, px(3.2)[0], 0, 0],
        [a.texture, c, 0, px(3.2)[1], 0],
      ];
      for (const [src, dst, dx, dy, fromVideo] of passes) {
        bu.tMap.value = src;
        bu.uDir.value.set(dx, dy);
        bu.uFromVideo.value = fromVideo;
        gl.setRenderTarget(dst);
        gl.render(blur.scene, blur.camera);
      }
      gl.setRenderTarget(null);
    }
  });

  return (
    <mesh renderOrder={-1000} frustumCulled={false} material={material}>
      <planeGeometry args={[2, 2]} />
    </mesh>
  );
}
