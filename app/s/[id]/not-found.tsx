// F10: unknown or expired share link. Never a crash or a blank page.
import Link from "next/link";
import Frame from "@/components/phone/Frame";
import styles from "@/components/scorecard/scorecard.module.css";

export default function ScorecardNotFound() {
  return (
    <Frame>
      <main className={styles.gone}>
        <h1 className={styles.goneTitle}>This scorecard has expired or doesn&apos;t exist</h1>
        <p className={styles.goneBody}>Shared scorecards last 30 days. Check the link, or make your own.</p>
        <div className={styles.buttons}>
          <Link href="/" className={styles.primary}>
            Try a call
          </Link>
        </div>
      </main>
    </Frame>
  );
}
