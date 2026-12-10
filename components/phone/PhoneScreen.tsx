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

type BrowserHelp = { id: string; label: string; steps: string[]; href: string };

/** Fix steps per browser for a blocked microphone (F9). The visitor's own browser opens first. */
const MIC_HELP: BrowserHelp[] = [
  {
    id: "chrome",
    label: "Chrome on a computer",
    steps: [
      "Click the icon to the left of the web address.",
      "Switch Microphone on (or pick Site settings, then Microphone: Allow).",
      "Come back here and press Try again.",
    ],
    href: "https://support.google.com/chrome/answer/2693767",
  },
  {
    id: "android",
    label: "Chrome on Android",
    steps: [
      "Tap the icon to the left of the web address.",
      "Tap Permissions, then switch Microphone on.",
      "Press Try again.",
    ],
    href: "https://support.google.com/chrome/answer/2693767?co=GENIE.Platform%3DAndroid",
  },
  {
    id: "ios",
    label: "iPhone or iPad",
    steps: [
      "Tap the page menu (aA) in the address bar, then Website Settings.",
      "Set Microphone to Allow.",
      "Using Chrome on iPhone? Open the Settings app, tap Chrome, switch Microphone on.",
      "Press Try again.",
    ],
    href: "https://support.apple.com/guide/iphone/control-access-to-hardware-features-iph168c4bbd5/ios",
  },
  {
    id: "safari",
    label: "Safari on a Mac",
    steps: [
      "In the menu bar, click Safari, then Settings for this website.",
      "Set Microphone to Allow.",
      "Press Try again.",
    ],
    href: "https://support.apple.com/guide/safari/customize-settings-per-website-ibrw7f78f7fe/mac",
  },
  {
    id: "edge",
    label: "Edge",
    steps: [
      "Click the lock to the left of the web address.",
      "Open Permissions for this site and set Microphone to Allow.",
      "Press Try again.",
    ],
    href: "https://support.microsoft.com/en-us/windows/privacy/windows-camera-microphone-and-privacy",
  },
  {
    id: "firefox",
    label: "Firefox",
    steps: [
      "Click the crossed-out microphone in the address bar.",
      "Clear the Blocked setting for Use the microphone.",
      "Press Try again.",
    ],
    href: "https://support.mozilla.org/kb/how-manage-your-camera-and-microphone-permissions",
  },
];

