# Ayoub Elazhari — portfolio

Next.js 16 (App Router) · Tailwind CSS 4 · GSAP + ScrollTrigger · Lenis · Three.js (React Three Fiber + drei)

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start
npm run typecheck
```

## What is done

| # | Section | Figma frames | Files |
|---|---------|--------------|-------|
| 1 | Intro (pinned, scroll-scrubbed) | 1 → 2 → 3 → 6 → 7 | `src/sections/Intro.tsx` |
| 2 | Portrait (photo, 3D card ring, glass stars) | 7 → 4 → 5 | `src/sections/Portrait.tsx`, `src/three/PortraitWorld.tsx` |
| 3 | Footer | — | `src/sections/Footer.tsx` |

More sections will be added later (see below).

## How it fits together

- `src/content/site.ts` — **all copy**: name, about text, the six services, portrait text, email and social links.
  - Set `site.email` to turn the "Let’s work together" buttons into mail links.
  - Each service has a `preview` image shown when its card opens into the side panel. Only “Social Media Management” (Devorise) is a real project; the others use placeholder images in `public/images/work/` — swap them for real project shots.
- `src/lib/store.ts` — one shared object. GSAP timelines write values into it (star position, blur, reveal…), the WebGL scene reads them every frame. Nothing scroll-related goes through React state.
- `src/components/SmoothScroll.tsx` — Lenis, driven by the GSAP ticker. The WebGL canvas is also rendered from the GSAP ticker, so scroll, timelines and 3D are always in the same frame.
- `src/three/` — the WebGL layer (fixed behind the page):
  - `Background.tsx` — the background video, its frosted blur, and the white page that rises in Frame 7.
  - `HeroStar.tsx` — the 3D star: white next to “ideas”, frosted glass beside the name, then the portal that reveals the photo. Spins with scroll, leans with scroll speed and the pointer.
  - `PortraitWorld.tsx` — the photo (revealed through the star shape), the 3D cards that orbit in and later land on the page, the side cards, arrows and grey glass stars.
  - `geometry.ts`, `textures.ts` — star mesh and generated textures.
- Layout uses Figma pixels directly:
  - `--s` (pinned intro): the 1920×1080 artboard always fits the screen.
  - `--w` (long sections): scales with the screen width.
  - `pos({ x, y, mx, my, fs, mfs })` in `src/lib/style.ts` writes Figma coordinates; `mx/my/mfs` are the phone overrides.

## Adding a new section

1. Create `src/sections/MySection.tsx` (client component). Use `.pw` + `pos({ x, y })` for Figma positions, or normal Tailwind layout.
2. Add it in `src/app/page.tsx` between `<Portrait />` and `<Footer />`.
3. Animations: use `useGSAP` from `@/lib/gsap` with ScrollTrigger. Lenis is already wired.
4. If the header must change color over it, set `data-theme` on `#site-header` (`light` = white text, `dark` = black text) from a ScrollTrigger, like `Footer.tsx` does.
5. The footer overlaps the bottom of the portrait by design (`margin-top` on `.footer`). If a new section goes in between, set that margin to `0` in `globals.css`.

## Assets

- `public/video/` — background video (1080p, 720p for phones, poster).
- `public/images/ayoub-hoodie.png` — full-body cutout with the real face.
- `public/images/` — card textures, side cards, project previews.
- `public/figma/` — icons and stars exported from Figma.
- `design-source/` — older working files and sources (not used by the site).

## Accessibility

- `prefers-reduced-motion`: no smooth-scroll easing, no blur/slide, the video stays paused.
- `prefers-reduced-transparency`: glass surfaces become solid.
- Real headings and buttons; decorative layers are `aria-hidden`.
