import assert from "node:assert/strict";
import test from "node:test";

import { sessionOptions } from "./sessionOptions.js";

test("voice sessions keep text-only mode off", () => {
  assert.deepEqual(sessionOptions("voice-token", false), {
    conversationToken: "voice-token",
    connectionType: "webrtc",
    textOnly: false,
  });
});

test("text sessions use the same token without audio", () => {
  assert.deepEqual(sessionOptions("text-token", true), {
    conversationToken: "text-token",
    connectionType: "webrtc",
    textOnly: true,
  });
});
