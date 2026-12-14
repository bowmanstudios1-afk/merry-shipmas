// F7 scoring tests with the model stubbed (no Gateway call, no cost).
// Run: node --test app/api/score/scoring.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { CHECK_IDS, LIMITS, MAX_LINES, buildLines, groupLines, scorecardLines, judgeWhisper, runScoring, validateInput, coachSummary, computeScore, checkLevel, scoreBand, scoreSplit, bestMoment, isJudgement, toLevel } from "./scoring.ts";
import { FIXTURES } from "../../../components/scorecard/fixtures.ts";

const fx = (id) => FIXTURES.find((f) => f.id === id);
const stubOf = (judgement) => {
  let calls = 0;
  const fn = async () => {
    calls++;
    return { judgement, meta: { calls } };
  };
  fn.calls = () => calls;
  return fn;
};

function assertAllFields(card) {
  assert.equal(typeof card.score, "number");
  assert.equal(card.checks.length, 5);
  for (const c of card.checks) {
    assert.ok(CHECK_IDS.includes(c.id));
    assert.equal(typeof c.pass, "boolean");
    assert.ok(c.quote.length > 0, `${c.id} has a quote`);
    assert.ok(c.rewrite.length > 0, `${c.id} has a rewrite`);
  }
  assert.equal(typeof card.outcome.kept, "boolean");
  assert.ok(card.outcome.rewrite.length > 0);
  assert.equal(typeof card.survivalSeconds, "number");
  assert.equal(card.talkRatio.caller + card.talkRatio.persona, 100);
}

test("1. good call: every 4.2 field, KEPT THEM, score 100, coach lines present", async () => {
  const f = fx("good");
  const run = await runScoring(f.body, stubOf(f.sample));
  assertAllFields(run.scorecard);
  assert.equal(run.scorecard.outcome.kept, true);
  assert.equal(run.scorecard.score, 100);
  assert.equal(run.scorecard.survivalSeconds, 89);
  assert.equal(run.scorecard.talkRatio.caller, 55);
  assert.ok(run.scorecard.coach);
  assert.equal(run.scorecard.coach.followRate, 100); // price whisper, no discount after it
  assert.equal(run.attempts, 1);
});

test("2. bad opener: LOST THEM AT 0:06 with a real quote and Dave's reaction", async () => {
  const f = fx("bad-opener");
  const run = await runScoring(f.body, stubOf(f.sample));
  assertAllFields(run.scorecard);
  const o = run.scorecard.outcome;
  assert.equal(o.kept, false);
  assert.equal(o.t, 6.3);
  assert.equal(o.quote, "Hi Dave, how are you today?");
  assert.equal(o.reaction, "Busy. What do you want?");
  // F21: levels 1,1,1,1,0 = 16 skills + round(14 x 31/120) = 4 progress.
  assert.equal(run.scorecard.score, 20);
  assert.deepEqual(run.quoteFallbacks, []);
});

test("discount cave: price whisper NOT acted on (discount inside 30 s)", async () => {
  const f = fx("discount-cave");
  const run = await runScoring(f.body, stubOf(f.sample));
  assert.equal(run.scorecard.outcome.t, 41.6);
  assert.equal(run.scorecard.coach.followRate, 0);
  assert.equal(run.scorecard.coach.whispers[0].actedOn, false);
});

test("3. 'ask a question' followed by a question within 10 s counts as acted on", () => {
  const lines = [
    { who: "persona", t: 10, text: "Yeah, go on then." },
    { who: "caller", t: 22, text: "Sorry. Who answers your phone when you're on a job" },
  ];
  const r = judgeWhisper({ type: "silence", t: 16 }, lines);
  assert.equal(r.actedOn, true);
  assert.equal(r.followed, true);
  assert.equal(r.recoverySeconds, 6);
  // Not a question: not acted on.
  const r2 = judgeWhisper({ type: "silence", t: 16 }, [{ who: "caller", t: 20, text: "We do booking software." }]);
  assert.equal(r2.actedOn, false);
  // A question, but 14 s later: acted on, not counted as followed within 10 s.
  const r3 = judgeWhisper({ type: "silence", t: 16 }, [{ who: "caller", t: 30, text: "What do you use now?" }]);
  assert.equal(r3.actedOn, true);
  assert.equal(r3.followed, false);
  // Stop: caller's line lands within 5 s.
  assert.equal(judgeWhisper({ type: "monologue", t: 20 }, [{ who: "caller", t: 23, text: "long pitch" }]).actedOn, true);
  assert.equal(judgeWhisper({ type: "monologue", t: 20 }, [{ who: "caller", t: 31, text: "long pitch" }]).actedOn, false);
  const s = coachSummary([{ type: "silence", t: 16 }], lines);
  assert.deepEqual([s.shown, s.followed, s.followRate, s.helpNeeded, s.recoverySeconds], [1, 1, 100, 1, 6]);
});

