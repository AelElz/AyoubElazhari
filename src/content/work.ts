/**
 * The "More of my work" page (/work). Each category is one card on the curved
 * row; clicking it opens its gallery. Add a project by adding an item below.
 *
 * Media lives in public/media/work/<category>/. Videos have three files:
 *   <slug>.mp4        full film (720p, played in the viewer)
 *   <slug>-loop.mp4   6 s muted preview (plays on hover)
 *   <slug>.jpg        poster frame
 * The .mp4 files are served from Cloudflare R2 (see src/lib/media.ts and
 * scripts/upload-r2.sh); images stay in public/.
 */

import { media } from "@/lib/media";

export type VideoItem = {
  kind: "video";
  title: string;
  /** small line under the title, e.g. client or format */
  meta: string;
  duration: string;
  src: string;
  loop: string;
  poster: string;
  /** portrait (9:16) footage: shown whole on a black tile instead of cropped */
  vertical?: boolean;
};

export type ImageItem = {
  kind: "image";
  title: string;
  meta: string;
  src: string;
  thumb: string;
};

/** A group of screens or visuals (one website, one carousel). The tile shows
 *  the first image; clicking it opens the viewer on all of them. */
export type ProjectItem = {
  kind: "project";
  title: string;
  meta: string;
  images: ImageItem[];
};

export type WorkItem = VideoItem | ImageItem | ProjectItem;

export type WorkCategory = {
  slug: string;
  n: string;
  title: string;
  /** script word shown after the title in the gallery */
  script: string;
  blurb: string;
  /** card face on the curved row; leave `image` out to show the placeholder */
  cover: { image?: string; loop?: string };
  items: WorkItem[];
};

const video = (dir: string, slug: string, title: string, meta: string, duration: string, vertical = false): VideoItem => ({
  kind: "video",
  vertical,
  title,
  meta,
  duration,
  src: media(`/media/work/${dir}/${slug}.mp4`),
  loop: media(`/media/work/${dir}/${slug}-loop.mp4`),
  poster: `/media/work/${dir}/${slug}.jpg`,
});

const image = (dir: string, file: string, title: string, meta: string): ImageItem => ({
  kind: "image",
  title,
  meta,
  src: `/media/work/${dir}/${file}.jpg`,
  thumb: `/media/work/${dir}/${file}-thumb.jpg`,
});

/** project(title, meta, dir, [file, screen name]...) */
const project = (title: string, meta: string, dir: string, screens: [string, string][]): ProjectItem => ({
  kind: "project",
  title,
  meta,
  images: screens.map(([file, name]) => image(dir, file, name, title)),
});

export const workPage = {
  titleScript: "More of my",
  titleBold: "Work, in motion and form",
  lead: "Films I shot, edits I cut and designs I made. Pick a category to open it.",
  cta: "Let’s work together",
  back: "ayoub elazhari",
  /** the three disciplines under the cards */
  pillars: [
    { title: "Direction & Camera", text: "Short films and brand stories, from the first frame to the final grade." },
    { title: "Editing & Motion", text: "Pace, sound and timing that turn raw footage into something worth watching." },
    { title: "Design & Interfaces", text: "Visual systems, social content and screens that stay clear and recognisable." },
  ],
  empty: "Case studies are on the way. Ask me about this work in the meantime.",
  soon: "Coming soon",
};

