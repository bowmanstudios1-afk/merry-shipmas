"use client";

// The phone screen on the fake wire. Swapped for the real wire once lib/voice exists.
import type { PersonaDisplay } from "@/lib/personas";
import PhoneScreen from "./PhoneScreen";
import { useFakeWire } from "./useFakeWire";

export default function FakePhone({ persona }: { persona: PersonaDisplay }) {
  return <PhoneScreen persona={persona} useWire={useFakeWire} />;
}
