import MissionPicker, { CallerLink } from "@/components/landing/MissionPicker";
import { missions } from "@/components/landing/missions";
import Link from "next/link";
import { PERSONAS, type PersonaDisplay } from "@/lib/personas";
import { readDeployLog } from "./log/entries";
import Frame from "@/components/phone/Frame";
import ScrollStory from "@/components/landing/ScrollStory";
import { InteractiveHeroOrb, RevealHeadline } from "@/components/landing/HeroEffects";
import styles from "./home.module.css";

// F4b: calls are public. The session route enforces 3 calls per visitor and a site-wide daily
// budget (lib/limits.ts). Set back to false to hide every call link if the budget needs a pause.
const CALLS_OPEN = true;

const IDENTITY =
  "Pitch an AI business owner. Handle their objections. Get a score out of 100 and better lines to try.";

// All three are on the real voice wire (F11).
const READY: Record<PersonaDisplay["id"], boolean> = { priya: true, dave: true, margaret: true };

const ORDER = [PERSONAS.priya, PERSONAS.dave, PERSONAS.margaret];

const PERSONA_PREVIEWS: Record<PersonaDisplay["id"], string> = {
  priya: "You have thirty seconds. What is this about?",
  dave: "I am busy. Give me one reason not to hang up.",
  margaret: "We already have a supplier. What makes you different?",
};

export default function Home() {
  const updates = readDeployLog().length;
  return (
    <Frame
      index="Cold-call practice"
      right={
        <Link href="#callers" className={styles.navLink}>
          Meet the callers ↓
        </Link>
      }
    >
      <main className={styles.page}>
        <section className={styles.hero} aria-labelledby="headline">
          <div className={styles.heroText}>
            <p className={styles.kicker}>01 / 03 · Cold-call practice</p>
            <RevealHeadline />
            <p className={styles.identity}>{IDENTITY}</p>

            <MissionPicker open={CALLS_OPEN} />

            <div className={styles.notices}>
              <p>You are talking to an AI. This is practice.</p>
              <p>Don&apos;t say your real name or company details. Scorecards can be shared by link.</p>
            </div>
          </div>
          <div className={styles.heroArt}>
            <InteractiveHeroOrb />
          </div>
        </section>

        <section className={`${styles.section} ${styles.callersSection}`} aria-labelledby="callers">
          <div className={styles.sectionHeading}>
            <div>
              <p className={styles.kicker}>02 / 03 · Choose your pressure</p>
              <h2 id="callers" className={styles.sectionTitle}>
                Who will you call?
              </h2>
            </div>
            <p className={styles.sectionLead}>Choose how much pushback you want.</p>
          </div>
          <ul className={styles.grid}>
            {ORDER.map((p, i) => (
              <PersonaCard key={p.id} persona={p} n={i + 1} />
            ))}
          </ul>
          <p className={styles.forWho}>
            For students, young founders doing outreach and junior salespeople who can&apos;t pay for sales coaching.
          </p>
        </section>

        <section className={`${styles.section} ${styles.storySection}`} aria-labelledby="how">
          <p className={styles.kicker}>03 / 03 · Inside the call</p>
          <h2 id="how" className={styles.sectionTitle}>
            From first word to better line.
          </h2>
          <ScrollStory />
        </section>

        <footer className={styles.more}>
          <Link href="/log">Build log · {updates} updates ↗</Link>
          <details>
            <summary>Meet the builders &amp; see the roadmap</summary>
            <section className={`${styles.section} ${styles.founders}`} aria-labelledby="founders">
              <p className={styles.kicker}>The builders</p>
              <div className={styles.founderGrid}>
                <h2 id="founders" className={styles.founderTitle}>Built by freddie + xavi.</h2>
                <div className={styles.founderCopy}>
                  <p>Two student founders learning by building in public.</p>
                  <p>We made this because practice should feel real before the stakes are real.</p>
                </div>
              </div>
            </section>

            <section className={styles.section} aria-labelledby="public">
              <p className={styles.kicker}>What comes next</p>
              <h2 id="public" className={styles.sectionTitle}>
                This is only the first call.
              </h2>
              <p className={styles.publicText}>
                Here’s what we’re considering for future calls.
              </p>
              <div className={styles.futureGrid} aria-label="Ideas being explored">
                <FutureIdea label="More callers" text="New industries, roles and levels of resistance." />
                <FutureIdea label="Scenario packs" text="Practise one objection until your response holds up." />
                <FutureIdea label="Team practice" text="Compare patterns without turning coaching into surveillance." />
              </div>
              <p className={styles.exploring}>In exploration. We will only add what makes practice better.</p>
            </section>
          </details>
        </footer>
      </main>
    </Frame>
  );
}

function FutureIdea({ label, text }: { label: string; text: string }) {
  return (
    <article className={styles.futureCard}>
      <span>Exploring</span>
      <h3>{label}</h3>
      <p>{text}</p>
    </article>
  );
}

function PersonaCard({ persona: p, n }: { persona: PersonaDisplay; n: number }) {
  const open = CALLS_OPEN && READY[p.id];
  const body = (
    <>
      <span className={styles.cardTop}>
        <span className={styles.cellIndex}>{String(n).padStart(2, "0")}</span>
        <span className={styles.level} data-level={p.difficulty}>
          {p.difficulty}
        </span>
      </span>
      <span className={styles.name}>{p.name}</span>
      <span className={styles.business}>{p.business}</span>
      <span className={styles.desc}>{p.description}</span>
      <span className={styles.goal}>{missions[p.id].goal}</span>
      <span className={styles.preview}>
        <span className={styles.waveform} aria-hidden="true">
          {[0, 1, 2, 3, 4, 5, 6].map((bar) => (
            <span key={bar} style={{ "--bar": bar } as React.CSSProperties} />
          ))}
        </span>
        <span>“{PERSONA_PREVIEWS[p.id]}”</span>
      </span>
      <span className={styles.state}>
        <span className={styles.liveDot} aria-hidden="true" />
        {open ? "Ready to answer" : READY[p.id] ? "Opening soon" : "Coming soon"}
        <span className={styles.callAction}>{open ? "Start call" : ""}</span>
      </span>
    </>
  );
  return (
    <li className={styles.cellWrap}>
      {open ? (
        <CallerLink id={p.id}>
          {body}
        </CallerLink>
      ) : (
        <div className={styles.card} aria-disabled="true">
          {body}
        </div>
      )}
    </li>
  );
}
