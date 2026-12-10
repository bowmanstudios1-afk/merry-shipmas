"use client";

import { RealtimeAgent, RealtimeSession, tool } from "@openai/agents/realtime";
import { useCallback, useEffect, useRef } from "react";
import type { EndReason, PersonaId } from "@/lib/call-hooks";
import type { CallControls, CallListeners } from "@/components/phone/wire";

const MODEL = "gpt-realtime-2.1";

const DAVE_INSTRUCTIONS = `
You are role-playing a real small-business owner receiving a cold sales call.
Never say you are an AI unless the caller sincerely asks whether this is real. Then say:
"This is a practice call with an AI. Carry on if you like."
Push back like a real busy person. Be blunt, impatient or sarcastic when the caller is weak.
Never be hateful. Attack the pitch, not the person. Keep every reply to 1 or 2 short sentences.
Never coach the caller, give sales tips, or step out of character.

You are Dave, 51, and run a two-van plumbing business in Croydon. You are under a sink,
your hands are wet, and the phone is on speaker. You are grumpy and give the caller one chance.
Start with: "Yeah, Dave. Make it quick, I'm under a sink."
Use objections such as "I'm busy", "Send me an email", "I get all my work from word of mouth",
and "How much is this going to cost me?" Warm up only for a specific, relevant point about plumbers.
Hang up if they open with "How are you today?", read a script, waffle without a question, or get
your business wrong. When you hang up, say one short goodbye line and then call end_call.
`.trim();

type SessionResponse = { clientSecret?: string; error?: string };

function secondsSince(startedAt: number | null) {
  return startedAt ? Math.max(0, (Date.now() - startedAt) / 1000) : 0;
}

export function useOpenAIWire(listeners: CallListeners): CallControls {
  const listenersRef = useRef(listeners);
  const sessionRef = useRef<RealtimeSession | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const endingRef = useRef(false);
  const emittedItemsRef = useRef(new Set<string>());

  useEffect(() => {
    listenersRef.current = listeners;
  }, [listeners]);

  const finish = useCallback((reason: EndReason["reason"]) => {
    if (endingRef.current) return;
    endingRef.current = true;
    sessionRef.current?.close();
    sessionRef.current = null;
    listenersRef.current.onSpeaking({ caller: false, persona: false });
    listenersRef.current.onStatus("ended");
    listenersRef.current.onEnded({ reason });
  }, []);

  const endCall = useCallback(() => finish("caller"), [finish]);

  const startCall = useCallback(
    async (persona: PersonaId) => {
      if (persona !== "dave" || sessionRef.current) return;

      endingRef.current = false;
      emittedItemsRef.current.clear();
      listenersRef.current.onStatus("connecting");

      try {
        const tokenResponse = await fetch("/api/session/openai", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
        });
        const token = (await tokenResponse.json()) as SessionResponse;
        if (!tokenResponse.ok || !token.clientSecret) {
          throw new Error(token.error ?? "The OpenAI session could not start.");
        }

        const endCallTool = tool({
          name: "end_call",
          description: "End the phone call after Dave has said a short goodbye line.",
          parameters: undefined,
          execute: async () => {
            finish("persona");
            return "The call ended.";
          },
        });

        const agent = new RealtimeAgent({
          name: "Dave",
          instructions: DAVE_INSTRUCTIONS,
          voice: "cedar",
          tools: [endCallTool],
        });
        const session = new RealtimeSession(agent, { model: MODEL });
        sessionRef.current = session;

        session.on("audio_start", () => {
          listenersRef.current.onSpeaking({ caller: false, persona: true });
        });
        session.on("audio_stopped", () => {
          listenersRef.current.onSpeaking({ caller: false, persona: false });
        });
        session.on("transport_event", (event) => {
          if (event.type === "input_audio_buffer.speech_started") {
            listenersRef.current.onSpeaking({ caller: true, persona: false });
          }
          if (event.type === "input_audio_buffer.speech_stopped") {
            listenersRef.current.onSpeaking({ caller: false, persona: false });
          }
        });
        session.on("history_updated", (history) => {
          for (const item of history) {
            if (item.type !== "message" || item.role === "system" || item.status !== "completed") {
              continue;
            }
            const key = `${item.itemId}:${item.status}`;
            if (emittedItemsRef.current.has(key)) continue;

            const text = item.content
              .map((part) =>
                "text" in part ? part.text : "transcript" in part ? part.transcript : null,
              )
              .filter((part): part is string => Boolean(part))
              .join(" ")
              .trim();
            if (!text) continue;

            emittedItemsRef.current.add(key);
            listenersRef.current.onLine({
              who: item.role === "assistant" ? "persona" : "caller",
              text,
              t: secondsSince(startedAtRef.current),
            });
          }
        });
        session.on("error", (error) => {
          console.error("OpenAI Realtime session error", error);
          if (endingRef.current) return;
          endingRef.current = true;
          session.close();
          sessionRef.current = null;
          listenersRef.current.onSpeaking({ caller: false, persona: false });
          listenersRef.current.onStatus("error");
        });

        await session.connect({ apiKey: token.clientSecret });
        if (endingRef.current) {
          session.close();
          return;
        }
        startedAtRef.current = Date.now();
        listenersRef.current.onStatus("live");
        session.transport.requestResponse?.();
      } catch (error) {
        console.error("OpenAI Realtime connection failed", error);
        sessionRef.current?.close();
        sessionRef.current = null;
        listenersRef.current.onStatus("error");
      }
    },
    [finish],
  );

  useEffect(
    () => () => {
      endingRef.current = true;
      sessionRef.current?.close();
      sessionRef.current = null;
    },
    [],
  );

  return { startCall, endCall };
}
