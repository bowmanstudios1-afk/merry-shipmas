// F10: the only place /s/[id] gets a saved call from.
// Today: three Dave demo calls, scored once by the live model (11-12 Dec) and stored as JSON.
// When X5 lands, swap the body for a fetch of Xavi's app/api/calls/ and keep the same signature.
import { cache } from "react";
import { io } from "next/cache";
import type { SavedCall } from "./savedCall";
import demoCalls from "./demo-calls.json";

const DEMOS = demoCalls as SavedCall[];

/** The saved call, or null if the id is unknown, malformed or expired. Never throws.
 *  Wrapped in cache() so the page and its link-preview tags share one load per request. */
export const loadCall = cache(async (id: string): Promise<SavedCall | null> => {
  const call = DEMOS.find((c) => c.id === id);
  if (!call) return null;
  await io(); // expiry depends on the current time: check it per request, never at build time
  if (Date.parse(call.expiresAt) <= Date.now()) return null;
  return call;
});
