"use client";

// The shared phone screen (F3) on the real ElevenLabs wire (lib/voice/, Xavi's).
import { ConversationProvider } from "@elevenlabs/react";
import PhoneScreen from "@/components/phone/PhoneScreen";
import type { PersonaDisplay } from "@/lib/personas";
import { useElevenLabsWire } from "@/lib/voice/useElevenLabsWire";

export default function LivePhone({ persona }: { persona: PersonaDisplay }) {
  return (
    <ConversationProvider>
      <PhoneScreen persona={persona} useWire={useElevenLabsWire} />
    </ConversationProvider>
  );
}
