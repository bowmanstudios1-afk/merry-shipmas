// How the phone screen plugs into a wire, using only the frozen types in lib/call-hooks.ts.
// The phone screen passes the listeners (hooks 3–7) in and gets the controls (hooks 1–2) back.
import type { CallHooks } from "@/lib/call-hooks";

export type CallListeners = Pick<
  CallHooks,
  "onStatus" | "onLine" | "onSpeaking" | "onWhisper" | "onEnded"
>;

export type CallControls = Pick<CallHooks, "startCall" | "endCall">;

/** A wire is a React hook. Pass the same hook on every render. */
export type UseWire = (listeners: CallListeners) => CallControls;
