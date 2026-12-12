#!/usr/bin/env node
// Verifies that GitHub issue #N is in status "Accepted" on GitHub Project #2
// before a PR is eligible to merge (Human Gate: QA -> Accepted).
// Usage: node scripts/check-qa-gate.mjs <issue-number>

import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const REPO = process.env.GITHUB_REPOSITORY ?? "talal00777/cauldron-crew";
const PROJECT_ID = "PVT_kwHODmCYtc4Bvary";

function resolveGhBinary() {
  if (process.env.GH_BIN) return process.env.GH_BIN;
  if (process.platform === "win32") {
    const winDefault = "C:\\Program Files\\GitHub CLI\\gh.exe";
    if (existsSync(winDefault)) return winDefault;
  }
  return "gh";
}

function runGh(args, input) {
  return execFileSync(resolveGhBinary(), args, {
    encoding: "utf8",
    input,
    stdio: ["pipe", "pipe", "pipe"],
  });
}

export function findIssueStatus(issueNumber) {
  const query = `query($id:ID!,$after:String){node(id:$id){... on ProjectV2{items(first:100,after:$after){pageInfo{hasNextPage endCursor} nodes{content{... on Issue{number repository{nameWithOwner}}} fieldValueByName(name:"Status"){... on ProjectV2ItemFieldSingleSelectValue{name}}}}}}}`;
  let after = null;

  for (let page = 0; page < 20; page++) {
    const payload = JSON.stringify({ query, variables: { id: PROJECT_ID, after } });
    const raw = runGh(["api", "graphql", "--input", "-"], payload);
    const data = JSON.parse(raw);
    const conn = data.data?.node?.items;
    for (const node of conn?.nodes ?? []) {
      const sameRepo =
        !node.content?.repository ||
        node.content.repository.nameWithOwner.toLowerCase() === REPO.toLowerCase();
      if (sameRepo && node.content?.number === issueNumber) {
        return node.fieldValueByName?.name ?? null;
      }
    }
    if (!conn?.pageInfo?.hasNextPage) break;
    after = conn.pageInfo.endCursor;
  }

  return undefined;
}

function main(argv) {
  const issueNum = Number(argv[0]);
  if (!Number.isInteger(issueNum) || issueNum <= 0) {
    console.error("Usage: node scripts/check-qa-gate.mjs <issue-number>");
    process.exit(2);
  }

  const status = findIssueStatus(issueNum);
  if (status === undefined) {
    console.error(`FAIL [QA Gate]: Issue #${issueNum} is not on Project #2 (${PROJECT_ID}).`);
    process.exit(1);
  }

  if (status !== "Accepted") {
    console.error(
      `FAIL [QA Gate]: Issue #${issueNum} has status "${status ?? "none"}". ` +
        "A human must move it from QA -> Accepted before merging.",
    );
    process.exit(1);
  }

  console.log(
    `PASS [QA Gate]: Issue #${issueNum} is Accepted on Project #2 and eligible to merge.`,
  );
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main(process.argv.slice(2));
}
