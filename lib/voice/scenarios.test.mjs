import assert from "node:assert/strict";
import test from "node:test";
import { buildScenarioPrompt, pickScenario, SCENARIOS } from "./scenarios.mjs";

test("each persona has four distinct scenarios and opening lines", () => {
  for (const [persona, scenarios] of Object.entries(SCENARIOS)) {
    assert.equal(scenarios.length, 4, persona);
    assert.equal(new Set(scenarios.map((s) => s.id)).size, 4, persona);
    assert.equal(new Set(scenarios.map((s) => s.firstMessage)).size, 4, persona);
  }
});

test("the immediately previous scenario is excluded", () => {
  const first = pickScenario("dave", () => 0);
  const next = pickScenario("dave", () => 0, first.id);
  assert.notEqual(next.id, first.id);
});

test("random selection reaches the first and last available scenarios", () => {
  assert.equal(pickScenario("priya", () => 0).id, SCENARIOS.priya[0].id);
  assert.equal(pickScenario("priya", () => 0.999999).id, SCENARIOS.priya.at(-1).id);
});

test("scenario prompt requires relevant, non-repeated responses", () => {
  const scenario = SCENARIOS.margaret[1];
  const prompt = buildScenarioPrompt("BASE", scenario);
  assert.match(prompt, /caller's exact claim or question/i);
  assert.match(prompt, /Do not recite or closely copy any example line/i);
  assert.ok(prompt.includes(scenario.objection));
});
