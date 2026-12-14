// F7: the scorecard (brief 4.2, exact order). Mobile first (375px).
// Renders what /api/score returns. The 3 buttons are inert until F10 wires them.
import { PERSONAS } from "@/lib/personas";
import {
  bestMoment,
  checkLevel,
  formatTime,
  groupLines,
  LEVEL_WORDS,
  scoreBand,
  scorecardLines,
  scoreSplit,
  type Scorecard as ScorecardData,
} from "@/app/api/score/scoring";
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

const ENDED = { persona: "hung up", caller: "You hung up", timeout: "3:00 limit" } as const;

export function Scorecard({ data, onCallAgain, onHarder, onCopyLink, actions }: Props) {
  const p = PERSONAS[data.persona];
  const o = data.outcome;
  // F21: a band word and the skills/call split. Cards saved before F21 keep their stored score and show no split.
  const split = scoreSplit(data);
  const best = bestMoment(data);
  const ended = data.endedBy === "persona" ? `${p.name} ${ENDED.persona}` : ENDED[data.endedBy];
  // F19: scorecards saved before F19 have no lines; hide the section then.
  const lineGroups = groupLines(scorecardLines(data));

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
        <p className={styles.band}>{scoreBand(data.score)}</p>
        {split && (
          <p className={styles.sub}>
            Skills {split.skills}/80 · Call {split.progress}/20
          </p>
        )}
      </header>

      {best && (
        <section className={styles.best} aria-label="Your best moment">
          <span className={styles.tag}>Best moment · {formatTime(best.t)}</span>
          <p className={styles.bestQuote}>“{best.quote}”</p>
          <p className={styles.why}>
            <span className={styles.tag}>Why it worked</span>
            {best.why}
          </p>
        </section>
      )}

      <ol className={styles.checks}>
        {data.checks.map((c) => {
          const level = checkLevel(c);
          return (
          <li key={c.id} className={styles.check}>
            <div className={styles.checkHead}>
              <p className={styles.checkLabel}>{c.label}</p>
              <span className={styles.chip} data-level={level} aria-label={`${LEVEL_WORDS[level]}, ${level} of 4`}>
                <span className={styles.meter} aria-hidden="true">
                  {[1, 2, 3, 4].map((n) => (
                    <span key={n} data-on={n <= level} />
                  ))}
                </span>
                {LEVEL_WORDS[level]}
              </span>
            </div>
            <p className={styles.quote}>
              <span className={styles.tag}>You said{c.quote && c.t !== null ? ` · ${formatTime(c.t)}` : ""}</span>
              {c.quote ? `“${c.quote}”` : "Nothing for this one."}
            </p>
            {c.rewrite && (
              <p className={styles.rewrite}>
                <span className={styles.tag}>Try</span>“{c.rewrite}”
              </p>
            )}
          </li>
          );
        })}
      </ol>

      <section className={styles.moment} aria-label="The moment that decided the call">
        <div className={styles.momentHead}>
          <span className={styles.tag}>Turning point</span>
          <span className={styles.chip} data-pass={o.kept}>
            {o.kept ? "Kept" : "Lost"}
          </span>
        </div>
        {o.kept ? (
          <>
            <h2 className={styles.momentTitle}>You kept them</h2>
            <p className={styles.momentSub}>{p.name} agreed to a next step.</p>
            {o.quote && (
              <p className={styles.quote}>
                <span className={styles.tag}>The line that won it{o.t !== null ? ` · ${formatTime(o.t)}` : ""}</span>“
                {o.quote}”
              </p>
            )}
            {o.rewrite && (
              <p className={styles.rewrite}>
                <span className={styles.tag}>Even sharper</span>“{o.rewrite}”
              </p>
            )}
          </>
        ) : (
          <>
            <h2 className={styles.momentTitle}>
              You lost them at <span className={styles.time}>{formatTime(o.t)}</span>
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
            {o.rewrite && (
              <p className={styles.rewrite}>
                <span className={styles.tag}>Try</span>“{o.rewrite}”
              </p>
            )}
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

      {lineGroups.length > 0 && (
        <section className={styles.lineByLine} aria-labelledby="line-by-line">
          <h3 id="line-by-line" className={styles.coachTitle}>
            Line by line
          </h3>
          <ol className={styles.checks}>
            {lineGroups.map((g) => {
              const reply = g.reply && (
                <p className={styles.reaction}>
                  <span className={styles.tag}>{p.name} said</span>“{g.reply}”
                </p>
              );
              // One row: You said, Dave said, Why, Try. Several rows from one caller line: the time once
              // at the top, each row's You said / Why / Try, then Dave's reply once at the end.
              const single = g.rows.length === 1;
              return (
                <li key={g.t} className={styles.check}>
                  {g.rows.map((l, i) => (
                    <div key={l.quote} className={i > 0 ? styles.lineRow : undefined}>
                      <p className={styles.quote}>
                        <span className={styles.tag}>{i === 0 ? `${formatTime(g.t)} · You said` : "You said"}</span>“
                        {l.quote}”
                      </p>
                      {single && reply}
                      <p className={styles.why}>
                        <span className={styles.tag}>Why</span>
                        {l.why}
                      </p>
                      <p className={styles.rewrite}>
                        <span className={styles.tag}>Try</span>“{l.rewrite}”
                      </p>
                    </div>
                  ))}
                  {!single && reply}
                </li>
              );
            })}
          </ol>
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
