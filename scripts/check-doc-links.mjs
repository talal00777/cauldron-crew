#!/usr/bin/env node
// Verifies that relative file links in top-level markdown docs resolve to existing paths.

import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const DOCS = ["README.md", "CLAUDE.md", "AGENTS.md", "HARNESS.md"];
const LINK_RE = /\[[^\]]+\]\((\.\/[^)#]+)\)/g;

const broken = [];
for (const doc of DOCS) {
  if (!existsSync(doc)) continue;
  const text = readFileSync(doc, "utf8");
  for (const match of text.matchAll(LINK_RE)) {
    const target = match[1];
    if (target && !existsSync(resolve(process.cwd(), target))) {
      broken.push(`${doc} -> ${target}`);
    }
  }
}

if (broken.length > 0) {
  console.error("Broken relative documentation links:");
  for (const b of broken) console.error(`  - ${b}`);
  process.exit(1);
}
console.log(`OK: All relative markdown links across ${DOCS.join(", ")} resolve cleanly.`);
