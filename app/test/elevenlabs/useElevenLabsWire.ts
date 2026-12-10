"use client";

// Real ElevenLabs wire for the test page, mapped straight onto the frozen hooks
// (lib/call-hooks.ts). Thin on purpose: SDK callbacks in, hook calls out.
import { useConversation } from "@elevenlabs/react";
import { useCallback, useEffect, useRef } from "react";
import type { EndReason, PersonaId, Speaking } from "@/lib/call-hooks";
import { MAX_CALL_SECONDS } from "@/components/phone/PhoneScreen";
import type { CallControls, CallListeners } from "@/components/phone/wire";

/** vad_score at or above this counts as the caller speaking (brief 3.2, tune later). */
const VAD_SPEAKING = 0.5;
/** After end_call, let Dave's goodbye finish playing, but never wait longer than this. */
const GOODBYE_MAX_MS = 4000;

export function useElevenLabsWire(listeners: CallListeners): CallControls {
  const l = useRef(listeners);
  useEffect(() => {
    l.current = listeners;
  });

  const connectedAt = useRef(0);
  const endReason = useRef<EndReason["reason"] | null>(null);
  const finished = useRef(false);
  const speaking = useRef<Speaking>({ caller: false, persona: false });
  const personaSpeaking = useRef(false);

  const since = () => (connectedAt.current ? (Date.now() - connectedAt.current) / 1000 : 0);

  // Both only touch refs, so they are stable for the whole call.
  const setSpeaking = useCallback((next: Speaking) => {
    const cur = speaking.current;
    if (cur.caller === next.caller && cur.persona === next.persona) return;
    speaking.current = next;
    l.current.onSpeaking(next);
  }, []);

  const finish = useCallback(
    (reason: EndReason["reason"]) => {
      if (finished.current) return;
      finished.current = true;
      setSpeaking({ caller: false, persona: false });
      l.current.onStatus("ended");
      l.current.onEnded({ reason });
    },
    [setSpeaking],
  );

  const conversation = useConversation({
    onConnect: () => {
      connectedAt.current = Date.now();
      l.current.onStatus("live");
    },
    onMessage: ({ message, source }) => {
      if (!message.trim()) return;
      l.current.onLine({ who: source === "user" ? "caller" : "persona", text: message, t: since() });
    },
    onModeChange: ({ mode }) => {
      personaSpeaking.current = mode === "speaking";
      setSpeaking({ caller: speaking.current.caller, persona: personaSpeaking.current });
    },
    onVadScore: ({ vadScore }) => {
      setSpeaking({ caller: vadScore >= VAD_SPEAKING, persona: speaking.current.persona });
    },
    onDisconnect: (details) => {
      if (finished.current) return;
      if (details.reason === "error" && !endReason.current) {
        finished.current = true;
        setSpeaking({ caller: false, persona: false });
        l.current.onStatus("error");
        return;
      }
      finish(endReason.current ?? (details.reason === "agent" ? "persona" : "caller"));
    },
    onError: (message) => console.error("ElevenLabs:", message),
  });

  const { startSession, endSession } = conversation;
  const endSessionRef = useRef(endSession);
  useEffect(() => {
    endSessionRef.current = endSession;
  });

  useEffect(() => {
    l.current.onStatus("ringing");
    return () => {
      // Leaving the page always closes the session.
      if (connectedAt.current && !finished.current) endSessionRef.current();
    };
  }, []);

  const startCall = useCallback(
    async (_persona: PersonaId) => {
      void _persona; // The test page only has Dave; his agent id lives on the server.
      l.current.onStatus("connecting");
      try {
        const res = await fetch("/api/session/elevenlabs", { method: "POST" });
        const { token } = (await res.json()) as { token?: string };
        if (!res.ok || !token) throw new Error("no token");
        if (finished.current) return; // Hung up while connecting.
        startSession({
          conversationToken: token,
          connectionType: "webrtc",
          clientTools: {
            // Dave hangs up himself (brief 1.2). Fires after his goodbye line.
            end_call: () => {
              endReason.current = "persona";
              const started = Date.now();
              const wait = () => {
                if (!personaSpeaking.current || Date.now() - started > GOODBYE_MAX_MS) {
                  endSessionRef.current();
                  finish("persona");
                } else setTimeout(wait, 200);
              };
              setTimeout(wait, 300);
            },
          },
        });
      } catch {
        finished.current = true;
        l.current.onStatus("error");
      }
    },
    [startSession, finish],
  );

  const endCall = useCallback(() => {
    if (finished.current) return;
    // The phone screen calls endCall for both Hang up and the 5:00 cap.
    const reason = since() >= MAX_CALL_SECONDS ? "timeout" : "caller";
    endReason.current = reason;
    endSessionRef.current();
    finish(reason);
  }, [finish]);

  return { startCall, endCall };
}
