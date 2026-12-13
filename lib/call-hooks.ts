// Agreed call hooks (docs/BRIEF.md 10.2). FROZEN once F2 is merged:
// any change needs both Freddie and Xavi.
// Every wire (test page now, lib/voice later) provides these 7 hooks.
// Types only: no runtime code, no classes, no adapter.

export type PersonaId = "priya" | "dave" | "margaret";

export type CallStatus =
  | "ringing"
  | "connecting"
  | "live"
  | "ended"
  | "mic-denied"
  | "error";

export type CallLine = {
  who: "caller" | "persona";
  text: string;
  /** Seconds since the call connected. */
  t: number;
};

export type Speaking = { caller: boolean; persona: boolean };

export type Whisper = {
  type: "monologue" | "silence" | "price";
  /** Seconds since the call connected. */
  t: number;
};

export type EndReason = { reason: "persona" | "caller" | "timeout" };

export type CallHooks = {
  /** 1. Phone screen calls this when Answer is pressed. */
  startCall: (persona: PersonaId) => void;
  /** Optional text-only fallback. Starts the same agent without opening a microphone. */
  startTextCall?: (persona: PersonaId) => void;
  /** Sends one caller line during a text-only call. */
  sendText?: (text: string) => void;
  /** 2. Phone screen calls this when Hang up is pressed or 5:00 is reached. */
  endCall: () => void;
  /** 3. Wire calls this; phone screen listens. Call status changed. */
  onStatus: (status: CallStatus) => void;
  /** 4. Wire calls this; phone screen listens. One transcript line. */
  onLine: (line: CallLine) => void;
  /** 5. Wire calls this; phone screen listens. Who is talking now. */
  onSpeaking: (speaking: Speaking) => void;
  /** 6. Wire calls this; phone screen listens. A coach whisper fired. */
  onWhisper: (whisper: Whisper) => void;
  /** 7. Wire calls this; phone screen listens. The call ended, and why. */
  onEnded: (ended: EndReason) => void;
};