test("4. empty or oversized input is rejected before any model call", () => {
  assert.equal(validateInput(undefined).ok, false);
  assert.equal(validateInput({}).ok, false);
  const base = structuredClone(fx("good").body);
  assert.equal(validateInput({ ...base, transcript: [] }).ok, false);
  const huge = Array.from({ length: LIMITS.maxLines + 1 }, (_, i) => ({ who: "caller", t: i % 300, text: "hi" }));
  assert.equal(validateInput({ ...base, transcript: huge }).ok, false);
  const longLine = [{ who: "caller", t: 1, text: "x".repeat(LIMITS.maxLineChars + 1) }];
  assert.equal(validateInput({ ...base, transcript: longLine }).ok, false);
  assert.equal(validateInput({ ...base, persona: "bob" }).ok, false);
  assert.equal(validateInput({ ...base, coachOn: "yes" }).ok, false);
  assert.equal(validateInput(base).ok, true);
});

test("invented quote: retried once, then falls back to the nearest real caller line", async () => {
  const f = fx("bad-opener");
  const fake = structuredClone(f.sample);
  fake.checks.hook.quote = "Hello sir, how is your day going today?";
  fake.outcome.quote = "I never said this";
  const stub = stubOf(fake);
  const run = await runScoring(f.body, stub);
  assert.equal(stub.calls(), 2);
  assert.equal(run.attempts, 2);
  assert.deepEqual(run.quoteFallbacks.sort(), ["hook", "outcome"]);
  assert.equal(run.scorecard.checks[0].quote, "Hi Dave, how are you today?");
  const callerTexts = f.body.transcript.filter((l) => l.who === "caller").map((l) => l.text);
  assert.ok(callerTexts.includes(run.scorecard.outcome.quote));
});

test("caller said nothing: zero score, no model call", async () => {
  const stub = stubOf(fx("good").sample);
  const body = { ...fx("good").body, transcript: [{ who: "persona", t: 1, text: "Hello? Hello?" }] };
  const run = await runScoring(body, stub);
  assert.equal(stub.calls(), 0);
  assert.equal(run.scorecard.score, 0);
  assert.equal(run.scorecard.outcome.kept, false);
});

// ---------- F19: line by line ----------

const L = (quote, why = "It hurt.", rewrite = "Say this instead.") => ({ quote, why, rewrite });

test("F19: lines show time, real quote and the owner's next line (taken by code)", async () => {
  const f = fx("discount-cave");
  const run = await runScoring(f.body, stubOf(f.sample));
  const lines = run.scorecard.lines;
  assert.equal(lines.length, 3);
  assert.deepEqual(lines.map((l) => l.t), [10.5, 27.9, 41.6]);
  assert.equal(lines[0].reply, "Not really. Go on.");
  assert.equal(lines[2].reply, "If you're halving it already, it's not worth forty. Send me an email.");
  for (const l of lines) assert.ok(l.why && l.rewrite);
});

test("F19: an invented quote is dropped, not snapped (and does not trigger a retry)", async () => {
  const f = fx("good");
  const j = structuredClone(f.sample);
  j.lines = [L("I never said this at all, Dave"), ...j.lines];
  const stub = stubOf(j);
  const run = await runScoring(f.body, stub);
  assert.equal(stub.calls(), 1);
  assert.equal(run.scorecard.lines.length, 3);
  assert.ok(!run.scorecard.lines.some((l) => l.quote.includes("never said")));
});

