/**
 * The same private ElevenLabs token starts voice or text mode.
 * `textOnly: true` makes the installed SDK skip microphone activation.
 *
 * @param {string} conversationToken
 * @param {boolean} textOnly
 * @returns {{ conversationToken: string, connectionType: "webrtc", textOnly: boolean }}
 */
export function sessionOptions(conversationToken, textOnly) {
  return { conversationToken, connectionType: "webrtc", textOnly };
}
