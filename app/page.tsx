import Link from "next/link";
import Frame from "@/components/phone/Frame";
import MissionPicker from "@/components/landing/MissionPicker";
import ScrollStory from "@/components/landing/ScrollStory";
import { InteractiveHeroOrb, RevealHeadline } from "@/components/landing/HeroEffects";
import styles from "./home.module.css";

// The session route enforces visitor and site limits.
const CALLS_OPEN = true;

export default function Home() {
  return (
    <Frame
      index="Cold-call practice"
      right={<a href="#how" className={styles.navLink}>How it works ↓</a>}
    >
      <main id="top" className={styles.page}>
        <section className={styles.hero} aria-labelledby="headline">
          <div className={styles.heroText}>
            <p className={styles.kicker}>01 / Cold-call practice</p>
            <RevealHeadline />
            <p className={styles.identity}>
              Pitch an AI business owner. Get a score out of 100 and a better line to try next time.
            </p>
            <MissionPicker open={CALLS_OPEN} />
            <p className={styles.notices}>
              This is AI practice. Use a made-up name and company. Anyone with your scorecard link can read it.
            </p>
          </div>
          <div className={styles.heroArt}>
            <InteractiveHeroOrb />
          </div>
        </section>

        <section id="how" className={styles.section} aria-labelledby="story">
          <p className={styles.kicker}>02 / How it works</p>
          <h2 id="story">Inside the call.</h2>
          <ScrollStory />
        </section>

        <footer className={styles.more}>
          <p className={styles.kicker}>03 / Contact</p>
          <h2>Built by Freddie + Xavi.</h2>
          <div className={styles.contacts}>
            <a href="https://bowman-studios.vercel.app/#contact" target="_blank" rel="noopener noreferrer">
              Freddie <span>Bowman Studios ↗</span>
            </a>
            <a href="https://uk.linkedin.com/in/xavier-kicks-14a4643b7" target="_blank" rel="noopener noreferrer">
              Xavi <span>LinkedIn ↗</span>
            </a>
          </div>
          <div className={styles.links}>
            <Link href="/log">Build log ↗</Link>
            <details>
              <summary>Roadmap</summary>
              <p>We’re exploring more industries, objection drills and team practice.</p>
            </details>
            <a href="#top">Back to top ↑</a>
          </div>
        </footer>
      </main>
    </Frame>
  );
}
