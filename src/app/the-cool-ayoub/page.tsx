import type { Metadata } from "next";
import { cool, site } from "@/content/site";
import { CoolAyoub } from "@/sections/CoolAyoub";
import "./cool.css";

export const metadata: Metadata = {
  title: `${cool.title} ${cool.script} — ${site.name}`,
  description: cool.message.join(" "),
};

export default function CoolAyoubPage() {
  return <CoolAyoub />;
}
