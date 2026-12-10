"use client";

// The shared phone screen (F3) on the real ElevenLabs wire.
import { ConversationProvider } from "@elevenlabs/react";
import PhoneScreen from "@/components/phone/PhoneScreen";
import type { PersonaDisplay } from "@/lib/personas";
import { useElevenLabsWire } from "./useElevenLabsWire";

export default function ElevenLabsPhone({ persona }: { persona: PersonaDisplay }) {
  return (
    <ConversationProvider>
      <PhoneScreen persona={persona} useWire={useElevenLabsWire} />
    </ConversationProvider>
  );
}
