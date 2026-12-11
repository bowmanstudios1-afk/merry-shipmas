import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FakePhone from "@/components/phone/FakePhone";
import LivePhone from "@/components/phone/LivePhone";
import { PERSONA_IDS, getPersona } from "@/lib/personas";

// All three personas are on the real ElevenLabs wire (F11). FakePhone stays for a quick UI check.
// Not linked from the landing page until F4b adds rate limits.
const LIVE = new Set(["priya", "dave", "margaret"]);

export function generateStaticParams() {
  return PERSONA_IDS.map((persona) => ({ persona }));
}

export async function generateMetadata({ params }: PageProps<"/call/[persona]">): Promise<Metadata> {
  const persona = getPersona((await params).persona);
  if (!persona) return { title: "Not found" };
  return {
    title: `Call ${persona.name} | Cold-Call Sparring Partner`,
    ...(LIVE.has(persona.id) && { robots: { index: false, follow: false } }),
  };
}

export default async function CallPage({ params }: PageProps<"/call/[persona]">) {
  const persona = getPersona((await params).persona);
  if (!persona) notFound();
  return LIVE.has(persona.id) ? <LivePhone persona={persona} /> : <FakePhone persona={persona} />;
}
