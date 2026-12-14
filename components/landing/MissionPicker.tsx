"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { PERSONAS, PERSONA_IDS } from "@/lib/personas";
import type { PersonaId } from "@/lib/call-hooks";
import { progressKey, readProgress } from "@/lib/store/practice";
import { callsToday, CALLS_PER_DAY } from "@/components/phone/dailyCalls";
import { missions, nextMission } from "@/lib/voice/missions";
import styles from "@/app/home.module.css";

function subscribe(refresh: () => void) {
  window.addEventListener("pageshow", refresh);
  window.addEventListener("focus", refresh);
  return () => {
    window.removeEventListener("pageshow", refresh);
    window.removeEventListener("focus", refresh);
  };
}

function practiceSnapshot() {
  try {
    const cookies = document.cookie.split("; ");
    return PERSONA_IDS.map(key => {
      const prefix = progressKey(key) + "=";
      return cookies.find(pair => pair.startsWith(prefix))?.slice(prefix.length);
    }).join("|");
  } catch {
    return "";
  }
}

function useCallOptions() {
  const left = useSyncExternalStore(subscribe, () => callsToday().left, () => CALLS_PER_DAY);
  const embedded = useSyncExternalStore(subscribe, () => window.self !== window.top, () => false);
  return { left, target: embedded ? { target: "_blank", rel: "noopener noreferrer" } : undefined };
}

export default function MissionPicker({ open }: { open: boolean }) {
  const [choice, select] = useState<PersonaId | null>(null);
  const raw = useSyncExternalStore(subscribe, practiceSnapshot, () => "");
  const scores = raw.split("|").map(readProgress);
  const latest = scores.reduce((a, b) => (b && b.saved > (a?.saved ?? 0) ? b : a), null);
  const id = choice ?? (latest ? PERSONA_IDS[scores.indexOf(latest)] : "dave");
  const score = scores[PERSONA_IDS.indexOf(id)];
  const change = score && score.previous !== null ? score.latest - score.previous : null;
  const { left, target } = useCallOptions();
  const caller = PERSONAS[id];
  const next = useSyncExternalStore(subscribe, () => nextMission(id), () => 0);
  const [selection, setSelection] = useState<{ caller: PersonaId; next: number; index: number } | null>(null);
  const index = selection?.caller === id && selection.next === next ? selection.index : next;
  const mission = missions[id][index];
  const allowance = left === CALLS_PER_DAY
    ? `${left} free calls a day`
    : `${left} ${left === 1 ? "call" : "calls"} left today`;
  return (
    <div id="callers" className={styles.cta}>
      <div className={styles.choices} role="group" aria-label="Choose a practice mission">
        {PERSONA_IDS.map(key => (
          <button key={key} type="button" aria-pressed={key === id} onClick={() => { select(key); setSelection(null); }}>
            {PERSONAS[key].name}
            <span>{PERSONAS[key].difficulty}</span>
          </button>
        ))}
      </div>
      <div className={styles.brief}>
        <span>{caller.business}</span>
        <button type="button" onClick={() => setSelection({
          caller: id, next, index: (index + 1) % missions[id].length,
        })}>New mission ↻</button>
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div key={id + index} className={styles.mission}>
          <p>{mission.goal}</p>
          {score && (
            <div className={styles.progress}>
              <span>Last {score.latest}/100</span>
              {change !== null && <span data-up={change > 0}>
                {change === 0 ? "No change" : (change > 0 ? "+" : "−") + Math.abs(change) + " pts"}
              </span>}
              <span>Best {score.best}/100</span>
            </div>
          )}
          <details>
            <summary>Show an opening line</summary>
            <p>“{mission.opener}”</p>
          </details>
        </div>
      </div>
      {open && left > 0 ? (
        <Link href={`/call/${id}?mission=${index}`} className={styles.callButton}
          {...target}>
          <PhoneIcon />
          {score && score.best < 100 ? "Beat your score" : "Call " + caller.name}{target && " ↗"}
        </Link>
      ) : <p>{open ? "No calls left today. Try again tomorrow." : "Practice calls are paused."}</p>}
      {open && left > 0 && target && <p className={styles.ctaNote}>Opens in a new tab for microphone access.</p>}
      <p className={styles.ctaNote}>
        {open && left > 0 && allowance + "  ·  "}<Link href="/s/demo-discount-cave">See a sample scorecard</Link>
      </p>
    </div>
  );
}

function PhoneIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 4h3.5l1.8 4.4-2.3 1.4a11 11 0 0 0 6.2 6.2l1.4-2.3L20 15.5V19a1 1 0 0 1-1 1A15 15 0 0 1 4 5a1 1 0 0 1 1-1Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}
