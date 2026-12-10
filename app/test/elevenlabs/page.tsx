import type { Metadata } from "next";
import { PERSONAS } from "@/lib/personas";
import ElevenLabsPhone from "./ElevenLabsPhone";

// Test-off page (brief 6.1). Not linked anywhere until F4b adds rate limits.
export const metadata: Metadata = {
  title: "Test: ElevenLabs | Cold-Call Sparring Partner",
  robots: { index: false, follow: false },
};

export default function ElevenLabsTestPage() {
  return <ElevenLabsPhone persona={PERSONAS.dave} />;
}