test("F19: a quote equal to a check or turning-point quote is dropped, and duplicates too", async () => {
  const f = fx("bad-opener");
  const j = structuredClone(f.sample);
  j.lines = [
    L("Hi Dave, how are you today?"), // = hook, question and outcome quote
    L("helping small and medium businesses across the UK unlock their growth potential"), // = relevance quote
    L("we're a full-service digital agency"),
    L("WE'RE a full-service digital agency."), // same words
    L("a full-service digital agency"), // inside an earlier line
    L("we've got a really exciting offer at the moment"), // = ask check quote
  ];
  const run = await runScoring(f.body, stubOf(j));
  assert.deepEqual(
    run.scorecard.lines.map((l) => l.quote),
    ["we're a full-service digital agency"], // the "exciting offer" line = the ask check quote
  );
});

test("F19: capped at 4, sorted by call time", () => {
  const f = fx("good");
  const callers = f.body.transcript.filter((l) => l.who === "caller").reverse();
  const out = buildLines(callers.map((l) => L(l.text)), f.body.transcript);
  assert.equal(out.length, MAX_LINES);
  const ts = out.map((l) => l.t);
  assert.deepEqual(ts, [...ts].sort((a, b) => a - b));
  // Junk from the model never crashes.
  assert.deepEqual(buildLines(undefined, f.body.transcript), []);
  assert.deepEqual(buildLines([null, 5, { quote: 1 }, L("Do they always leave one?", "", "x")], f.body.transcript), []);
  // A rewrite with a placeholder is dropped.
  assert.deepEqual(buildLines([L("Do they always leave one?", "Why.", "Hi, it's [Your Name].")], f.body.transcript), []);
});

test("F19: no lines from the model, or a silent call, gives an empty list", async () => {
  const f = fx("good");
  const j = structuredClone(f.sample);
  delete j.lines;
  assert.deepEqual((await runScoring(f.body, stubOf(j))).scorecard.lines, []);
  const body = { ...f.body, transcript: [{ who: "persona", t: 1, text: "Hello? Hello?" }] };
  assert.deepEqual((await runScoring(body, stubOf(f.sample))).scorecard.lines, []);
});

test("F19: an old saved scorecard without lines shows no section (and junk lines are ignored)", async () => {
  const f = fx("discount-cave");
  const card = (await runScoring(f.body, stubOf(f.sample))).scorecard;
  assert.equal(scorecardLines(card).length, 3);
  const old = structuredClone(card);
  delete old.lines;
  assert.deepEqual(scorecardLines(old), []);
  assert.deepEqual(scorecardLines({ lines: "nope" }), []);
  assert.deepEqual(scorecardLines({ lines: [null, { t: 1, quote: "x" }] }), []);
});

test("F19: two rows from the same caller line share one time and one owner reply", async () => {
  const f = fx("bad-opener");
  const run = await runScoring(f.body, stubOf(f.sample));
  const groups = groupLines(run.scorecard.lines);
  assert.equal(run.scorecard.lines.length, 2);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].t, 26.4);
  assert.equal(groups[0].reply, "You're reading that off a script, mate. I'm hanging up. Bye.");
  assert.equal(groups[0].rows.length, 2);
  assert.ok(groups[0].rows.every((r) => !("t" in r) && !("reply" in r)));
  // Different times stay separate.
  const dc = (await runScoring(fx("discount-cave").body, stubOf(fx("discount-cave").sample))).scorecard.lines;
  assert.deepEqual(groupLines(dc).map((g) => g.rows.length), [1, 1, 1]);
  assert.deepEqual(groupLines([]), []);
});

// ---------- F21: levels, fair score, best moment, old cards ----------

