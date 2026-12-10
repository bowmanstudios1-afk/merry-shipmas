"use client";

// Fake wire for testing the phone screen. No voice SDK, no network.
// Runs ringing -> connecting -> live and sends a couple of transcript lines.
import { useCallback, useEffect, useRef } from "react";
import type { PersonaId } from "@/lib/call-hooks";
import type { CallControls, CallListeners } from "./wire";

const FAKE_LINES: Record<PersonaId, string[]> = {
  priya: ["Hiya, Priya's, sorry, it's mad in here. Who's this?", "Two flat whites, Sam! Sorry, go on."],
  dave: ["Yeah?", "Go on. Make it quick, I'm under a sink."],
  margaret: ["Good afternoon, Margaret speaking.", "And how did you get this number?"],
};

export function useFakeWire(listeners: CallListeners): CallControls {
  const listenersRef = useRef(listeners);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const running = useRef(false);

  useEffect(() => {
    listenersRef.current = listeners;
  });

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  const after = (ms: number, fn: () => void) => {
    timers.current.push(setTimeout(fn, ms));
  };

  useEffect(() => {
    listenersRef.current.onStatus("ringing");
    return () => {
      clear();
      running.current = false;
    };
  }, []);

  const startCall = useCallback((persona: PersonaId) => {
    if (running.current) return;
    running.current = true;
    const l = () => listenersRef.current;
    l().onStatus("connecting");
    after(1200, () => {
      l().onStatus("live");
      const [first, second] = FAKE_LINES[persona];
      after(800, () => l().onSpeaking({ caller: false, persona: true }));
      after(1000, () => l().onLine({ who: "persona", text: first, t: 1 }));
      after(2200, () => l().onSpeaking({ caller: false, persona: false }));
      after(3000, () => l().onSpeaking({ caller: true, persona: false }));
      after(3500, () => l().onLine({ who: "caller", text: "Hi, I'm calling about your website.", t: 3.5 }));
      after(5000, () => l().onSpeaking({ caller: false, persona: true }));
      after(5500, () => l().onLine({ who: "persona", text: second, t: 5.5 }));
      after(7000, () => l().onSpeaking({ caller: false, persona: false }));
    });
  }, []);

  const endCall = useCallback(() => {
    if (!running.current) return;
    running.current = false;
    clear();
    listenersRef.current.onSpeaking({ caller: false, persona: false });
    listenersRef.current.onStatus("ended");
    listenersRef.current.onEnded({ reason: "caller" });
  }, []);

  return { startCall, endCall };
}
