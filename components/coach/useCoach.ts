"use client";

// Coach panel state (brief 3.3): on/off toggle, rate limit, one whisper at a time, in-memory log.
// Saving the log is X8's job; here it only lives for this page.
import { useCallback, useEffect, useRef, useState } from "react";
import type { Whisper } from "@/lib/call-hooks";
import { COACH_LIMITS, createWhisperLimiter } from "./limiter";

export type Coach = {
  enabled: boolean;
  setEnabled: (on: boolean) => void;
  /** The whisper on screen now, if any. */
  current: Whisper | null;
  dismiss: () => void;
  /** Every whisper shown, in order (type, t shown). */
  log: Whisper[];
  /** Feed every onWhisper from the wire here. */
  push: (w: Whisper) => void;
};

export function useCoach(): Coach {
  const [enabled, setEnabledState] = useState(true);
  const [current, setCurrent] = useState<Whisper | null>(null);
  const [log, setLog] = useState<Whisper[]>([]);
  const enabledRef = useRef(true);
  const accept = useRef(createWhisperLimiter());
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const dismiss = useCallback(() => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = null;
    setCurrent(null);
  }, []);

  const setEnabled = useCallback(
    (on: boolean) => {
      enabledRef.current = on;
      setEnabledState(on);
      if (!on) dismiss();
    },
    [dismiss],
  );

  const push = useCallback(
    (w: Whisper) => {
      if (!enabledRef.current || !accept.current(w.t)) return;
      setLog((prev) => [...prev, w]);
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setCurrent(w);
      hideTimer.current = setTimeout(() => {
        hideTimer.current = null;
        setCurrent(null);
      }, COACH_LIMITS.SHOW_MS);
    },
    [],
  );

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  return { enabled, setEnabled, current, dismiss, log, push };
}
