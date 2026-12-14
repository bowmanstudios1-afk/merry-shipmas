"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CallLine, CallStatus, EndReason, Speaking } from "@/lib/call-hooks";
import type { PersonaDisplay } from "@/lib/personas";
import type { CallListeners, UseWire } from "./wire";
import CoachPanel from "@/components/coach/CoachPanel";
import type { ScoreInput, Scorecard } from "@/app/api/score/scoring";
import { useCoach } from "@/components/coach/useCoach";
import styles from "./phone.module.css";
import Frame from "./Frame";
import Orb, { type OrbMode } from "./Orb";
import { useMicLevel } from "./useMicLevel";
import { buildInput, saveCall, scoreCall, StepError } from "./submitCall";
import { noteCallStarted, noteRefused } from "./dailyCalls";
import NextCall from "./NextCall";

/** Hard cap on call length (brief 2.1 step 6, guardrail 9.1). */
// 3:00 since F4b, to match the 180 s each call reserves in lib/limits.ts (CALL_CAP_SECONDS).
export const MAX_CALL_SECONDS = 180;

type BrowserHelp = { id: string; label: string; steps: string[]; href: string };

/** Fix steps per browser for a blocked microphone (F9). The visitor's own browser opens first. */
const MIC_HELP: BrowserHelp[] = [
  {
    id: "chrome",
    label: "Chrome on a computer",
    steps: [
      "Click the icon to the left of the web address.",
      "Switch Microphone on (or pick Site settings, then Microphone: Allow).",
      "Come back here and press Check again.",
    ],
    href: "https://support.google.com/chrome/answer/2693767",
  },
  {
    id: "android",
    label: "Chrome on Android",
    steps: [
      "Tap the icon to the left of the web address.",
      "Tap Permissions, then switch Microphone on.",
      "Press Check again.",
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
      "Press Check again.",
    ],
    href: "https://support.apple.com/guide/iphone/control-access-to-hardware-features-iph168c4bbd5/ios",
  },
  {
    id: "safari",
    label: "Safari on a Mac",
    steps: [
      "In the menu bar, click Safari, then Settings for this website.",
      "Set Microphone to Allow.",
      "Press Check again.",
    ],
    href: "https://support.apple.com/guide/safari/customize-settings-per-website-ibrw7f78f7fe/mac",
  },
  {
    id: "edge",
    label: "Edge",
    steps: [
      "Click the lock to the left of the web address.",
      "Open Permissions for this site and set Microphone to Allow.",
      "Press Check again.",
    ],
    href: "https://support.microsoft.com/en-us/windows/privacy/windows-camera-microphone-and-privacy",
  },
  {
    id: "firefox",
    label: "Firefox",
    steps: [
      "Click the crossed-out microphone in the address bar.",
      "Clear the Blocked setting for Use the microphone.",
      "Press Check again.",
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

// F4b: when the session route refuses a call over the daily limits, it leaves the reason in a
// short-lived cookie (the voice wire itself only reports "error"). Read it once, then clear it.
type Refusal = "visitor" | "site" | "configuration";

const REFUSALS: Record<Refusal, { kicker: string; title: string; body: string }> = {
  visitor: {
    kicker: "Daily limit",
    title: "You've used your 3 calls today, come back tomorrow",
    body: "Each visitor gets three practice calls a day. Your scorecards are still yours to share.",
  },
  site: {
    kicker: "Daily limit",
    title: "Today's calls are all used up, come back tomorrow",
    body: "Everyone shares one daily budget of practice minutes while this is a free beta.",
  },
  configuration: {
    kicker: "Paused",
    title: "Calls are paused for a moment",
    body: "We couldn't check today's call budget, so we didn't start the call. Try again in a few minutes.",
  },
};

function takeRefusal(): Refusal | null {
  const match = document.cookie.match(/(?:^|;\s*)ccsp_refusal=(visitor|site|configuration)(?:;|$)/);
  if (!match) return null;
  document.cookie = "ccsp_refusal=; Path=/; Max-Age=0; SameSite=Lax";
  return match[1] as Refusal;
}

function formatTime(total: number) {
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// F10b: the mic is checked on the ringing screen, before Answer, so a blocked or missing mic never
// starts a call or spends one of the visitor's 3 daily calls (tester note @victoria-2, 13 Dec).
type MicState = "checking" | "granted" | "prompt" | "denied" | "missing";
type MicProblem = "denied" | "missing";

async function hasMicDevice(): Promise<boolean> {
  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    return devices.some((d) => d.kind === "audioinput");
  } catch {
    return true; // can't tell: let the browser decide when Answer is pressed
  }
}

/** Reads the mic state without popping a permission prompt. */
async function readMic(): Promise<MicState> {
  if (!navigator.mediaDevices?.getUserMedia) return "missing";
  if (!(await hasMicDevice())) return "missing";
  try {
    const status = await navigator.permissions.query({ name: "microphone" as PermissionName });
    return status.state === "granted" ? "granted" : status.state === "denied" ? "denied" : "prompt";
  } catch {
    return "prompt"; // this browser can't report it (older Firefox, some Safari): it will ask on Answer
  }
}

/** Asks for the mic for real (may show the browser's prompt), then lets it go straight away. */
async function requestMic(): Promise<"granted" | MicProblem> {
  if (!navigator.mediaDevices?.getUserMedia) return "missing";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((t) => t.stop());
    return "granted";
  } catch (e) {
    const name = e instanceof DOMException ? e.name : "";
    return name === "NotFoundError" || name === "NotReadableError" || name === "OverconstrainedError"
      ? "missing"
      : "denied";
  }
}

type Props = { persona: PersonaDisplay; useWire: UseWire };

// F10: after the call, score it and save it, then open the share page.
type Submit =
  | { state: "working"; step: "score" | "save" }
  | { state: "failed"; message: string }
  | { state: "too-short" }
  | { state: "done" };

export default function PhoneScreen({ persona, useWire }: Props) {
  const [phase, setPhase] = useState<Phase>("incoming");
  const [lastLine, setLastLine] = useState<CallLine | null>(null);
  const [speaking, setSpeaking] = useState<Speaking>({ caller: false, persona: false });
  const [seconds, setSeconds] = useState(0);
  const [refusal, setRefusal] = useState<Refusal | null>(null);
  // Talk time per side, in seconds, from the wire's speaking state (hook 5).
  const [talk, setTalk] = useState({ caller: 0, persona: 0 });
  const speakingRef = useRef(speaking);
  useEffect(() => {
    speakingRef.current = speaking;
  });
  const endedRef = useRef(false);
  const coach = useCoach();
  const pushWhisper = coach.push;
  const noteSpeaking = coach.observe;
  // F10: everything the scorecard needs, kept for the whole page so a retry never loses it.
  const linesRef = useRef<CallLine[]>([]);
  const endReasonRef = useRef<EndReason["reason"] | null>(null);
  const inputRef = useRef<ScoreInput | null>(null);

  const listeners = useMemo<CallListeners>(
    () => ({
      onStatus: (status) => {
        // The wire's "ringing" is our incoming screen. Ignore anything once the call has ended.
        if (endedRef.current) return;
        if (status === "ended") endedRef.current = true;
        if (status === "error") {
          const r = takeRefusal();
          if (r === "visitor" || r === "site") noteRefused(r);
          setRefusal(r);
        }
        if (status === "live") noteCallStarted();
        setPhase(status === "ringing" ? "incoming" : status);
      },
      onLine: (line) => {
        // The last line can land just after hang-up: keep it until the scorecard input is built.
        if (!inputRef.current) linesRef.current.push(line);
        setLastLine(line);
      },
      onSpeaking: (s) => {
        setSpeaking(s);
        noteSpeaking(s);
      },
      onWhisper: (w) => {
        if (!endedRef.current) pushWhisper(w);
      },
      onEnded: ({ reason }) => {
        endedRef.current = true;
        endReasonRef.current ??= reason;
        setPhase("ended");
      },
    }),
    [pushWhisper, noteSpeaking],
  );

  const { startCall, endCall } = useWire(listeners);

  // F10b: mic state on the ringing screen. Kept live, so fixing it in the browser updates the line.
  const [mic, setMic] = useState<MicState>("checking");
  const [problem, setProblem] = useState<MicProblem>("denied");
  const [rechecking, setRechecking] = useState(false);
  const [stillBlocked, setStillBlocked] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let status: PermissionStatus | null = null;
    const refresh = () =>
      readMic().then((m) => {
        if (!cancelled) setMic(m);
      });
    refresh();
    navigator.permissions
      ?.query({ name: "microphone" as PermissionName })
      .then((s) => {
        if (cancelled) return;
        status = s;
        s.onchange = refresh;
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (status) status.onchange = null;
    };
  }, []);

  const showFix = useCallback((p: MicProblem) => {
    setProblem(p);
    setStillBlocked(false);
    setPhase("mic-denied");
  }, []);

  const answer = useCallback(async () => {
    // Known blocked: show the fix, never start the call or spend a daily call. "missing" still asks
    // the browser below (some list no devices before permission); that fails fast, without a call.
    if (mic === "denied") {
      showFix(mic);
      return;
    }
    setPhase("checking-mic");
    const got = await requestMic();
    setMic(got);
    if (got !== "granted") {
      showFix(got);
      return;
    }
    startCall(persona.id);
  }, [mic, persona.id, showFix, startCall]);

  // "Check again" on the fix screen: back to the ringing screen once the mic works, so the visitor
  // still chooses when to answer.
  const checkAgain = useCallback(async () => {
    setRechecking(true);
    const got = await requestMic();
    setRechecking(false);
    setMic(got);
    if (got === "granted") {
      setStillBlocked(false);
      setPhase("incoming");
    } else {
      setProblem(got);
      setStillBlocked(true);
    }
  }, []);

  const hangUp = useCallback((reason: EndReason["reason"] = "caller") => {
    if (endedRef.current) return;
    endedRef.current = true;
    endReasonRef.current ??= reason;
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
      if (elapsed >= MAX_CALL_SECONDS) hangUp("timeout");
    }, 250);
    return () => clearInterval(id);
  }, [live, hangUp]);

  // Leaving the page mid-call (back button) ends the session.
  const hangUpRef = useRef(hangUp);
  useEffect(() => {
    hangUpRef.current = hangUp;
  });
  const inCall = phase === "connecting" || phase === "live";
  // Only on unmount: a cleanup tied to inCall also fired on connecting -> error, which turned a
  // refused or failed call into "Call ended" and a scorecard for a call that never happened (F4b).
  const inCallRef = useRef(inCall);
  useEffect(() => {
    inCallRef.current = inCall;
  });
  useEffect(
    () => () => {
      if (inCallRef.current && !endedRef.current) hangUpRef.current();
    },
    [],
  );

  // F10: score and save once the call has ended. The input and any scorecard are kept in refs, so
  // "Try again" resumes from the step that failed and never re-sends a changed transcript.
  const router = useRouter();
  const [submit, setSubmit] = useState<Submit>({ state: "working", step: "score" });
  const scorecardRef = useRef<Scorecard | null>(null);
  const runningRef = useRef(false);
  const facts = useRef({ talk, seconds, log: coach.log, coachOn: coach.enabled });
  useEffect(() => {
    facts.current = { talk, seconds, log: coach.log, coachOn: coach.enabled };
  });
  const runSubmit = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    try {
      if (!inputRef.current) {
        const f = facts.current;
        const input = buildInput({
          persona: persona.id,
          lines: linesRef.current,
          whispers: f.log,
          talk: f.talk,
          endedBy: endReasonRef.current ?? "caller",
          coachOn: f.coachOn,
          durationSeconds: f.seconds,
        });
        if (!input) {
          setSubmit({ state: "too-short" });
          return;
        }
        inputRef.current = input;
      }
      const input = inputRef.current;
      if (!scorecardRef.current) {
        setSubmit({ state: "working", step: "score" });
        scorecardRef.current = await scoreCall(input);
      }
      setSubmit({ state: "working", step: "save" });
      const sharePath = await saveCall(input, scorecardRef.current);
      setSubmit({ state: "done" });
      router.replace(sharePath);
    } catch (e) {
      setSubmit({
        state: "failed",
        message: e instanceof StepError ? e.message : "Something went wrong on our side.",
      });
    } finally {
      runningRef.current = false;
    }
  }, [persona.id, router]);
  const submitted = useRef(false);
  useEffect(() => {
    if (phase !== "ended") return;
    // Let the last transcript line and talk-time tick land before the input is built.
    const id = setTimeout(() => {
      if (submitted.current) return;
      submitted.current = true;
      runSubmit();
    }, 600);
    return () => clearTimeout(id);
  }, [phase, runSubmit]);

  // F9b: orb state. The sphere forms when the call goes live and blows away on hang-up.
  const [dissolved, setDissolved] = useState(false);
  const micLevel = useMicLevel(phase === "live");
  // The orb pauses off-screen or in a hidden tab; never let that hold back the scoring panel.
  useEffect(() => {
    if (phase !== "ended") return;
    const id = setTimeout(() => setDissolved(true), 2500);
    return () => clearTimeout(id);
  }, [phase]);
  const orbMode: OrbMode =
    phase === "live" ? "sphere" : phase === "connecting" ? "gather" : phase === "ended" ? "dust" : "scatter";
  const showOrb =
    phase === "incoming" || phase === "checking-mic" || inCall || (phase === "ended" && !dissolved);
  const index =
    phase === "incoming" || phase === "checking-mic"
      ? "01 / 03  Incoming"
      : phase === "mic-denied"
        ? problem === "missing"
          ? "01 / 03  No mic"
          : "01 / 03  Mic blocked"
        : inCall
          ? "02 / 03  On call"
          : phase === "ended"
            ? "03 / 03  Scoring"
            : refusal
              ? "-- / 03  Limit"
              : "-- / 03  Dropped";
  const who = speaking.persona ? `${persona.name} is talking` : speaking.caller ? "You're talking" : "Listening";

  return (
    <Frame index={index} right={<span>{index.replace(/^\S+ \/ \S+\s+/, "")}</span>}>
      <main className={styles.screen}>
        <section className={styles.call} aria-live="polite" data-phase={phase}>
          {showOrb && (
            <div className={styles.stage}>
              <Orb
                mode={orbMode}
                speaking={speaking}
                callerLevel={micLevel}
                onDissolved={() => setDissolved(true)}
              />
            </div>
          )}

          {(phase === "incoming" || phase === "checking-mic") && (
            <>
              <p className={styles.kicker}>
                {phase === "checking-mic" ? "Checking your microphone" : "Incoming call"}
              </p>
              <h1 className={styles.name}>{persona.name}</h1>
              <p className={styles.business}>{persona.business}</p>
              <p className={styles.difficulty} data-level={persona.difficulty}>
                <span className={styles.level}>{persona.difficulty}</span> {persona.description}
              </p>
              {phase === "incoming" && <MicLine mic={mic} onFix={showFix} />}
              <div className={styles.actions}>
                <Link href="/" className={`${styles.btn} ${styles.ghost}`} aria-label="Decline">
                  <PhoneGlyph down />
                  Decline
                </Link>
                <button
                  type="button"
                  className={`${styles.btn} ${styles.solid}`}
                  onClick={answer}
                  disabled={phase === "checking-mic"}
                  aria-label="Answer"
                >
                  <PhoneGlyph />
                  Answer
                </button>
              </div>
            </>
          )}

          {phase === "mic-denied" && (
            <MicDenied
              persona={persona}
              problem={problem}
              onRetry={checkAgain}
              checking={rechecking}
              stillBlocked={stillBlocked}
            />
          )}

          {inCall && (
            <>
              <p className={styles.kicker} aria-hidden="true">
                {phase === "connecting" ? "Connecting" : who}
              </p>
              <h1 className={styles.name}>{persona.name}</h1>
              <p className={styles.timer} aria-label="Call time">
                {phase === "connecting" ? <span className={styles.connecting}>--:--</span> : formatTime(seconds)}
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
                <button
                  type="button"
                  className={`${styles.btn} ${styles.solid} ${styles.end}`}
                  onClick={() => hangUp("caller")}
                  aria-label="Hang up"
                >
                  <PhoneGlyph down />
                  Hang up
                </button>
              </div>
            </>
          )}

          {phase === "ended" && !dissolved && (
            <>
              <p className={styles.kicker}>Call ended</p>
              <h1 className={styles.name}>{persona.name}</h1>
              <p className={styles.timer}>{formatTime(seconds)}</p>
            </>
          )}

          {phase === "ended" && dissolved && (
            <div className={styles.panel}>
              <p className={styles.kicker}>Call with {persona.name}, {formatTime(seconds)}</p>
              {submit.state === "too-short" ? (
                <>
                  <h1 className={styles.panelTitle}>That call was too short to score</h1>
                  <p className={styles.muted}>
                    We didn&apos;t catch any words, so there&apos;s nothing to judge yet. Give {persona.name} a
                    proper pitch and you&apos;ll get a full scorecard.
                  </p>
                  <NextCall
                    persona={persona}
                    primary={`${styles.btn} ${styles.solid} ${styles.wide}`}
                    secondary={`${styles.btn} ${styles.ghost}`}
                    note={styles.callsLeft}
                  />
                </>
              ) : submit.state === "failed" ? (
                <>
                  <h1 className={styles.panelTitle}>We couldn&apos;t finish your scorecard</h1>
                  <p className={styles.muted} role="alert">
                    {submit.message} Your call is still here, so nothing is lost.
                  </p>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.solid} ${styles.wide}`}
                    onClick={runSubmit}
                  >
                    Try again
                  </button>
                  <TalkBar talk={talk} persona={persona.name} />
                  <p className={styles.orNext}>Or leave this one and start fresh:</p>
                  <NextCall
                    persona={persona}
                    primary={`${styles.btn} ${styles.ghost} ${styles.wide}`}
                    secondary={`${styles.btn} ${styles.ghost}`}
                    note={styles.callsLeft}
                  />
                </>
              ) : (
                <>
                  <h1 className={styles.panelTitle}>
                    {submit.state === "working" && submit.step === "save"
                      ? "Saving your scorecard..."
                      : submit.state === "done"
                        ? "Opening your scorecard..."
                        : "Scoring your call..."}
                  </h1>
                  <TalkBar talk={talk} persona={persona.name} />
                </>
              )}
            </div>
          )}

          {phase === "error" && refusal && (
            <div className={styles.panel}>
              <p className={styles.kicker}>{REFUSALS[refusal].kicker}</p>
              <h1 className={styles.panelTitle}>{REFUSALS[refusal].title}</h1>
              <p className={styles.muted}>{REFUSALS[refusal].body}</p>
              <Link href="/" className={`${styles.btn} ${styles.ghost}`}>
                Back to the menu
              </Link>
            </div>
          )}

          {phase === "error" && !refusal && (
            <div className={styles.panel}>
              <p className={styles.kicker}>Error</p>
              <h1 className={styles.panelTitle}>The call dropped</h1>
              <p className={styles.muted}>Something went wrong on our side. Nothing was saved.</p>
              <Link href="/" className={`${styles.btn} ${styles.ghost}`}>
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
    </Frame>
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
        <span className={styles.talkYou} style={{ width: empty ? 0 : `${you}%` }} />
      </div>
    </div>
  );
}

/** One line on the ringing screen saying whether the mic will work (F10b). */
function MicLine({ mic, onFix }: { mic: MicState; onFix: (p: MicProblem) => void }) {
  if (mic === "denied" || mic === "missing") {
    return (
      <p className={styles.micLine} data-state="bad">
        <span className={styles.micDot} aria-hidden="true" />
        {mic === "denied" ? "Your mic is blocked:" : "No microphone found:"}{" "}
        <button type="button" className={styles.micFix} onClick={() => onFix(mic)}>
          here&apos;s how to fix it
        </button>
      </p>
    );
  }
  const text =
    mic === "granted"
      ? "Mic ready"
      : mic === "prompt"
        ? "Your browser will ask for your mic when you answer"
        : "Checking your mic...";
  return (
    <p className={styles.micLine} data-state={mic === "granted" ? "ok" : "wait"}>
      <span className={styles.micDot} aria-hidden="true" />
      {text}
    </p>
  );
}

function MicDenied({
  persona,
  problem,
  onRetry,
  checking,
  stillBlocked,
}: {
  persona: PersonaDisplay;
  problem: MicProblem;
  onRetry: () => void;
  checking: boolean;
  stillBlocked: boolean;
}) {
  const mine = detectBrowser();
  const ordered = [...MIC_HELP].sort((a, b) => Number(b.id === mine) - Number(a.id === mine));
  const missing = problem === "missing";
  return (
    <div className={`${styles.panel} ${styles.micPanel}`}>
      <div className={styles.micIcon} aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
          <rect x="9" y="3" width="6" height="11" rx="3" stroke="currentColor" strokeWidth="1.8" />
          <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M4 4l16 16" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <h1 className={styles.panelTitle}>{missing ? "No microphone found" : "Your microphone is blocked"}</h1>
      <p className={styles.muted}>
        {missing
          ? `${persona.name} needs to hear you. Plug in a headset or mic (or close other apps using it), or open this page on a phone or laptop with a mic, then check again.`
          : `${persona.name} can't hear you yet. Allow the microphone for this site using the steps below, then check again.`}{" "}
        The call hasn&apos;t started, so none of your 3 daily calls is used.
      </p>
      <button
        type="button"
        className={`${styles.btn} ${styles.solid} ${styles.wide}`}
        onClick={onRetry}
        disabled={checking}
      >
        {checking ? "Checking..." : "Check again"}
      </button>
      {stillBlocked && !checking && (
        <p className={styles.stillBlocked} role="status">
          {missing ? "Still no microphone found." : "Still blocked."} Follow the steps below, then check again.
          {!missing && " Some browsers need the page reloaded after you change the setting."}
        </p>
      )}
      {!missing && (
        <Link
          href={`/call/${persona.id}`}
          target="_blank"
          rel="noopener noreferrer"
          className={`${styles.btn} ${styles.solid} ${styles.wide}`}
        >
          Open this call in a new tab
        </Link>
      )}
      {/* F17 adds a "Type instead" option here (after X13), for testers whose mic can't be fixed. */}
      {!missing && (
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
      )}
      {/* F20: testers whose mic can't be fixed still get to see what a scored call looks like. */}
      <Link href="/s/demo-discount-cave" className={`${styles.btn} ${styles.ghost}`}>
        No mic? See a real scored call
      </Link>
      <Link href="/" className={`${styles.btn} ${styles.ghost}`}>
        Back to the menu
      </Link>
    </div>
  );
}

function PhoneGlyph({ down }: { down?: boolean }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      style={down ? { transform: "rotate(135deg)" } : undefined}
    >
      <path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1l-2.3 2.2Z" />
    </svg>
  );
}
