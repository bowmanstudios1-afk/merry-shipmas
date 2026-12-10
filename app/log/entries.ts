// Reads the deploy log in PROGRESS.md at build time, so a new entry shows up on the next deploy
// without code changes. Server only (uses the file system).
import { readFileSync } from "node:fs";
import path from "node:path";

export type LogEntry = {
  version: string;
  date: string;
  shippedBy: string;
  changes: string[];
};

const HEADING = /^### (v[\d.]+)\s*\|\s*([^|]+?)\s*\|\s*shipped by\s+(.+)$/i;

export function readDeployLog(): LogEntry[] {
  const md = readFileSync(path.join(process.cwd(), "PROGRESS.md"), "utf8");
  const start = md.indexOf("## Deploy log");
  if (start === -1) return [];
  const rest = md.slice(start + "## Deploy log".length);
  const end = rest.search(/^## /m);
  const section = end === -1 ? rest : rest.slice(0, end);

  const entries: LogEntry[] = [];
  let current: LogEntry | null = null;
  let skipping = false; // "####" blocks are to-do notes for the team, not part of the public update.
  for (const raw of section.split("\n")) {
    const line = raw.trimEnd();
    const h = line.match(HEADING);
    if (h) {
      current = { version: h[1], date: h[2].trim(), shippedBy: h[3].trim(), changes: [] };
      entries.push(current);
      skipping = false;
      continue;
    }
    if (line.startsWith("#### ")) {
      skipping = true;
      continue;
    }
    if (!current || skipping) continue;
    if (line.startsWith("- ")) current.changes.push(line.slice(2).trim());
    else if (/^\s+\S/.test(raw) && current.changes.length) {
      current.changes[current.changes.length - 1] += ` ${line.trim()}`;
    }
  }
  return sortNewestFirst(entries);
}

function versionKey(v: string) {
  return v
    .slice(1)
    .split(".")
    .map((n) => Number(n) || 0);
}

function sortNewestFirst(entries: LogEntry[]) {
  return [...entries].sort((a, b) => {
    const [a1, a2 = 0] = versionKey(a.version);
    const [b1, b2 = 0] = versionKey(b.version);
    return b1 - a1 || b2 - a2;
  });
}
