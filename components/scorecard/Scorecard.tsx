// F7: the scorecard (brief 4.2, exact order). Mobile first (375px).
// Renders what /api/score returns. The 3 buttons are inert until F10 wires them.
import { PERSONAS } from "@/lib/personas";
import { formatTime, type Scorecard as ScorecardData } from "@/app/api/score/scoring";
import styles from "./scorecard.module.css";
import frame from "@/components/phone/frame.module.css";
import { fontVars } from "@/components/phone/theme";
import CountUp from "./CountUp";
import type { ReactNode } from "react";

type Props = {
  data: ScorecardData;
  onCallAgain?: () => void;
  onHarder?: () => void;
  onCopyLink?: () => void;
  /** F10: replaces the 3 end-of-call buttons (the share page shows its own). */
  actions?: ReactNode;
};

const ENDED = { persona: "hung up", caller: "You hung up", timeout: "5:00 limit" } as const;

export function Scorecard({ data, onCallAgain, onHarder, onCopyLink, actions }: Props) {
  const p = PERSONAS[data.persona];
  const o = data.outcome;
  const passed = data.checks.filter((c) => c.pass).length;
  const ended = data.endedBy === "persona" ? `${p.name} ${ENDED.persona}` : ENDED[data.endedBy];

  return (
    <article className={`${fontVars} ${frame.theme} ${styles.card}`} aria-label="Your call scorecard">
      <header className={styles.head}>
        <p className={styles.who}>
          {p.name} · {p.business}
        </p>
        <p className={styles.score}>
          <span className={styles.scoreNum}>
            <CountUp value={data.score} />
          </span>
          <span className={styles.scoreOf}>/100</span>
        </p>
        <p className={styles.sub}>
          {passed} of 5 checks passed · 20 points each
        </p>
      </header>

      <ol className={styles.checks}>
        {data.checks.map((c) => (
          <li key={c.id} className={styles.check} data-pass={c.pass}>
            <div className={styles.checkHead}>
              <span className={styles.mark} aria-hidden="true">
                {c.pass ? "✓" : "✗"}
              </span>
              <span className={styles.checkLabel}>{c.label}</span>
              <span className={styles.verdict}>{c.pass ? "Pass" : "Fail"}</span>
            </div>
            {c.quote ? (
              <p className={styles.quote}>
                <span className={styles.tag}>You said{c.t !== null ? ` at ${formatTime(c.t)}` : ""}</span>“{c.quote}”
              </p>
            ) : (
              <p className={styles.quote}>
                <span className={styles.tag}>You said</span>nothing
              </p>
            )}
            <p className={styles.rewrite}>
              <span className={styles.tag}>Better</span>“{c.rewrite}”
            </p>
          </li>
        ))}
      </ol>

      <section className={styles.moment} data-kept={o.kept} aria-label="The moment that decided the call">
        {o.kept ? (
          <>
            <h2 className={styles.momentTitle}>YOU KEPT THEM</h2>
            <p className={styles.momentSub}>{p.name} agreed to a next step.</p>
            {o.quote && (
              <p className={styles.quote}>
                <span className={styles.tag}>The line that won it{o.t !== null ? ` (${formatTime(o.t)})` : ""}</span>“
                {o.quote}”
              </p>
            )}
            <p className={styles.rewrite}>
              <span className={styles.tag}>Even sharper</span>“{o.rewrite}”
            </p>
          </>
        ) : (
          <>
            <h2 className={styles.momentTitle}>
              YOU LOST THEM AT <span className={styles.time}>{formatTime(o.t)}</span>
            </h2>
            {o.quote && (
              <p className={styles.quote}>
                <span className={styles.tag}>You said</span>“{o.quote}”
              </p>
            )}
            {o.reaction && (
              <p className={styles.reaction}>
                <span className={styles.tag}>{p.name}</span>“{o.reaction}”
              </p>
            )}
            <p className={styles.rewrite}>
              <span className={styles.tag}>Say this instead</span>“{o.rewrite}”
            </p>
          </>
        )}
      </section>

      <dl className={styles.stats}>
        <div className={styles.stat}>
          <dt>Survival time</dt>
          <dd>
            {formatTime(data.survivalSeconds)}
            <span className={styles.statNote}>{ended}</span>
          </dd>
        </div>
        <div className={styles.stat}>
          <dt>Talk ratio</dt>
          <dd>
            You {data.talkRatio.caller}% · {p.name} {data.talkRatio.persona}%
            <span className={styles.ratioBar} aria-hidden="true">
              <span style={{ width: `${data.talkRatio.caller}%` }} />
            </span>
          </dd>
        </div>
      </dl>

      {data.coach && (
        <section className={styles.coach} aria-label="Coach">
          <h3 className={styles.coachTitle}>Coach</h3>
          {data.coach.shown === 0 ? (
            <p className={styles.coachNone}>No whispers needed. Coach stayed quiet.</p>
          ) : (
            <dl className={styles.coachGrid}>
              <div>
                <dt>Coach-follow rate</dt>
                <dd>
                  {data.coach.followRate === null ? "–" : <><CountUp value={data.coach.followRate} />%</>}
                  <span className={styles.statNote}>
                    {data.coach.followed} of {data.coach.shown} acted on
                  </span>
                </dd>
              </div>
              <div>
                <dt>Help needed</dt>
                <dd>
                  {data.coach.helpNeeded}
                  <span className={styles.statNote}>whisper{data.coach.helpNeeded === 1 ? "" : "s"} (lower is better)</span>
                </dd>
              </div>
              <div>
                <dt>Recovery time</dt>
                <dd>
                  {data.coach.recoverySeconds === null ? "–" : `${data.coach.recoverySeconds} s`}
                  <span className={styles.statNote}>
                    {data.coach.recoverySeconds === null ? "nothing to time" : "avg, whisper to action"}
                  </span>
                </dd>
              </div>
            </dl>
          )}
        </section>
      )}

      {actions ?? (
      <div className={styles.buttons}>
        <button type="button" className={styles.primary} onClick={onCallAgain}>
          Call again
        </button>
        <button type="button" className={styles.secondary} onClick={onHarder}>
          Try a harder caller
        </button>
        <button type="button" className={styles.secondary} onClick={onCopyLink}>
          Copy share link
        </button>
      </div>
      )}

      <footer className={styles.footer}>You spoke to an AI. This is practice.</footer>
    </article>
  );
}
