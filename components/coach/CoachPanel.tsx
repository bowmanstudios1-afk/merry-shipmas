"use client";

// Coach card contents (brief 3.3). Lives inside the fixed Coach slot, so the layout never moves.
import type { Whisper } from "@/lib/call-hooks";
import type { Coach } from "./useCoach";
import styles from "./coach.module.css";

/** Whisper text and colour per trigger (brief 3.2). red = stop, amber = ask, green = good. */
export const WHISPERS: Record<Whisper["type"], { text: string; tone: "red" | "amber" | "green"; icon: string }> = {
  monologue: { text: "Stop. Ask him a question.", tone: "red", icon: "■" },
  silence: { text: "Say something. Ask a question.", tone: "amber", icon: "?" },
  price: { text: "Buying signal. Don't discount.", tone: "green", icon: "✓" },
};

function formatT(t: number) {
  const s = Math.floor(t);
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}

export default function CoachPanel({ coach }: { coach: Coach }) {
  const w = coach.current;
  const spec = w ? WHISPERS[w.type] : null;
  return (
    <div className={styles.panel}>
      <div className={styles.head}>
        <span className={styles.label}>Coach</span>
        <button
          type="button"
          className={styles.toggle}
          aria-pressed={coach.enabled}
          onClick={() => coach.setEnabled(!coach.enabled)}
        >
          {coach.enabled ? "On" : "Off"}
        </button>
      </div>
      <div className={styles.body} aria-live="assertive">
        {w && spec ? (
          <button
            type="button"
            key={`${w.type}-${w.t}`}
            className={`${styles.whisper} ${styles[spec.tone]}`}
            onClick={coach.dismiss}
            aria-label={`${spec.text} Tap to dismiss.`}
          >
            <span className={styles.icon} aria-hidden="true">
              {spec.icon}
            </span>
            {spec.text}
          </button>
        ) : (
          <span className={styles.idle}>{coach.enabled ? "Listening..." : "Coach is off"}</span>
        )}
      </div>
    </div>
  );
}

/** Test view of the in-memory whisper log, shown after the call ends. */
export function WhisperLog({ log, enabled }: { log: Whisper[]; enabled: boolean }) {
  return (
    <div className={styles.log}>
      <p className={styles.logTitle}>Whisper log (test)</p>
      {log.length === 0 ? (
        <p className={styles.logEmpty}>{enabled ? "No whispers this call." : "Coach was off."}</p>
      ) : (
        <ol>
          {log.map((w) => (
            <li key={`${w.type}-${w.t}`}>
              <span className={styles[WHISPERS[w.type].tone]}>{formatT(w.t)}</span> {w.type}:{" "}
              {WHISPERS[w.type].text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
