// Owned by Xavi (lib/voice/, brief 10.1) since F8 moved it here from Fred's test page.
// F5 coach tests on a fake signal stream (no voice minutes used).
// Run: node --test lib/voice/coach.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { COACH, createCoachTriggers } from "./coachTriggers.ts";
import { createWhisperLimiter } from "../../components/coach/limiter.ts";

const VAD_EVERY_MS = 100; // The SDK sends vad scores many times a second.

function rig() {
  const fired = [];
  const c = createCoachTriggers((type, now) => fired.push({ type, t: now / 1000 }));
  /** Feed vad scores from `from` to `to` ms, plus a tick at each step. */
  const vad = (score, from, to) => {
    for (let t = from; t < to; t += VAD_EVERY_MS) {
      c.vad(score, t);
      c.tick(t);
    }
  };
  return { c, fired, vad };
}

test("1. 16 s of continuous speech -> monologue at 15 s (±1 s), once", () => {
  const { fired, vad } = rig();
  vad(0.9, 0, 16_000);
  assert.equal(fired.length, 1);
  assert.equal(fired[0].type, "monologue");
  assert.ok(Math.abs(fired[0].t - 15) <= 1, `fired at ${fired[0].t}`);
});

test("1b. speech with 0.8 s pauses still counts as one monologue", () => {
  const { fired, vad } = rig();
  let t = 0;
  while (t < 16_000) {
    vad(0.9, t, t + 3_000);
    vad(0.1, t + 3_000, t + 3_800);
    t += 3_800;
  }
  assert.deepEqual(fired.map((f) => f.type), ["monologue"]);
});

test("1c. a 1.5 s pause resets the monologue timer", () => {
  const { fired, vad } = rig();
  vad(0.9, 0, 10_000);
  vad(0.1, 10_000, 11_500);
  vad(0.9, 11_500, 21_500); // 10 s run, under 15 s
  assert.equal(fired.length, 0);
});

test("2. persona stops, 6 s of nothing -> silence whisper", () => {
  const { c, fired, vad } = rig();
  c.persona(true, 0);
  c.persona(false, 2_000);
  vad(0.1, 2_000, 9_000);
  assert.equal(fired.length, 1);
  assert.equal(fired[0].type, "silence");
  assert.ok(Math.abs(fired[0].t - 8) <= 0.2, `fired at ${fired[0].t}`);
});

test("2b. caller answers within 6 s -> no silence whisper", () => {
  const { c, fired, vad } = rig();
  c.persona(true, 0);
  c.persona(false, 2_000);
  vad(0.1, 2_000, 5_000);
  vad(0.9, 5_000, 6_000);
  vad(0.1, 6_000, 14_000);
  assert.equal(fired.length, 0);
});

test("3. agent reply 'how much does it cost?' -> price whisper straight away", () => {
  const { c, fired } = rig();
  c.agentResponse("Right. And how much does it cost?", 4_200);
  assert.deepEqual(fired, [{ type: "price", t: 4.2 }]);
});

test("3b. price words match, ordinary replies don't", () => {
  for (const s of ["What's the price?", "Too expensive.", "No budget for that.", "What are the costs?"]) {
    assert.ok(COACH.PRICE_WORDS.test(s), s);
  }
  for (const s of ["I'm under a sink.", "Who is this?", "Not interested, mate.", "Costume party?"]) {
    assert.ok(!COACH.PRICE_WORDS.test(s), s);
  }
});

test("4. two triggers 5 s apart -> only the first shows", () => {
  const accept = createWhisperLimiter();
  assert.equal(accept(10), true);
  assert.equal(accept(15), false);
  assert.equal(accept(25), true); // 15 s after the first shown
});

test("4b. at most 3 whispers a minute", () => {
  const accept = createWhisperLimiter();
  assert.deepEqual([0, 15, 30, 45, 60, 75].map(accept), [true, true, true, false, true, true]);
});