test("F21 maths: levels -> skills, kept/survival -> progress, rounding and clamps", () => {
  assert.deepEqual(computeScore([4, 4, 4, 4, 4], true, 89), { skills: 80, progress: 20, score: 100 });
  assert.deepEqual(computeScore([0, 0, 0, 0, 0], false, 0), { skills: 0, progress: 0, score: 0 });
  assert.deepEqual(computeScore([2, 2, 2, 2, 2], false, 60), { skills: 40, progress: 7, score: 47 });
  assert.deepEqual(computeScore([3, 1, 2, 2, 1], false, 61), { skills: 36, progress: 7, score: 43 });
  // Survival past 2:00 caps at 14; kept is always 20, even on a short call.
  assert.equal(computeScore([0, 0, 0, 0, 0], false, 300).progress, 14);
  assert.equal(computeScore([0, 0, 0, 0, 0], true, 10).progress, 20);
  // Silent call: 0 whatever else is passed.
  assert.deepEqual(computeScore([4, 4, 4, 4, 4], true, 100, true), { skills: 0, progress: 0, score: 0 });
});

test("F21: stubbed fixtures score in their agreed ranges, pass = level >= 3, split adds up", async () => {
  const want = { good: 100, "bad-opener": 20, "discount-cave": 38, "typical-first-try": 43 };
  for (const f of FIXTURES) {
    const card = (await runScoring(f.body, stubOf(f.sample))).scorecard;
    assert.equal(card.score, want[f.id], f.id);
    assert.ok(card.score >= f.expect.score[0] && card.score <= f.expect.score[1], `${f.id} in range`);
    assert.equal(card.skills + card.progress, card.score);
    for (const c of card.checks) assert.equal(c.pass, c.level >= 3);
    assert.deepEqual(scoreSplit(card), { skills: card.skills, progress: card.progress });
    const callerTexts = f.body.transcript.filter((l) => l.who === "caller").map((l) => l.text);
    assert.ok(callerTexts.some((t) => t.includes(card.best.quote)), `${f.id} best quote is real`);
  }
});

test("F21: an invented best quote is dropped (no retry); silent call has no best", async () => {
  const f = fx("good");
  const j = structuredClone(f.sample);
  j.best = { quote: "I am the best salesman in Croydon", why: "Nice." };
  const stub = stubOf(j);
  const run = await runScoring(f.body, stub);
  assert.equal(stub.calls(), 1);
  assert.equal(run.scorecard.best, null);
  const body = { ...f.body, transcript: [{ who: "persona", t: 1, text: "Hello? Hello?" }] };
  const silent = (await runScoring(body, stubOf(f.sample))).scorecard;
  assert.equal(silent.best, null);
  assert.equal(silent.score, 0);
  assert.ok(silent.checks.every((c) => c.level === 0 && c.pass === false));
});

test("F21: model levels are checked (0-4 whole numbers only)", () => {
  const j = structuredClone(fx("good").sample);
  assert.equal(isJudgement(j), true);
  assert.equal(toLevel("3"), 3);
  assert.equal(toLevel(2.5), null);
  j.checks.ask.level = 5;
  assert.equal(isJudgement(j), false);
  delete j.checks.ask.level;
  assert.equal(isJudgement(j), false);
});

test("F21: old saved scorecards (pass only, stored score) still render", async () => {
  const card = (await runScoring(fx("discount-cave").body, stubOf(fx("discount-cave").sample))).scorecard;
  const old = structuredClone(card);
  delete old.skills;
  delete old.progress;
  delete old.best;
  old.score = 20; // the old 20-points-per-check score is kept as stored
  for (const c of old.checks) delete c.level;
  assert.deepEqual(old.checks.map(checkLevel), [4, 0, 0, 0, 0]); // Hit = Strong, Miss = Missing
  assert.equal(scoreSplit(old), null);
  assert.equal(bestMoment(old), null);
  assert.equal(scoreBand(old.score), "Rough start");
  // Tampered values never show a split that doesn't add up, or junk as a best moment.
  assert.equal(scoreSplit({ score: 50, skills: 90, progress: 20 }), null);
  assert.equal(scoreSplit({ score: 50, skills: 20, progress: 20 }), null);
  assert.equal(bestMoment({ best: { quote: 5 } }), null);
  assert.equal(checkLevel({ pass: false, level: 9 }), 0);
});

test("F21: bands", () => {
  assert.deepEqual(
    [0, 24, 25, 49, 50, 74, 75, 89, 90, 100].map(scoreBand),
    ["Rough start", "Rough start", "Getting there", "Getting there", "Solid", "Solid", "Strong", "Strong", "Pro level", "Pro level"],
  );
});