export const workCategories: WorkCategory[] = [
  {
    slug: "cinematic",
    n: "01",
    title: "Cinematic",
    script: "films",
    blurb: "Short films and brand films I directed and shot.",
    cover: { image: "/media/work/cinematic/fikra.jpg", loop: media("/media/work/cinematic/fikra-loop.mp4") },
    items: [
      video("cinematic", "hackmycom-sustainability", "Hackmycom — Sustainability", "Brand film", "5:10"),
      video("cinematic", "fikra", "Fikra", "Short film", "1:54"),
      video("cinematic", "cinema-teaser", "Cinema Teaser", "Teaser", "0:58"),
    ],
  },
  {
    slug: "design",
    n: "02",
    title: "Design",
    script: "visuals",
    blurb: "Brand identities, visuals and LinkedIn carousels.",
    cover: { image: "/media/work/design/design-1-thumb.jpg" },
    items: [
      project("Claro", "LinkedIn carousel", "design", [
        ["design-1", "Cover"],
        ["design-2", "We understand your industry"],
        ["design-3", "The formula for success"],
        ["design-4", "Ready to build something that lasts?"],
        ["design-5", "Sign-off"],
      ]),
      project("FIKRA Studio", "Brand identity board", "design", [["fikra-board", "Brand board"]]),
    ],
  },
  {
    slug: "editing",
    n: "03",
    title: "Editing",
    script: "cuts",
    blurb: "Teasers, event films and campaigns I edited.",
    cover: { image: "/media/work/editing/final-clip.jpg", loop: media("/media/work/editing/final-clip-loop.mp4") },
    items: [
      video("editing", "ocp", "OCP Group", "Corporate film", "5:39"),
      video("editing", "hack-the-box", "Hack The Box", "Teaser", "0:58"),
      video("editing", "final-clip", "Final Clip", "Event recap", "1:28"),
      video("editing", "um6p-escape", "UM6P — Escape the Building", "Event film", "2:03"),
    ],
  },
  {
    slug: "motion-graphics",
    n: "04",
    title: "Motion graphics",
    script: "in motion",
    blurb: "Product explainers, brand intros and animated ads.",
    cover: { image: "/media/work/motion/language-programs.jpg", loop: media("/media/work/motion/language-programs-loop.mp4") },
    items: [
      video("motion", "language-programs", "Language Programs", "Animated ad", "0:31"),
      video("motion", "cora-intelligence-1", "Cora Intelligence — How I work", "Product explainer", "1:11"),
      video("motion", "cora-intelligence-2", "Cora Intelligence — Pricing", "Product explainer", "0:37"),
      video("motion", "cora-intelligence-3", "Cora Intelligence — Your day", "Product explainer", "0:52"),
      video("motion", "ardingly-british-school", "Ardingly British School", "Vertical · social", "0:24", true),
      video("motion", "devorise-web-intro", "Devorise — Web intro", "Brand intro", "0:23"),
    ],
  },
  {
    slug: "ui-ux-web",
    n: "05",
    title: "UI/UX & Web dev",
    script: "screens",
    blurb: "Interfaces, landing pages and websites I designed and built.",
    cover: { image: "/media/work/ui-ux/creanova-1-thumb.jpg" },
    items: [
      project("CreaNova", "Studio website", "ui-ux", [
        ["creanova-1", "We are CreaNova"],
        ["creanova-3", "Work"],
        ["creanova-2", "Let’s talk"],
      ]),
      project("Weego", "Transit app · landing page", "ui-ux", [
        ["weego-1", "Hero"],
        ["weego-2", "Every mode of transport"],
        ["weego-3", "Every line near you"],
        ["weego-4", "Compare routes side by side"],
        ["weego-5", "Live bus tracking"],
        ["weego-6", "A closer look at the app"],
        ["weego-7", "Where to next?"],
      ]),
      project("Devorise Media", "Agency website", "ui-ux", [
        ["devorise-2", "Home"],
        ["devorise-3", "Selected work"],
        ["devorise-1", "Menu"],
      ]),
      project("Beyondex", "Studio website", "ui-ux", [
        ["beyondex-2", "Beyond Excellence"],
        ["beyondex-1", "What we do"],
        ["beyondex-3", "Menu"],
      ]),
      project("Écoles Belges au Maroc", "School website", "ui-ux", [
        ["ebm-1", "Home"],
        ["ebm-2", "Campuses"],
        ["ebm-3", "Family portal"],
      ]),
    ],
  },
];
