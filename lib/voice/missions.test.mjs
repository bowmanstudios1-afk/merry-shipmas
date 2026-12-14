import test from "node:test";
import assert from "node:assert/strict";
import { missions, nextMission, scenarioForCall, missionKey } from "./missions.ts";

for (const [id, options] of Object.entries(missions)) {
  test(id + " rotates distinct missions and only accepts known scenarios", () => {
    const seen = new Set();
    const original = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
    const data = new Map();
    Object.defineProperty(globalThis, "localStorage", {
      configurable: true, value: { getItem: key => data.get(key) ?? null },
    });
    try {
      for (const [index, mission] of options.entries()) {
        assert.equal(nextMission(id), index);
        const call = scenarioForCall(id, "?mission=" + index);
        assert.ok(call.context.includes(mission.situation));
        seen.add(call.context);
        data.set(missionKey(id), String(index));
        assert.equal(scenarioForCall(id, "?mission=unknown").index, (index + 1) % options.length);
      }
      assert.equal(seen.size, options.length);
      assert.equal(nextMission(id), 0);
    } finally {
      if (original) Object.defineProperty(globalThis, "localStorage", original);
      else delete globalThis.localStorage;
    }
  });
}
