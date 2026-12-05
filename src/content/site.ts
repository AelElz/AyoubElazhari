/**
 * All site copy lives here. Edit text, services and contact details in this
 * file; the sections read from it.
 */

export const site = {
  name: "Ayoub Elazhari",
  shortName: "ayoub elazhari",
  role: "Designer, software engineer & creative director",
  location: "Morocco",
  /** Public email: the "Let's work together" buttons become mail links. */
  email: "ayoub2elazhari@gmail.com",
  /** Public profiles, shown in the footer's contact row. `handle` is the text shown. */
  socials: [
    { label: "LinkedIn", handle: "ayoub-el-azhari", href: "https://www.linkedin.com/in/ayoub-el-azhari-958bb1233/" },
    { label: "GitHub", handle: "AelElz", href: "https://github.com/AelElz" },
  ] as { label: string; handle: string; href: string }[],
};

export const nav = [
  { label: "about", target: "about" },
  { label: "work", target: "work" },
  { label: "projects", target: "projects" },
  { label: "contact", target: "contact" },
] as const;

export type ScrollTarget = (typeof nav)[number]["target"] | "top" | "portrait";

/** Hero headline pieces (Frame 1). */
export const hero = {
  kicker: "05",
  mobileIdeas: "ome ideas",
  mobileDeserve: "deserve to",
  mobileBecome: "become",
  mobileReal: "Real",
  cta: "About ayoub",
};

/** About paragraph (Frame 2). `b: true` renders the words in bold. */
export const about: { t: string; b?: boolean }[] = [
  { t: "I’m a designer, software engineer, and creative director studying at " },
  { t: "1337 Coding School", b: true },
  {
    t: " (42 Network, Morocco). My work spans visual design, low-level systems, and DevOps infrastructure, bringing creative thinking and technical depth to the same practice. With ",
  },
  { t: "+4 years in the creative industry", b: true },
  {
    t: ", I’ve worked across video editing, motion graphics, and creative direction for clients including ",
  },
  { t: "OCP Group, Hilton Hotels, and Cleverlytics", b: true },
  { t: ". I bring an eye for how things feel and the skills to make them work." },
];

export type Service = {
  n: string;
  title: string;
  desc: string;
  /** Image shown on the left when the card opens into the side panel. */
  preview: string;
};

export const contactPrint = {
  title: "Contact",
  script: "print",
  note: "Sometimes I let the sound of the next shot come in early. You’re still looking at one place, but you can already hear the next. I love making those little decisions in an edit.",
  caption: "Seated portrait",
  alt: "Ayoub sits at a round table, looking into the camera and gesturing with both hands.",
};

/** "What I work" cards (Frame 3) and the side panel (Frame 6). */
export const services: Service[] = [
  {
    n: "01",
    title: "Web Development",
    desc: "Fast, responsive websites built around your goals.",
    preview: "/media/work/ui-ux/devorise-2.jpg",
  },
  {
    n: "02",
    title: "Web Design",
    desc: "Distinctive websites that look great on every screen.",
    preview: "/media/work/ui-ux/creanova-1.jpg",
  },
  {
    n: "03",
    title: "UI/UX Design",
    desc: "Thoughtful interfaces that make every interaction feel simple.",
    preview: "/media/work/ui-ux/weego-1.jpg",
  },
  {
    n: "04",
    title: "Graphic Design",
    desc: "Eye-catching visuals that give your business a recognizable style.",
    preview: "/media/work/design/design-1.jpg",
  },
  {
    n: "05",
    title: "Video Editing",
    desc: "Turning raw footage into stories worth watching.",
    preview: "/media/work/editing/ocp.jpg",
  },
  {
    n: "06",
    title: "Social Media Management",
    desc: "Content planning, creation, and community engagement that keep your audience connected.",
    preview: "/images/work/devorise-media.png",
  },
];

/** Portrait section (Frames 4–5). */
export const portrait = {
  title: "A creative vision",
  script: "for a lasting impression.",
  primary: "Let’s work together",
  secondary: "More of my work",
  tags: ["Web", "Design", "Video", "Visuals"],
};

// Landing order in the portrait scroll sequence.
export const portraitLinks = [
  { slug: "video-editing", image: "/images/projects/ocp.webp", service: services[4] },
  { slug: "web-design", image: "/images/projects/web-design.webp", service: services[1] },
  { slug: "ui-ux-design", image: "/images/projects/ui-ux-design.webp", service: services[2] },
  { slug: "graphic-design", image: "/images/projects/graphic-design.webp", service: services[3] },
];
