import assert from "node:assert/strict";
import test from "node:test";

process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";

const { CALL_STORAGE_TTL_SECONDS, completedCallCount, loadCall, saveCall } = await import("./calls.ts");

let nowMs = Date.parse("2026-12-12T12:00:00Z");
const records = new Map();
let completed = 0;
globalThis.fetch = async (_url, init) => {
  const command = JSON.parse(init.body);
  if (command[0] === "EVAL") {
    const [, , keyCount, recordKey, countKey, value, ttl] = command;
    assert.equal(keyCount, 2);
    assert.equal(countKey, "calls:completed:total");
    records.set(recordKey, { value, expiresAt: nowMs + Number(ttl) * 1000 });
    completed += 1;
    return Response.json({ result: [1, completed] });
  }
  if (command[0] === "GET") {
    const key = command[1];
    if (key === "calls:completed:total") return Response.json({ result: completed ? String(completed) : null });
    const record = records.get(key);
    const result = record && record.expiresAt > nowMs ? record.value : null;
    return Response.json({ result });
  }
  return Response.json({ error: "unsupported" }, { status: 400 });
};

const input = {
  persona: "dave",
  transcript: [
    { who: "persona", text: "Make it quick.", t: 1 },
    { who: "caller", text: "Could missed calls be costing you emergency jobs?", t: 4 },
  ],
  whispers: [{ type: "silence", t: 3 }],
  callerTalkSeconds: 3,
  personaTalkSeconds: 1,
  endedBy: "persona",
  coachOn: true,
  durationSeconds: 8,
};
const scorecard = {
  persona: "dave",
  score: 60,
  checks: [],
  outcome: { kept: false, t: 4, quote: input.transcript[1].text, rewrite: "Could I show you?" },
  survivalSeconds: 8,
  endedBy: "persona",
  talkRatio: { caller: 75, persona: 25 },
  coach: null,
};

test("default expiry is 30 days", () => {
  assert.equal(CALL_STORAGE_TTL_SECONDS, 30 * 24 * 60 * 60);
});

test("saves transcript, score and whisper log under a random UUID", async () => {
  records.clear();
  completed = 0;
  const saved = await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  assert.match(saved.id, /^[0-9a-f-]{36}$/i);
  assert.deepEqual(saved.input.transcript, input.transcript);
  assert.deepEqual(saved.input.whispers, input.whispers);
  assert.equal(saved.scorecard.score, 60);
  assert.deepEqual(await loadCall(saved.id), saved);
});

test("a 60-second test record expires correctly", async () => {
  records.clear();
  completed = 0;
  const saved = await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  nowMs += 61_000;
  assert.equal(await loadCall(saved.id), null);
});

test("two saves receive different unguessable ids", async () => {
  records.clear();
  completed = 0;
  const first = await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  const second = await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  assert.notEqual(first.id, second.id);
});

test("the public completed-call count rises after every saved call", async () => {
  records.clear();
  completed = 0;
  assert.equal(await completedCallCount(), 0);
  await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  assert.equal(await completedCallCount(), 1);
  await saveCall(input, scorecard, { now: new Date(nowMs), ttlSeconds: 60 });
  assert.equal(await completedCallCount(), 2);
});
