import { notFound } from "next/navigation";
import { portraitLinks, site } from "@/content/site";
import { BackHome } from "@/components/BackHome";

export default async function WorkDetail({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const item = portraitLinks.find((entry) => entry.slug === slug);
  if (!item) notFound();
  const { service } = item;
  return (
    <main className="work-detail">
      <BackHome>← {site.shortName}</BackHome>
      <article>
        <h1>{service.title}</h1>
        <p>{service.desc}</p>
        <img src={item.image} alt="" />
      </article>
    </main>
  );
}