function detectBrowser(): string {
  if (typeof navigator === "undefined") return "chrome";
  const ua = navigator.userAgent;
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  if (/Edg\//.test(ua)) return "edge";
  if (/Firefox\//.test(ua)) return "firefox";
  if (/Safari\//.test(ua) && !/Chrome|Chromium/.test(ua)) return "safari";
  return "chrome";
}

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
  // Talk time per side, in seconds, from the wire's speaking state (hook 5).
  const [talk, setTalk] = useState({ caller: 0, persona: 0 });
  const speakingRef = useRef(speaking);
  useEffect(() => {
    speakingRef.current = speaking;
  });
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
    let last = startedAt;
    const id = setInterval(() => {
      const now = Date.now();
      const dt = (now - last) / 1000;
      last = now;
      const sp = speakingRef.current;
      if (sp.caller || sp.persona) {
        setTalk((t) => ({
          caller: t.caller + (sp.caller ? dt : 0),
          persona: t.persona + (sp.persona ? dt : 0),
        }));
      }
      const elapsed = Math.floor((now - startedAt) / 1000);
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
      <section className={styles.call} aria-live="polite" data-phase={phase}>
        {(phase === "incoming" || phase === "checking-mic") && (
          <>
            <Avatar persona={persona} ringing={phase === "incoming"} />
            <h1 className={styles.name}>{persona.name}</h1>
            <p className={styles.business}>{persona.business}</p>
            <p className={styles.status}>
              {phase === "checking-mic" ? "Checking your microphone..." : "is calling..."}
            </p>
            <p className={styles.difficulty} data-level={persona.difficulty}>
              {persona.difficulty}: {persona.description}
            </p>
            <div className={styles.actions}>
              <div className={styles.action}>
                <Link href="/" className={`${styles.round} ${styles.decline}`} aria-label="Decline">
                  <PhoneGlyph down />
                </Link>
                <span aria-hidden="true">Decline</span>
              </div>
              <div className={styles.action}>
                <button
                  type="button"
                  className={`${styles.round} ${styles.answer}`}
                  onClick={answer}
                  disabled={phase === "checking-mic"}
                  aria-label="Answer"
                >
                  <PhoneGlyph />
                </button>
                <span aria-hidden="true">Answer</span>
              </div>
            </div>
          </>
        )}

        {phase === "mic-denied" && <MicDenied persona={persona} onRetry={answer} />}

        {(phase === "connecting" || phase === "live") && (
          <>
            <Avatar persona={persona} speaking={speaking.persona} />
            <h1 className={styles.name}>{persona.name}</h1>
            <p className={styles.timer} aria-label="Call time">
              {phase === "connecting" ? <span className={styles.connecting}>Connecting</span> : formatTime(seconds)}
            </p>
            <TalkBar talk={talk} persona={persona.name} speaking={speaking} />
            <p className={styles.line}>
              {lastLine ? (
                <>
                  <span className={styles.lineWho}>{lastLine.who === "persona" ? persona.name : "You"}</span>{" "}
                  {lastLine.text}
                </>
              ) : (
                " "
              )}
            </p>
            <div className={styles.actions}>
              <div className={styles.action}>
                <button
                  type="button"
                  className={`${styles.round} ${styles.decline}`}
                  onClick={hangUp}
                  aria-label="Hang up"
                >
                  <PhoneGlyph down />
                </button>
                <span aria-hidden="true">Hang up</span>
              </div>
            </div>
          </>
        )}

        {phase === "ended" && (
          <div className={styles.panel}>
            <h1 className={styles.panelTitle}>Scoring your call...</h1>
            <p className={styles.muted}>
              Call with {persona.name}, {formatTime(seconds)}
            </p>
            <TalkBar talk={talk} persona={persona.name} />
            <WhisperLog log={coach.log} enabled={coach.enabled} />
          </div>
        )}

        {phase === "error" && (
          <div className={styles.panel}>
            <h1 className={styles.panelTitle}>The call dropped</h1>
            <p className={styles.muted}>Something went wrong on our side. Nothing was saved.</p>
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

/** Live share of talk time, caller vs persona (F9). Built only from the wire's speaking state. */
function TalkBar({
  talk,
  persona,
  speaking,
}: {
  talk: { caller: number; persona: number };
  persona: string;
  speaking?: Speaking;
}) {
  const total = talk.caller + talk.persona;
  const you = total > 0 ? Math.round((talk.caller / total) * 100) : 50;
  const empty = total === 0;
  return (
    <div className={styles.talk} data-empty={empty || undefined}>
      <div className={styles.talkLabels}>
        <span data-on={speaking?.caller || undefined}>You {empty ? "" : `${you}%`}</span>
        <span className={styles.talkTitle}>Talk time</span>
        <span data-on={speaking?.persona || undefined}>
          {empty ? "" : `${100 - you}% `}
          {persona}
        </span>
      </div>
      <div
        className={styles.talkTrack}
        role="meter"
        aria-label={`Talk time: you ${you}%, ${persona} ${100 - you}%`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={you}
      >
        <span className={styles.talkYou} style={{ width: `${you}%` }} />
      </div>
    </div>
  );
}

function MicDenied({ persona, onRetry }: { persona: PersonaDisplay; onRetry: () => void }) {
  const mine = detectBrowser();
  const ordered = [...MIC_HELP].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  return (
    <div className={`${styles.panel} ${styles.micPanel}`}>
      <div className={styles.micIcon} aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <h1 className={styles.panelTitle}>Your microphone is blocked</h1>
      <p className={styles.muted}>
        {persona.name} can&apos;t hear you yet. Allow the microphone for this site, then try again. Nothing is
        recorded until you answer.
      </p>
      <button type="button" className={styles.wide} onClick={onRetry}>
        Try again
      </button>
      <div className={styles.fixes}>
        {ordered.map((b) => (
          <details key={b.id} className={styles.fix} open={b.id === mine}>
            <summary>
              {b.label}
              {b.id === mine && <span className={styles.yours}>Your browser</span>}
            </summary>
            <ol>
              {b.steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
            <a href={b.href} target="_blank" rel="noopener noreferrer">
              Full help page
            </a>
          </details>
        ))}
      </div>
      <Link href="/" className={styles.back}>
        Back to the menu
      </Link>
    </div>
  );
}

function PhoneGlyph({ down }: { down?: boolean }) {
  return (
    <svg
      width="30"
      height="30"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={down ? { transform: "rotate(135deg)" } : undefined}
    >
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
    </svg>
  );
}
