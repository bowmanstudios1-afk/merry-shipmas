// F7 dev-only preview: the scorecard on a fixture. 404 in production.
// /api/score/preview?f=good|bad-opener|discount-cave  (hand-written judgement, no model call)
// add &live=1 to run the real model through the AI Gateway (needs VERCEL_OIDC_TOKEN locally).
import { notFound } from "next/navigation";
import { Scorecard } from "@/components/scorecard/Scorecard";
import { FIXTURES, getFixture } from "@/components/scorecard/fixtures";
import { judgeCall } from "../judge";
import { runScoring } from "../scoring";

// Dev tool: blocking render is fine (it reads searchParams up front).
export const instant = false;

type Search = Promise<{ f?: string; live?: string }>;

export default async function ScorePreview({ searchParams }: { searchParams: Search }) {
  if (process.env.NODE_ENV === "production") notFound();
  const { f = "bad-opener", live } = await searchParams;
  const fx = getFixture(f);
  if (!fx) notFound();
  const stub = async () => ({ judgement: fx.sample, meta: null });
  const run = live === "1" ? await runScoring(fx.body, judgeCall) : await runScoring(fx.body, stub);
  return (
    <main>
      <nav style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", padding: "0.75rem 1rem", fontSize: "0.8rem", opacity: 0.7 }}>
        <span>DEV PREVIEW{live === "1" ? " (live model)" : " (stub)"}:</span>
        {FIXTURES.map((x) => (
          <a key={x.id} href={`?f=${x.id}${live === "1" ? "&live=1" : ""}`} style={{ color: "inherit" }}>
            {x.id}
          </a>
        ))}
      </nav>
      <Scorecard data={run.scorecard} />
    </main>
  );
}
