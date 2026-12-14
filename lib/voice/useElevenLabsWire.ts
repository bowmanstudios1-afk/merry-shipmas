"use client";

// Owned by Xavi (lib/voice/, brief 10.1) since F8 moved it here from Fred's test page.
// Real ElevenLabs wire for /call/dave, mapped straight onto the frozen hooks
// (lib/call-hooks.ts). Thin on purpose: SDK callbacks in, hook calls out.
import { useConversation } from "@elevenlabs/react";
import { useCallback, useEffect, useRef } from "react";
import type { EndReason, PersonaId, Speaking } from "@/lib/call-hooks";
import type { CallControls, CallListeners } from "@/components/phone/wire";
import { PERSONA_PROMPTS } from "@/lib/personas/prompts";
import { CALL_CAP_SECONDS } from "./callConfig";
import { COACH, createCoachTriggers } from "./coachTriggers";
import { buildScenarioPrompt, pickScenario } from "./scenarios.mjs";

/** How often the coach timers are checked while live. */
const COACH_TICK_MS = 250;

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

  // Coach triggers (brief 3.2): fed by vad_score, mode changes and agent_response.
  // Created on mount (not during render); event handlers read it through the ref.
  const coach = useRef<ReturnType<typeof createCoachTriggers> | null>(null);
  useEffect(() => {
    coach.current = createCoachTriggers((type, now) => {
      if (finished.current || !connectedAt.current) return;
      l.current.onWhisper({ type, t: (now - connectedAt.current) / 1000 });
    });
  }, []);
  const tickTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const capTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopTick = () => {
    if (tickTimer.current) clearInterval(tickTimer.current);
    tickTimer.current = null;
  };
  const stopCap = () => {
    if (capTimer.current) clearTimeout(capTimer.current);
    capTimer.current = null;
  };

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
      stopTick();
      stopCap();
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
      stopTick();
      tickTimer.current = setInterval(() => coach.current?.tick(Date.now()), COACH_TICK_MS);
      stopCap();
      capTimer.current = setTimeout(() => {
        if (finished.current) return;
        endReason.current = "timeout";
        endSessionRef.current();
        finish("timeout");
      }, CALL_CAP_SECONDS * 1000);
    },
    onMessage: ({ message, source }) => {
      if (!message.trim()) return;
      // agent_response: check for price words as soon as it arrives, before the line is shown.
      if (source !== "user") coach.current?.agentResponse(message, Date.now());
      l.current.onLine({ who: source === "user" ? "caller" : "persona", text: message, t: since() });
    },
    onModeChange: ({ mode }) => {
      personaSpeaking.current = mode === "speaking";
      coach.current?.persona(personaSpeaking.current, Date.now());
      setSpeaking({ caller: speaking.current.caller, persona: personaSpeaking.current });
    },
    onVadScore: ({ vadScore }) => {
      coach.current?.vad(vadScore, Date.now());
      setSpeaking({ caller: vadScore >= COACH.VAD_SPEAKING, persona: speaking.current.persona });
    },
    onDisconnect: (details) => {
      if (finished.current) return;
      if (details.reason === "error" && !endReason.current) {
        finished.current = true;
        stopTick();
        setSpeaking({ caller: false, persona: false });
        l.current.onStatus("error");
        return;
      }
      finish(endReason.current ?? (details.reason === "agent" ? "persona" : "caller"));
    },
    onError: (message) => {
      console.error("ElevenLabs:", message);
      if (finished.current) return;
      finished.current = true;
      stopTick();
      stopCap();
      setSpeaking({ caller: false, persona: false });
      l.current.onStatus("error");
    },
  });

  const { startSession, endSession } = conversation;
  const endSessionRef = useRef(endSession);
  useEffect(() => {
    endSessionRef.current = endSession;
  });

  useEffect(() => {
    l.current.onStatus("ringing");
    return () => {
      stopTick();
      stopCap();
      // Leaving the page always closes the session.
      if (connectedAt.current && !finished.current) endSessionRef.current();
    };
  }, []);

  const startCall = useCallback(
    async (persona: PersonaId) => {
      l.current.onStatus("connecting");
      try {
        const scenarioKey = "ccsp_scenario_" + persona;
        let previousScenario: string | null = null;
        try {
          previousScenario = sessionStorage.getItem(scenarioKey);
        } catch {
          // Storage can be disabled in strict privacy modes. Random selection still works.
        }
        const scenario = pickScenario(persona, Math.random, previousScenario);
        try {
          sessionStorage.setItem(scenarioKey, scenario.id);
        } catch {
          // Never block a paid call because the browser refused local storage.
        }
        const res = await fetch("/api/session/elevenlabs", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ persona }),
        });
        const { token } = (await res.json()) as { token?: string };
        if (!res.ok || !token) throw new Error("no token");
        if (finished.current) return; // Hung up while connecting.
        await startSession({
          conversationToken: token,
          connectionType: "webrtc",
          overrides: {
            agent: {
              prompt: { prompt: buildScenarioPrompt(PERSONA_PROMPTS[persona].prompt, scenario) },
              firstMessage: scenario.firstMessage,
            },
          },
          // Dave hangs up himself (brief 1.2) with ElevenLabs' built-in end_call tool:
          // the server closes the session, and onDisconnect reports reason "agent".
        });
      } catch {
        finished.current = true;
        l.current.onStatus("error");
      }
    },
    [startSession],
  );

  const endCall = useCallback(() => {
    if (finished.current) return;
    // The wire owns the cap timer; a UI-triggered end is the caller hanging up.
    const reason = "caller";
    endReason.current = reason;
    endSessionRef.current();
    finish(reason);
  }, [finish]);

  return { startCall, endCall };
}
