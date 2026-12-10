import Link from "next/link";
import { PERSONAS, type PersonaDisplay } from "@/lib/personas";
import { readDeployLog } from "./log/entries";
import styles from "./home.module.css";

// Calls are not public yet: F4b adds rate limits first, to protect the ElevenLabs minutes.
// While false, nothing on this page links to /call/*. F4b flips it.
const CALLS_OPEN = false;

const IDENTITY =
  "A website where you cold-call an AI small-business owner, it pushes back like a real one, and you get a brutally specific scorecard.";

// Only Dave is on the real voice wire. Priya and Margaret stay "coming soon" until F11 wires them.
const READY: Record<PersonaDisplay["id"], boolean> = { priya: false, dave: true, margaret: false };

const ORDER = [PERSONAS.priya, PERSONAS.dave, PERSONAS.margaret];

const STEPS = [
  { title: "Pick who you call", text: "Priya is easy, Dave is grumpy, Margaret has heard every pitch going." },
  {
    title: "Answer and pitch",
    text: "Talk through your microphone. A coach whispers when you ramble or go quiet. Five minutes, max.",
  },
  {
    title: "Get the scorecard",
    text: "A score out of 100, the second you lost them, your exact words and the line you should have said.",
  },
];

export default function Home() {
  const updates = readDeployLog().length;
  return (
    <main className={styles.page}>
      <nav className={styles.nav}>
        <span className={styles.mark}>Cold-Call Sparring Partner</span>
        <Link href="/log" className={styles.navLink}>
          Build log
        </Link>
      </nav>

      <div className={styles.top}>
        <section className={styles.hero} aria-labelledby="headline">
          <h1 id="headline" className={styles.headline}>
            <span>Cold-call an AI.</span> <span className={styles.hot}>Get roasted.</span> <span>Get better.</span>
          </h1>
          <p className={styles.identity}>{IDENTITY}</p>

          <CallDave />

          <div className={styles.notices}>
            <p>You are talking to an AI. This is practice.</p>
            <p>Don&apos;t say your real name or company details. Scorecards can be shared by link.</p>
          </div>
        </section>

        <section className={styles.callers} aria-labelledby="callers">
          <h2 id="callers" className={styles.callersTitle}>
            Who you can call
          </h2>
          <ul className={styles.list}>
            {ORDER.map((p) => (
              <PersonaRow key={p.id} persona={p} />
            ))}
          </ul>
          <p className={styles.forWho}>
            For students, young founders doing outreach and junior salespeople who can&apos;t pay for sales coaching.
          </p>
        </section>
      </div>

      <section className={styles.how} aria-labelledby="how">
        <h2 id="how" className={styles.sectionTitle}>
          How it works
        </h2>
        <ol className={styles.steps}>
          {STEPS.map((s) => (
            <li key={s.title} className={styles.step}>
              <h3 className={styles.stepTitle}>{s.title}</h3>
              <p>{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className={styles.public} aria-labelledby="public">
        <div>
          <h2 id="public" className={styles.sectionTitle}>
            Built in public
          </h2>
          <p className={styles.publicText}>
            {updates} updates shipped to this site so far, every one logged.{" "}
            <Link href="/log">Read the build log</Link>
          </p>
        </div>
        <p className={styles.roadmap} aria-label="Roadmap">
          <span className={styles.now}>Practice now</span>
          <span aria-hidden="true">→</span>
          <span>live assist on real calls</span>
          <span aria-hidden="true">→</span>
          <span>team analytics</span>
        </p>
      </section>
    </main>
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
    </div>
  );
}

function PersonaRow({ persona: p }: { persona: PersonaDisplay }) {
  const open = CALLS_OPEN && READY[p.id];
  const body = (
    <>
      <span className={styles.avatar} data-level={p.difficulty} aria-hidden="true">
        {p.name[0]}
      </span>
      <span className={styles.who}>
        <span className={styles.nameLine}>
          <span className={styles.name}>{p.name}</span>
          <span className={styles.level} data-level={p.difficulty}>
            {p.difficulty}
          </span>
        </span>
        <span className={styles.business}>{p.business}</span>
        <span className={styles.desc}>{p.description}</span>
      </span>
      <span className={styles.state}>{open ? "Call" : READY[p.id] ? "Opening soon" : "Coming soon"}</span>
    </>
  );
  return (
    <li>
      {open ? (
        <Link href={`/call/${p.id}`} className={styles.row} data-open="true">
          {body}
        </Link>
      ) : (
        <div className={styles.row} aria-disabled="true">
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
