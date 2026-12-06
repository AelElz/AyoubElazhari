"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { gsap } from "@/lib/gsap";

/*
 * The end of the cool page, pinned while you scroll: first the name, then the
 * glowing portrait rises out of the dark (blurred, larger, then sharp) and
 * covers it. Once it lands, the chrome stars around it pop in (three/CoolStars.tsx)
 * and an aura of tiny glowing dots starts to float off it.
 */

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

type Dot = { x: number; y: number; vx: number; vy: number; r: number; life: number; age: number; tw: number };

/** A star spot for the chrome stars (CoolStars draws them); floating ones drift and glow. */
function Star({ className, float }: { className: string; float?: boolean }) {
  return (
    <span className={`c-star ${className}`} data-star data-float={float ? "" : undefined} aria-hidden>
      <i />
    </span>
  );
}

export function CoolFinale() {
  const scene = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const aura = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const sec = scene.current!;
    const me = box.current!;
    const cv = aura.current!;
    const ctx = cv.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const floats = [...me.querySelectorAll<HTMLElement>("[data-float]")];
    const dots: Dot[] = [];
    let W = 0;
    let H = 0;
    let dpr = 1;
    let last = performance.now();

    const resize = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth;
      H = cv.clientHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    };
    resize();
    window.addEventListener("resize", resize);

    // dots rise off the head and shoulders and drift outwards (canvas coords, the portrait sits in the middle)
    const spawn = (d?: Dot): Dot => {
      const a = Math.PI * (0.05 + Math.random() * 0.9); // upper half, around the head and shoulders
      const k = 0.85 + Math.random() * 0.35;
      const cx = W * 0.5 + Math.cos(a) * W * 0.24 * k * (Math.random() < 0.5 ? -1 : 1);
      const cy = H * 0.62 - Math.sin(a) * H * 0.42 * k;
      const n = d ?? ({} as Dot);
      n.x = cx;
      n.y = cy;
      n.vx = (cx - W / 2) * 0.012 * (0.4 + Math.random());
      n.vy = -(6 + Math.random() * 16);
      n.r = 0.5 + Math.random() * 1.6;
      n.life = 3 + Math.random() * 4;
      n.age = Math.random() * n.life;
      n.tw = Math.random() * Math.PI * 2;
      return n;
    };
    const count = window.innerWidth < 768 ? 90 : 170;
    for (let i = 0; i < count; i++) dots.push(spawn());

    let rise = reduce ? 1 : 0;
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = sec.getBoundingClientRect();
      const vh = window.innerHeight;
      if (r.bottom < -vh || r.top > vh * 2) return;

      // scroll progress through the pinned scene
      const p = clamp01(-r.top / Math.max(1, r.height - vh));
      const e = reduce ? 1 : easeOut(clamp01((p - 0.05) / 0.55));
      rise = e;
      if (!reduce) {
        me.style.transform = `translate3d(-50%, ${((1 - e) * 55).toFixed(2)}%, 0) scale(${(1.12 - 0.12 * e).toFixed(4)})`;
        me.style.filter = e > 0.999 ? "none" : `blur(${((1 - e) * 22).toFixed(1)}px)`;
        me.style.opacity = Math.min(1, e * 1.6).toFixed(3);
      }
      floats.forEach((f) => f.classList.toggle("is-in", rise > (f.classList.contains("is-in") ? 0.5 : 0.75)));

      // aura
      const a = clamp01((rise - 0.6) / 0.4);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, W, H);
      if (a <= 0) return;
      ctx.globalCompositeOperation = "lighter";
      const t = now / 1000;
      for (const d of dots) {
        if (!reduce) {
          d.age += dt;
          if (d.age > d.life) spawn(d).age = 0;
          d.x += d.vx * dt + Math.sin(t * 0.8 + d.tw) * 6 * dt;
          d.y += d.vy * dt;
        }
        const life = d.age / d.life;
        const fade = Math.min(1, life * 4) * (1 - life);
        const twinkle = 0.55 + 0.45 * Math.sin(t * 3 + d.tw);
        const al = a * fade * twinkle;
        if (al < 0.01) continue;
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
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <section className="c-finale" ref={scene} aria-label={site.name}>
      <div className="c-finale-stage">
        <p className="c-wordmark" aria-hidden>
          <Star className="c-star-word" />
          <span>{site.shortName}</span>
          <Star className="c-star-word" />
        </p>
        <div className="c-me-box" ref={box} aria-hidden>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="c-me" src="/images/cool/me-glow.webp" alt="" width={2000} height={1105} decoding="async" />
          <canvas className="c-aura" ref={aura} />
          <Star className="c-float c-float-1" float />
          <Star className="c-float c-float-2" float />
          <Star className="c-float c-float-3" float />
          <Star className="c-float c-float-4" float />
          <Star className="c-float c-float-5" float />
        </div>
      </div>
    </section>
  );
}
