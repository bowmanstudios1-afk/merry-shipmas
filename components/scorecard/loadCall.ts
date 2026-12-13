// F10: the only place /s/[id] gets a saved call from.
// Demo calls ("demo-..." ids, scored once by the live model on 11-12 Dec) come from JSON;
// every other id is a real call saved by Xavi's X5 storage (lib/store/calls.ts, 30-day expiry).
import { cache } from "react";
import { io } from "next/cache";
import { loadCall as loadStoredCall } from "@/lib/store/calls";
import type { SavedCall } from "./savedCall";
import demoCalls from "./demo-calls.json";

const DEMOS = demoCalls as SavedCall[];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The saved call, or null if the id is unknown, malformed or expired. Never throws.
 *  Wrapped in cache() so the page and its link-preview tags share one load per request. */
export const loadCall = cache(async (id: string): Promise<SavedCall | null> => {
  await io(); // expiry depends on the current time: check it per request, never at build time
  const demo = DEMOS.find((c) => c.id === id);
  if (demo) return Date.parse(demo.expiresAt) > Date.now() ? demo : null;
  if (!UUID.test(id)) return null;
  try {
    const stored = await loadStoredCall(id);
    if (!stored || Date.parse(stored.expiresAt) <= Date.now()) return null;
    return {
      id: stored.id,
      persona: stored.input.persona,
      transcript: stored.input.transcript,
      whispers: stored.input.whispers,
      scorecard: stored.scorecard,
      createdAt: stored.createdAt,
      expiresAt: stored.expiresAt,
    };
  } catch (e) {
    console.error("loadCall failed", e instanceof Error ? e.message : "Unknown error");
    return null;
  }
});
