import type { Metadata } from "next";
import { notFound } from "next/navigation";
import FakePhone from "@/components/phone/FakePhone";
import { PERSONA_IDS, getPersona } from "@/lib/personas";

export function generateStaticParams() {
  return PERSONA_IDS.map((persona) => ({ persona }));
}

export async function generateMetadata({ params }: PageProps<"/call/[persona]">): Promise<Metadata> {
  const persona = getPersona((await params).persona);
  return { title: persona ? `Call ${persona.name} | Cold-Call Sparring Partner` : "Not found" };
}

export default async function CallPage({ params }: PageProps<"/call/[persona]">) {
  const persona = getPersona((await params).persona);
  if (!persona) notFound();
  return <FakePhone persona={persona} />;
}
