/*
 * Project stories (/work/<slug>). Each story is told in numbered chapters with
 * photos between them. Text segments: plain strings, or { b, href } for a bold
 * reference link.
 */

/** A bold link: external pages open in a new tab, site links ("/…") stay in the tab. */
export type Segment = string | { b: string; href: string };
export type StoryPhoto = { src: string; alt: string; w: number; h: number };
export type Chapter = { title: string; text: Segment[][]; photos?: StoryPhoto[] };
export type Film = { title: string; meta: string; poster: string; href: string; cta: string };
export type Story = {
  slug: string;
  number: string;
  /** shown next to the story number, e.g. a date or a place */
  meta: string;
  title: string;
  script: string;
  intro: string;
  tags: string;
  cover: StoryPhoto;
  chapters: Chapter[];
  films: Film[];
};

const fikra = (name: string, alt: string, w: number, h: number): StoryPhoto => ({
  src: `/images/stories/fikra/${name}.webp`,
  alt,
  w,
  h,
});

const ocp = (name: string, alt: string, w: number, h: number): StoryPhoto => ({
  src: `/images/stories/ocp/${name}.webp`,
  alt,
  w,
  h,
});

export const stories: Story[] = [
  {
    slug: "video-editing",
    number: "01",
    meta: "10 December 2025",
    title: "Our OCP",
    script: "journey",
    intro:
      "How a masterclass, a hackathon and a lot of storytelling took us all the way to OCP’s headquarters in Casablanca.",
    tags: "Masterclass, Hackathon, Storytelling, Brand Film.",
    cover: ocp("hackmycom", "The Hackmycom by Mouvement screen in a marble lobby.", 720, 1280),
    chapters: [
      {
        title: "The masterclass",
        text: [
          [
            "It all started on 10 December 2025 with Le Mouvement’s hackathon, Hackmycom. It opened with a masterclass on storytelling: how to tell a good story, how content creation works, and how to build a creative story.",
          ],
          [
            "The speaker that day was ",
            { b: "Mustapha Swinga", href: "https://en.wikipedia.org/wiki/Mustapha_Swinga" },
            ". I learned a lot that day, and it helped me a lot in the hackathon that came after.",
          ],
        ],
        photos: [
          ocp("references", "A slide titled From Insight to Concept, References and Visual Language.", 1044, 876),
          ocp("insight", "A speaker points at a confidence and knowledge curve on the big screen.", 1356, 1112),
          ocp("insight-wide", "The full room facing the screen during the storytelling talk.", 1800, 760),
          ocp("qa", "The Q&A slide on the screens, with the audience on white sofas.", 1013, 1800),
        ],
      },
      {
        title: "The hackathon",
        text: [
          [
            "During the hackathon I kept learning, above all how to tell a story. Together we built a story for OCP’s vision and sustainability.",
          ],
        ],
        photos: [ocp("screening", "A black and white film of a phosphate train plays on the screens.", 1800, 976)],
      },
      {
        title: "The presentation",
        text: [
          [
            "Then we presented our project at OCP’s headquarters in Casablanca. It was a wonderful journey to be part of this project.",
          ],
        ],
        photos: [
          ocp("after-1", "Two people laughing together at the event.", 1350, 1800),
          ocp("after-2", "Two people posing for a photo at the event.", 1350, 1800),
        ],
      },
    ],
    films: [
      {
        title: "Hackmycom — Sustainability",
        meta: "Brand film, 5:10",
        poster: "/media/work/cinematic/hackmycom-sustainability.jpg",
        href: "/work?c=cinematic",
        cta: "Watch the film",
      },
    ],
  },
  {
    slug: "graphic-design",
    number: "02",
    meta: "UM6P",
    title: "How we made",
    script: "Fikra",
    intro: "From just an idea to a club at UM6P that teaches cinematography, design and editing.",
    tags: "Club, Cinematography, Design, Editing, Reportage.",
    cover: fikra("mic-poster", "A hand holds a microphone with the FKRA Studio cube, X-ibition UM6P Student Club Fair.", 1013, 1800),
    chapters: [
      {
        title: "Just an idea",
        text: [["Fikra started as just an idea, which is exactly what its name means in Arabic."]],
        photos: [
          fikra("logo-mark", "The FKRA Studio F mark on a purple gradient.", 1600, 1600),
          fikra("logo", "The FKRA Studio wordmark on a purple gradient.", 1600, 1600),
        ],
      },
      {
        title: "A club at UM6P",
        text: [["That idea grew into a club at UM6P that teaches cinematography, design and editing."]],
        photos: [fikra("crowd", "A crowd at night in front of the X-ibition stage and screen.", 1800, 1200)],
      },
      {
        title: "Learning by making",
        text: [
          [
            "We teach by making: our own ",
            { b: "short film", href: "/work?c=cinematic" },
            ", our own ",
            { b: "video clip", href: "/work?c=editing" },
            " and our own reportages about events.",
          ],
        ],
        photos: [
          fikra("interview", "An interview at an event, with an FKRA Studio microphone.", 1800, 1013),
          fikra("mic-poster-red", "The FKRA Studio microphone against red stage lights.", 1013, 1800),
        ],
      },
    ],
    films: [
      {
        title: "Fikra",
        meta: "Short film, 1:54",
        poster: "/media/work/cinematic/fikra.jpg",
        href: "/work?c=cinematic",
        cta: "Watch the short film",
      },
      {
        title: "Final Clip",
        meta: "Video clip, 1:28",
        poster: "/media/work/editing/final-clip.jpg",
        href: "/work?c=editing",
        cta: "Watch the video clip",
      },
    ],
  },
];
