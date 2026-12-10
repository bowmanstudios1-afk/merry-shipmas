"use client";

import PhoneScreen from "@/components/phone/PhoneScreen";
import type { PersonaDisplay } from "@/lib/personas";
import { useOpenAIWire } from "./useOpenAIWire";

export default function OpenAIPhone({ persona }: { persona: PersonaDisplay }) {
  return <PhoneScreen persona={persona} useWire={useOpenAIWire} />;
}
