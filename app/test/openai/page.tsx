import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPersona } from "@/lib/personas";
import OpenAIPhone from "./OpenAIPhone";

export const metadata: Metadata = {
  title: "OpenAI voice test | Cold-Call Sparring Partner",
};

export default function OpenAITestPage() {
  const dave = getPersona("dave");
  if (!dave) notFound();
  return <OpenAIPhone persona={dave} />;
}
