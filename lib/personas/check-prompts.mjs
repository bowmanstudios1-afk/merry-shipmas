// F6 test 1: every line of brief 1.2 and the persona's 1.3 block appears, in order,
// in that persona's prompt. Also checks the prompts are engine-neutral.
// Run: node lib/personas/check-prompts.mjs   (Node 24 strips the .ts types)
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../../", import.meta.url));
const { PERSONA_PROMPTS } = await import(new URL("./prompts.ts", import.meta.url));
const brief = readFileSync(root + "docs/BRIEF.md", "utf8");

// Persona markers also appear in 1.1, so search from section 1.3 onwards.
function blockAfter(marker, from = 0) {
  const at = brief.indexOf(marker, from);
  if (at < 0) throw new Error(`Brief marker not found: ${marker}`);
  const start = brief.indexOf("```\n", at) + 4;
  return brief.slice(start, brief.indexOf("```", start)).trimEnd().split("\n");
}

const rules = blockAfter("### 1.2 Rules for all personas");
const s13 = brief.indexOf("### 1.3 Persona prompts");
const persona = {
  priya: blockAfter("EASY: Priya", s13),
  dave: blockAfter("MEDIUM: Dave", s13),
  margaret: blockAfter("HARD: Margaret", s13),
};

let failed = 0;
for (const [id, lines] of Object.entries(persona)) {
  const promptLines = PERSONA_PROMPTS[id].prompt.split("\n");
  let pos = 0;
  const missing = [];
  for (const line of [...rules, ...lines]) {
    const found = promptLines.indexOf(line, pos);
    if (found < 0) missing.push(line);
    else pos = found + 1;
  }
  const engineWords = PERSONA_PROMPTS[id].prompt.match(/elevenlabs|openai|realtime/gi) ?? [];
  const ok = missing.length === 0 && engineWords.length === 0 && PERSONA_PROMPTS[id].firstMessage;
  console.log(`${ok ? "PASS" : "FAIL"} ${id}: ${rules.length + lines.length} brief lines checked`);
  for (const m of missing) console.log(`  missing: ${m}`);
  if (engineWords.length) console.log(`  engine words: ${engineWords.join(", ")}`);
  if (!ok) failed++;
}
process.exit(failed ? 1 : 0);
