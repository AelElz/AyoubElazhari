import type { Metadata } from "next";
import { WorkIndex } from "@/sections/work/WorkIndex";
import "./work.css";

export const metadata: Metadata = {
  title: "More of my work — Ayoub Elazhari",
  description: "Cinematic films, video editing, design, web and UI/UX work by Ayoub Elazhari.",
};

export default function WorkPage() {
  return <WorkIndex />;
}
