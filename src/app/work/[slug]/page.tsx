import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { portraitLinks, site } from "@/content/site";
import { stories } from "@/content/stories";
import { BackHome } from "@/components/BackHome";
import { PageIn } from "@/components/PageIn";
import { Story } from "@/sections/work/Story";
import "../work.css";
import "../story.css";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const story = stories.find((s) => s.slug === slug);
  if (!story) return {};
  return { title: `${story.title} ${story.script} — ${site.name}`, description: story.intro };
}

export default async function WorkDetail({ params }: Props) {
  const { slug } = await params;
  const story = stories.find((s) => s.slug === slug);
  if (story) return <Story story={story} />;

  const item = portraitLinks.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const { service } = item;
  return (
    <main className="work-detail">
      <PageIn />
      <BackHome>← {site.shortName}</BackHome>
      <article>
        <h1>{service.title}</h1>
        <p>{service.desc}</p>
        <img src={item.image} alt="" />
      </article>
    </main>
  );
}
