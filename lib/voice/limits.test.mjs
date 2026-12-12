import assert from "node:assert/strict";
import test from "node:test";

process.env.UPSTASH_REDIS_REST_URL = "https://redis.example.test";
process.env.UPSTASH_REDIS_REST_TOKEN = "test-token";
process.env.LIMIT_HASH_SECRET = "test-salt";

const { CALL_CAP_SECONDS, checkCallLimits } = await import("../limits.ts");

function redisMock() {
  const values = new Map();
  return async (_url, init) => {
    const command = JSON.parse(init.body);
    const keyCount = Number(command[2]);
    const keys = command.slice(3, 3 + keyCount);
    const [visitorLimit, dailyLimit, reserve] = command.slice(3 + keyCount).map(Number);
    const cookieCount = values.get(keys[0]) ?? 0;
    const ipCount = values.get(keys[1]) ?? 0;
    const used = values.get(keys[2]) ?? 0;

    let result;
    if (Math.max(cookieCount, ipCount) >= visitorLimit) {
      result = [0, "visitor", cookieCount, ipCount, used];
    } else if (used + reserve > dailyLimit) {
      result = [0, "site", cookieCount, ipCount, used];
    } else {
      values.set(keys[0], cookieCount + 1);
      values.set(keys[1], ipCount + 1);
      values.set(keys[2], used + reserve);
      result = [1, "ok", cookieCount + 1, ipCount + 1, used + reserve];
    }
    return new Response(JSON.stringify({ result }), { status: 200 });
  };
}

const now = new Date("2026-12-12T12:00:00Z");

test("reserves no more than the three-minute call cap", () => {
  assert.equal(CALL_CAP_SECONDS, 180);
});

test("allows three calls and politely refuses the fourth visitor call", async () => {
  globalThis.fetch = redisMock();
  process.env.CALL_MINUTES_PER_DAY = "30";
  const request = new Request("https://example.test", {
    headers: { cookie: "ccsp_visitor=returning-user", "x-forwarded-for": "198.51.100.1" },
  });
  for (let call = 0; call < 3; call += 1) {
    assert.equal((await checkCallLimits(request, { now })).allowed, true);
  }
  const fourth = await checkCallLimits(request, { now });
  assert.equal(fourth.allowed, false);
  assert.equal(fourth.reason, "visitor");
  assert.match(fourth.message, /come back tomorrow/i);
});

test("refuses a call that would cross the site-wide minute cap", async () => {
  globalThis.fetch = redisMock();
  process.env.CALL_MINUTES_PER_DAY = "6";
  for (let call = 0; call < 2; call += 1) {
    const request = new Request("https://example.test", {
      headers: {
        cookie: `ccsp_visitor=user-${call}`,
        "x-forwarded-for": `198.51.100.${call + 10}`,
      },
    });
    assert.equal((await checkCallLimits(request, { now })).allowed, true);
  }
  const blocked = await checkCallLimits(
    new Request("https://example.test", {
      headers: { cookie: "ccsp_visitor=user-3", "x-forwarded-for": "198.51.100.30" },
    }),
    { now },
  );
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.reason, "site");
  assert.match(blocked.message, /reopen tomorrow/i);
});

test("sets an anonymous cookie for a first-time visitor", async () => {
  globalThis.fetch = redisMock();
  process.env.CALL_MINUTES_PER_DAY = "30";
  const result = await checkCallLimits(
    new Request("https://example.test", { headers: { "x-forwarded-for": "203.0.113.4" } }),
    { now },
  );
  assert.equal(result.allowed, true);
  assert.match(result.visitorCookie, /^ccsp_visitor=/);
  assert.match(result.visitorCookie, /HttpOnly/);
});

test("fails closed when the shared store is unavailable", async () => {
  globalThis.fetch = async () => {
    throw new Error("offline");
  };
  const result = await checkCallLimits(
    new Request("https://example.test", { headers: { "x-forwarded-for": "203.0.113.9" } }),
    { now },
  );
  assert.equal(result.allowed, false);
  assert.equal(result.reason, "configuration");
});
