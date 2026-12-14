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
  "A website where you cold-call an AI small-business owner, it pushes back like a real one, and you get a brutally specific scorecard.";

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
        <Link href="/log" className={styles.navLink}>
          Build log
        </Link>
      }
    >
      <main className={styles.page}>
        <section className={styles.hero} aria-labelledby="headline">
          <div className={styles.heroText}>
            <p className={styles.kicker}>01 / 04 · Cold-call practice</p>
            <RevealHeadline />
            <p className={styles.identity}>{IDENTITY}</p>

            <div className={styles.testerWarning}>
              <span className={styles.testerLabel}>Mic access</span>
              <p>
                Testing through Merry Shipmas? Its embedded window blocks the microphone.{" "}
                <a href="/" target="_blank" rel="noopener noreferrer">
                  Open this site in a new tab first&nbsp;→
                </a>
              </p>
            </div>

            <CallDave />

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
              <p className={styles.kicker}>02 / 04 · Choose your pressure</p>
              <h2 id="callers" className={styles.sectionTitle}>
                Pick up. They are waiting.
              </h2>
            </div>
            <p className={styles.sectionLead}>Three owners. Three levels of resistance. No safe script.</p>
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
          <p className={styles.kicker}>03 / 05 · Inside the call</p>
          <h2 id="how" className={styles.sectionTitle}>
            From first word to better line.
          </h2>
          <ScrollStory />
        </section>

        <section className={`${styles.section} ${styles.founders}`} aria-labelledby="founders">
          <p className={styles.kicker}>04 / 05 · The builders</p>
          <div className={styles.founderGrid}>
            <h2 id="founders" className={styles.founderTitle}>Built by freddie + xavi.</h2>
            <div className={styles.founderCopy}>
              <p>Two student founders learning by building in public.</p>
              <p>We made this because practice should feel real before the stakes are real.</p>
              <Link href="/log">Follow every change</Link>
            </div>
          </div>
        </section>

        <section className={styles.section} aria-labelledby="public">
          <p className={styles.kicker}>05 / 05 · What comes next</p>
          <h2 id="public" className={styles.sectionTitle}>
            This is only the first call.
          </h2>
          <p className={styles.publicText}>
            Version one is live. We are testing what deserves a place in the next one. {updates} changes are already logged.{" "}
            <Link href="/log">Read the build log</Link>
          </p>
          <div className={styles.futureGrid} aria-label="Ideas being explored">
            <FutureIdea label="More callers" text="New industries, roles and levels of resistance." />
            <FutureIdea label="Scenario packs" text="Practise one objection until your response holds up." />
            <FutureIdea label="Team practice" text="Compare patterns without turning coaching into surveillance." />
          </div>
          <p className={styles.exploring}>In exploration. We will only add what makes practice better.</p>
        </section>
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

function CallDave() {
  if (CALLS_OPEN) {
    return (
      <div className={styles.cta}>
        <Link href="/call/dave" className={styles.callButton}>
          <PhoneIcon />
          Call Dave
        </Link>
        <p className={styles.ctaNote}>Free public beta: 3 practice calls a day each.</p>
        <SampleLink />
      </div>
    );
  }
  return (
    <div className={styles.cta}>
      <span className={styles.callButton} aria-disabled="true" data-closed="true">
        <PhoneIcon />
        Call Dave
        <span className={styles.soon}>Opening soon</span>
      </span>
      <p className={styles.ctaNote}>Calls open once our fair-use limits are in, so everyone gets a turn.</p>
      <SampleLink />
    </div>
  );
}

/** F20: for visitors with no working mic, a real scored call to look at. */
function SampleLink() {
  return (
    <p className={styles.ctaNote}>
      <Link href="/s/demo-discount-cave">No mic? See a real scored call</Link>
    </p>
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
        <Link href={`/call/${p.id}`} className={styles.card} data-open="true" data-persona={p.id}>
          {body}
        </Link>
      ) : (
        <div className={styles.card} aria-disabled="true">
          {body}
        </div>
      )}
    </li>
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
