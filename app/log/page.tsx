import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { readDeployLog } from "./entries";
import Frame from "@/components/phone/Frame";
import styles from "./log.module.css";

export const metadata: Metadata = {
  title: "Build log | Cold-Call Sparring Partner",
  description: "Every update to Cold-Call Sparring Partner, newest first.",
};

/** Renders `code` and **bold** from the PROGRESS.md bullets; everything else stays plain text. */
function inline(text: string): ReactNode[] {
  return text.split(/(`[^`]+`|\*\*[^*]+\*\*)/g).map((part, i) => {
    if (part.startsWith("`") && part.endsWith("`"))
      return <code key={i}>{part.slice(1, -1)}</code>;
    if (part.startsWith("**") && part.endsWith("**"))
      return <strong key={i}>{part.slice(2, -2)}</strong>;
    return part;
  });
}

export default function LogPage() {
  const entries = readDeployLog();
  return (
    <Frame
      index={`Build log · ${entries.length} updates`}
      right={<span>Build log</span>}
    >
      <main className={styles.page}>
        <header className={styles.head}>
          <p className={styles.kicker}>
            {String(entries.length).padStart(2, "0")} updates · newest first
          </p>
          <h1 className={styles.title}>Build log</h1>
          <p className={styles.lead}>
            Every update we have shipped to this site, newest first.{" "}
            {entries.length} so far, each one live on this site.
          </p>
        </header>
        <ol className={styles.list}>
          {entries.map((e) => (
            <li key={e.version} className={styles.entry}>
              <div className={styles.meta}>
                <span className={styles.version}>{e.version}</span>
                <span className={styles.date}>{e.date}</span>
                <span className={styles.by}>shipped by {e.shippedBy}</span>
              </div>
              <ul className={styles.changes}>
                {e.changes.map((c, i) => (
                  <li key={i}>{inline(c)}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
        <footer className={styles.foot}>
          <Link href="/" className={styles.back}>
            Back to the calls
          </Link>
        </footer>
      </main>
    </Frame>
  );
}
