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

/** "The cool Ayoub": footer link to the dark page for visitors who read all the way down. */
export const cool = {
  label: "the cool Ayoub",
  href: "/the-cool-ayoub",
  title: "The cool",
  script: "Ayoub",
  message: [
    "I’m impressed you got all the way here. That means you’re interested in my portfolio, and that’s fine: I’m interested in knowing you too, when it comes to business.",
    "Let’s dive into the cool Ayoub and what he’s capable of doing.",
  ],
  capable: "What I’m capable of",
  cta: "Let’s work together",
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
  /** "My journey" in this track, shown in the side panel as short steps. */
  journey: { label: string; text: string }[];
  /** Event photos for this track (put files in public/images/journey/).
   *  Empty: the photo row is hidden on the live site (dev shows empty slots). */
  photos?: { src: string; alt: string; caption?: string }[];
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
    title: "Software Engineering",
    desc: "Complex systems, from low-level C to ERP and CRM platforms.",
    preview: "/media/work/ui-ux/devorise-2.jpg",
    journey: [
      {
        label: "1337, from scratch",
        text: "At 1337 Coding School (42 Network) I built hard things with no shortcuts, in C and C++: a raycasting 3D engine (Cub3D), a multithreaded concurrency system and an IRC server (ft_irc).",
      },
      {
        label: "Systems & infrastructure",
        text: "Then I went deeper: a hardened Debian server, and a containerized infrastructure stack with Docker Compose, each service isolated and secure.",
      },
      {
        label: "ERP & CRM",
        text: "Today I build full business software: ERP systems like CreaNova ERP, and CRMs that bring clients, sales and operations into one place.",
      },
    ],
  },
  {
    n: "02",
    title: "Web Development",
    desc: "Fast, responsive websites built around your goals.",
    preview: "/media/work/ui-ux/creanova-1.jpg",
    journey: [
      {
        label: "First sites",
        text: "I started with websites for studios and agencies: CreaNova, Devorise Media and Beyondex.",
      },
      {
        label: "Real clients",
        text: "Then came schools and businesses: Écoles Belges au Maroc, Claro Digital Services and the GeoDispatch landing page.",
      },
      {
        label: "Today",
        text: "I build fast, responsive sites with Next.js, React and WebGL, designed and coded by the same hands. This portfolio is one of them.",
      },
    ],
  },
  {
    n: "03",
    title: "UI/UX Design",
    desc: "Thoughtful interfaces that make every interaction feel simple.",
    preview: "/media/work/ui-ux/weego-1.jpg",
    journey: [
      {
        label: "Where it meets",
        text: "UI/UX is where my two sides meet: the designer who cares how it feels, and the engineer who knows how it works.",
      },
      {
        label: "Weego",
        text: "For Weego, a transit app, I designed the landing page that explains the product in a few clear steps.",
      },
      {
        label: "Today",
        text: "Because I also write the code, I design screens that can really be built, with nothing lost on the way.",
      },
    ],
  },
  {
    n: "04",
    title: "Graphic Design",
    desc: "Eye-catching visuals that give your business a recognizable style.",
    preview: "/media/work/design/design-1.jpg",
    journey: [
      {
        label: "First impression",
        text: "Graphic design is how a brand says hello. I learned to make that moment simple and easy to remember.",
      },
      {
        label: "Brands",
        text: "I built the brand identity board for FIKRA Studio and designed LinkedIn carousels for Claro.",
      },
      {
        label: "Today",
        text: "I keep visuals clear and consistent, so people know a brand before they read its name.",
      },
    ],
  },
  {
    n: "05",
    title: "Video Editing",
    desc: "Turning raw footage into stories worth watching.",
    preview: "/media/work/editing/ocp.jpg",
    journey: [
      {
        label: "The start",
        text: "Video is at the heart of my +4 years in the creative industry, working with clients like OCP Group, Hilton Hotels and Cleverlytics.",
      },
      {
        label: "On the timeline",
        text: "I cut a corporate film for OCP Group, a teaser for Hack The Box, and event films like UM6P’s Escape the Building.",
      },
      {
        label: "Behind the camera",
        text: "I also direct and shoot: the short film Fikra and a sustainability brand film for Hackmycom.",
      },
    ],
  },
  {
    n: "06",
    title: "Social Media Management",
    desc: "Content planning, creation, and community engagement that keep your audience connected.",
    preview: "/images/work/devorise-media.png",
    journey: [
      {
        label: "All in one",
        text: "Social media is where all my tracks meet: design, motion and editing, on a steady schedule.",
      },
      {
        label: "Content",
        text: "I made vertical content for Ardingly British School, product explainers for Cora Intelligence and brand intros for Devorise.",
      },
      {
        label: "Today",
        text: "I plan the content, make it, and keep the conversation going so the audience stays close.",
      },
    ],
  },
];

/** Portrait section (Frames 4–5). */
export const portrait = {
  title: "A creative vision",
  script: "for a lasting impression.",
  primary: "Let’s work together",
  secondary: "More of my work",
  /** button under the ring of project cards, links to /work */
  more: "More projects",
  tags: ["Web", "Design", "Video", "Visuals"],
};

// Landing order in the portrait scroll sequence.
export const portraitLinks = [
  { slug: "video-editing", image: "/images/projects/ocp.webp", service: services[4] },
  { slug: "web-design", image: "/images/projects/web-design.webp", service: services[1] },
  { slug: "ui-ux-design", image: "/images/projects/ui-ux-design.webp", service: services[2] },
  { slug: "graphic-design", image: "/images/projects/graphic-design.webp", service: services[3] },
];
