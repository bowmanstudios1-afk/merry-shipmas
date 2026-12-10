"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CallLine, CallStatus, Speaking } from "@/lib/call-hooks";
import type { PersonaDisplay } from "@/lib/personas";
import type { CallListeners, UseWire } from "./wire";
import CoachPanel, { WhisperLog } from "@/components/coach/CoachPanel";
import { useCoach } from "@/components/coach/useCoach";
import styles from "./phone.module.css";

/** Hard cap on call length (brief 2.1 step 6, guardrail 9.1). */
export const MAX_CALL_SECONDS = 300;

const MIC_DENIED_TEXT =
  "We need your microphone to make the call. Click the lock icon in your address bar, allow Microphone, then press Try again.";

const FIX_LINKS = [
  { label: "Chrome", href: "https://support.google.com/chrome/answer/2693767" },
  { label: "Safari", href: "https://support.apple.com/guide/safari/customize-settings-per-website-ibrw7f78f7fe/mac" },
  { label: "Edge", href: "https://support.microsoft.com/en-us/windows/privacy/windows-camera-microphone-and-privacy" },
];

type Phase = "incoming" | "checking-mic" | CallStatus;

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

async function micAllowed(): Promise<boolean> {
  if (!navigator.mediaDevices?.getUserMedia) return false;
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

type Props = { persona: PersonaDisplay; useWire: UseWire };

export default function PhoneScreen({ persona, useWire }: Props) {
  const [phase, setPhase] = useState<Phase>("incoming");
  const [lastLine, setLastLine] = useState<CallLine | null>(null);
  const [speaking, setSpeaking] = useState<Speaking>({ caller: false, persona: false });
  const [seconds, setSeconds] = useState(0);
  const endedRef = useRef(false);
  const coach = useCoach();
  const pushWhisper = coach.push;

  const listeners = useMemo<CallListeners>(
    () => ({
      onStatus: (status) => {
        // The wire's "ringing" is our incoming screen. Ignore anything once the call has ended.
        if (endedRef.current) return;
        if (status === "ended") endedRef.current = true;
        setPhase(status === "ringing" ? "incoming" : status);
      },
      onLine: (line) => setLastLine(line),
      onSpeaking: (s) => setSpeaking(s),
      onWhisper: (w) => {
        if (!endedRef.current) pushWhisper(w);
      },
      onEnded: () => {
        endedRef.current = true;
        setPhase("ended");
      },
    }),
    [pushWhisper],
  );

  const { startCall, endCall } = useWire(listeners);

  const answer = useCallback(async () => {
    setPhase("checking-mic");
    if (!(await micAllowed())) {
      setPhase("mic-denied");
      return;
    }
    startCall(persona.id);
  }, [persona.id, startCall]);

  const hangUp = useCallback(() => {
    if (endedRef.current) return;
    endedRef.current = true;
    endCall();
    setPhase("ended");
  }, [endCall]);

  // Call timer: starts at "live", auto hang-up at the cap.
  const live = phase === "live";
  useEffect(() => {
    if (!live) return;
    const startedAt = Date.now();
    const id = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      setSeconds(Math.min(elapsed, MAX_CALL_SECONDS));
      if (elapsed >= MAX_CALL_SECONDS) hangUp();
    }, 250);
    return () => clearInterval(id);
  }, [live, hangUp]);

  // Leaving the page mid-call (back button) ends the session.
  const hangUpRef = useRef(hangUp);
  useEffect(() => {
    hangUpRef.current = hangUp;
  });
  const inCall = phase === "connecting" || phase === "live";
  useEffect(() => {
    if (!inCall) return;
    return () => {
      if (!endedRef.current) hangUpRef.current();
    };
  }, [inCall]);

  return (
    <main className={styles.screen}>
      <section className={styles.call} aria-live="polite">
        {(phase === "incoming" || phase === "checking-mic") && (
          <>
            <Avatar persona={persona} ringing />
            <h1 className={styles.name}>{persona.name}</h1>
            <p className={styles.business}>{persona.business}</p>
            <p className={styles.status}>
              {phase === "checking-mic" ? "Checking your microphone..." : "is calling..."}
            </p>
            <div className={styles.actions}>
              <Link href="/" className={`${styles.round} ${styles.decline}`}>
                Decline
              </Link>
              <button
                type="button"
                className={`${styles.round} ${styles.answer}`}
                onClick={answer}
                disabled={phase === "checking-mic"}
              >
                Answer
              </button>
            </div>
          </>
        )}

        {phase === "mic-denied" && (
          <div className={styles.panel}>
            <h1 className={styles.panelTitle}>Microphone blocked</h1>
            <p>{MIC_DENIED_TEXT}</p>
            <button type="button" className={styles.wide} onClick={answer}>
              Try again
            </button>
            <p className={styles.fixLabel}>How to fix:</p>
            <ul className={styles.fixLinks}>
              {FIX_LINKS.map((l) => (
                <li key={l.label}>
                  <a href={l.href} target="_blank" rel="noopener noreferrer">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
            <Link href="/" className={styles.back}>
              Back to the menu
            </Link>
          </div>
        )}

        {(phase === "connecting" || phase === "live") && (
          <>
            <Avatar persona={persona} speaking={speaking.persona} />
            <h1 className={styles.name}>{persona.name}</h1>
            <p className={styles.timer} aria-label="Call time">
              {phase === "connecting" ? "Connecting..." : formatTime(seconds)}
            </p>
            <p className={styles.line}>
              {lastLine ? `${lastLine.who === "persona" ? persona.name : "You"}: ${lastLine.text}` : " "}
            </p>
            <div className={styles.actions}>
              <button type="button" className={`${styles.round} ${styles.decline}`} onClick={hangUp}>
                Hang up
              </button>
            </div>
          </>
        )}

        {phase === "ended" && (
          <div className={styles.panel}>
            <h1 className={styles.panelTitle}>Scoring your call...</h1>
            <p className={styles.muted}>Call with {persona.name}, {formatTime(seconds)}</p>
            <WhisperLog log={coach.log} enabled={coach.enabled} />
          </div>
        )}

        {phase === "error" && (
          <div className={styles.panel}>
            <h1 className={styles.panelTitle}>The call dropped</h1>
            <p>Something went wrong on our side. Nothing was saved.</p>
            <Link href="/" className={styles.back}>
              Back to the menu
            </Link>
          </div>
        )}
      </section>

      {/* Fixed Coach slot (brief 3.3); its size is reserved so the layout never moves. */}
      <section className={styles.coach} aria-label="Coach">
        <CoachPanel coach={coach} />
      </section>

      <footer className={styles.notice}>
        <p>You are talking to an AI. This is practice.</p>
        <p>Don&apos;t say your real name or company details. Scorecards can be shared by link.</p>
      </footer>
    </main>
  );
}

function Avatar({
  persona,
  ringing,
  speaking,
}: {
  persona: PersonaDisplay;
  ringing?: boolean;
  speaking?: boolean;
}) {
  const cls = [styles.avatar, ringing && styles.ringing, speaking && styles.speaking].filter(Boolean).join(" ");
  return (
    <div className={cls} aria-hidden="true">
      {persona.name[0]}
    </div>
  );
}
