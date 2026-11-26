// Rejected Olympic Sports — "Competitive napping" entry.
//
// The program assembles the one-line event pitch from its parts, checks it
// against the competition gate (1-200 UTF-8 chars, single line, not only
// whitespace), then hands it in to /output/entry.txt (or the directory named
// by MAKEFUN_OUTPUT_DIR). The hand-in is verified by reading the file back
// and comparing it byte for byte, so a silent write failure cannot slip by.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { createHash } from "node:crypto";

// The competition gate, frozen so no later step can widen it by accident.
const SPORT_SPEC = Object.freeze({
  minChars: 1,
  maxChars: 200,
  outFile: "entry.txt",
  defaultOutDir: "/output",
});

// The pitch, kept as three beats so the joke's rhythm is visible in the code:
// the discipline, the race, and the judging criteria where the twist lands.
const EVENT_BEATS = Object.freeze({
  discipline: "Competitive napping",
  race: "athletes race to fall asleep first",
  scoring: "judged on snore volume, drool distance, and waking up confused",
});

// Join the beats into the single entry line.
function assembleEvent(): string {
  return `${EVENT_BEATS.discipline}: ${EVENT_BEATS.race}, ${EVENT_BEATS.scoring}.`;
}

// The validate helper: length inside the gate, one line, no stray whitespace,
// and the twist (the scoring criteria) still present.
function validate(entry: string): void {
  if (entry.length < SPORT_SPEC.minChars || entry.length > SPORT_SPEC.maxChars) {
    throw new Error(`entry is ${entry.length} chars, gate is ${SPORT_SPEC.minChars}-${SPORT_SPEC.maxChars}`);
  }
  if (entry.trim().length === 0) {
    throw new Error("entry is only whitespace");
  }
  if (entry.includes("\n") || entry.includes("\r")) {
    throw new Error("entry must be a single line");
  }
  if (/[\u0000-\u001f]/.test(entry)) {
    throw new Error("entry contains a control character");
  }
  if (!entry.includes("waking up confused")) {
    throw new Error("entry lost its punchline");
  }
}

// Short fingerprint of the entry, printed so a run can be matched to its output.
function checksum(text: string): string {
  return createHash("sha256").update(text, "utf8").digest("hex").slice(0, 12);
}

// Where the entry goes: MAKEFUN_OUTPUT_DIR wins, otherwise /output.
function resolveOutputDir(): string {
  return resolve(process.env.MAKEFUN_OUTPUT_DIR ?? SPORT_SPEC.defaultOutDir);
}

// Write the entry, then read it back and compare byte for byte.
async function handIn(entry: string): Promise<void> {
  const outDir = resolveOutputDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, SPORT_SPEC.outFile);
  await writeFile(target, entry, "utf8");
  const back = await readFile(target, "utf8");
  if (back !== entry) {
    throw new Error("round-trip check failed: file differs from entry");
  }
  console.log(`wrote ${target} (${entry.length} chars, sha256 ${checksum(entry)})`);
}

const entry = assembleEvent();
validate(entry);
await handIn(entry);
console.log(entry);
