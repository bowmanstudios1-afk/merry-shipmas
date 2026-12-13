// F10: the shareable scorecard for one saved call. Anyone with the link can open it, no login.
// Data comes only from loadCall (demo calls, plus real calls saved by Xavi's X5 storage).
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Frame from "@/components/phone/Frame";
import { Scorecard } from "@/components/scorecard/Scorecard";
import CopyLink from "@/components/scorecard/CopyLink";
import NextCall from "@/components/phone/NextCall";
import { loadCall } from "@/components/scorecard/loadCall";
import { formatTime } from "@/app/api/score/scoring";
import { PERSONAS } from "@/lib/personas";
import styles from "@/components/scorecard/scorecard.module.css";

// Opened from a shared link, not navigated to in-app: a blocking render keeps the 404 and the
// link-preview tags correct.
export const instant = false;

export async function generateMetadata({ params }: PageProps<"/s/[id]">): Promise<Metadata> {
  const call = await loadCall((await params).id);
  if (!call) return { title: "Scorecard not found | Cold-Call Sparring Partner", robots: { index: false } };
  const name = PERSONAS[call.persona].name;
  const o = call.scorecard.outcome;
  const title = `${call.scorecard.score}/100 cold-calling ${name} | Cold-Call Sparring Partner`;
  const description = o.kept
    ? `Kept ${name} on the line and got a next step. See the line that won it, and try the call yourself.`
    : `Lost ${name} at ${formatTime(o.t)}. See exactly where it went wrong, and try the call yourself.`;
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, type: "article", siteName: "Cold-Call Sparring Partner" },
    twitter: { card: "summary", title, description },
  };
}

export default async function SharedScorecard({ params }: PageProps<"/s/[id]">) {
  const call = await loadCall((await params).id);
  if (!call) notFound();
  return (
    <Frame right={<Link href="/">Try a call</Link>}>
      <main>
        <Scorecard
          data={call.scorecard}
          actions={
            <div className={styles.buttons}>
              <NextCall
                persona={PERSONAS[call.persona]}
                primary={styles.primary}
                secondary={styles.secondary}
                note={styles.callsLeft}
              />
              <CopyLink />
              <p className={styles.sharedNote}>Shared scorecard · links expire after 30 days</p>
            </div>
          }
        />
      </main>
    </Frame>
  );
}
