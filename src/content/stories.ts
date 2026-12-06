/*
 * Project stories (/work/<slug>). Each story is told in numbered chapters with
 * photos between them. Text segments: plain strings, or { b, href } for a bold
 * reference link.
 */

export type Segment = string | { b: string; href: string };
export type StoryPhoto = { src: string; alt: string; w: number; h: number };
export type Chapter = { title: string; text: Segment[][]; photos?: StoryPhoto[] };
export type Story = {
  slug: string;
  number: string;
  date: string;
  title: string;
  script: string;
  intro: string;
  tags: string;
  cover: StoryPhoto;
  chapters: Chapter[];
  film: { title: string; meta: string; poster: string; href: string; cta: string };
};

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
    date: "10 December 2025",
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
    film: {
      title: "Hackmycom — Sustainability",
      meta: "Brand film, 5:10",
      poster: "/media/work/cinematic/hackmycom-sustainability.jpg",
      href: "/work?c=cinematic",
      cta: "Watch the film",
    },
  },
];
