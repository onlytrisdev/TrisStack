#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const env = { ...process.env, GIT_OPTIONAL_LOCKS: "0" };
for (const name of ["GIT_DIR", "GIT_WORK_TREE", "GIT_COMMON_DIR", "GIT_INDEX_FILE"]) delete env[name];

function git(cwd, args, allowed = [0]) {
  const result = spawnSync("git", ["-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false", ...args], {
    cwd, env, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, windowsHide: true,
  });
  if (result.error) throw result.error;
  if (!allowed.includes(result.status)) throw new Error(result.stderr.trim() || "Git failed: " + args.join(" "));
  return result;
}

function parseWorktrees(stdout) {
  const entries = [];
  let entry;
  for (const field of stdout.split("\0")) {
    if (!field) { entry = undefined; continue; }
    const space = field.indexOf(" ");
    const key = space === -1 ? field : field.slice(0, space);
    const value = space === -1 ? "" : field.slice(space + 1);
    if (key === "worktree") {
      entry = { path: value };
      entries.push(entry);
    } else if (entry) entry[key] = value;
  }
  return entries;
}

function statusCounts(dir) {
  const counts = { staged: 0, unstaged: 0, untracked: 0, ignored: 0 };
  const records = git(dir, [
    "status", "--porcelain=v1", "-z", "--untracked-files=all", "--ignored=traditional", "--ignore-submodules=none",
  ]).stdout.split("\0");
  for (let i = 0; i < records.length; i++) {
    const [x, y] = records[i];
    if (!x) continue;
    if (x === "?") counts.untracked++;
    else if (x === "!") counts.ignored++;
    else {
      if (x !== " ") counts.staged++;
      if (y !== " ") counts.unstaged++;
      if (x === "R" || x === "C" || y === "R" || y === "C") i++; // Original rename/copy pathname.
    }
  }
  return counts;
}

function directoryBytes(dir) {
  const stack = [dir];
  let bytes = 0;
  while (stack.length) {
    const item = stack.pop();
    const stat = fs.lstatSync(item);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(item)) stack.push(path.join(item, name));
    } else bytes += stat.size;
  }
  return bytes;
}

function physical(dir) {
  if (!dir) return null;
  const physicalPath = fs.realpathSync.native(dir);
  return process.platform === "win32" ? physicalPath.toLowerCase() : physicalPath;
}

function main(args) {
  if (args.includes("--help") || args.includes("-h")) {
    return console.log("Usage: worktree_audit.mjs [--repo DIR] [--base BRANCH] [--json]\n" +
      "Base defaults to the primary worktree's branch or detached HEAD. Current is the worktree containing the caller or --repo. Never modifies worktrees.");
  }
  let repo = process.cwd();
  let base;
  let json = false;
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--json") json = true;
    else if (["--repo", "--base"].includes(flag) && args[i + 1] && !args[i + 1].startsWith("-")) {
      const value = args[++i];
      if (flag === "--repo") repo = path.resolve(value);
      else base = value;
    } else throw new Error("Unknown option or missing value: " + flag);
  }

  const entries = parseWorktrees(git(repo, ["worktree", "list", "--porcelain", "-z"]).stdout);
  if (!entries.length) throw new Error("Git returned no worktrees");
  const rootOf = dir => {
    const top = git(dir, ["rev-parse", "--show-toplevel"], [0, 128]);
    return top.status === 0 ? physical(top.stdout.replace(/\r?\n$/, "")) : null;
  };
  const current = new Set([rootOf(repo), rootOf(process.cwd())].filter(Boolean));
  const primary = entries[0];
  const baseRef = base ?? primary.branch ?? primary.HEAD;
  const baseResult = baseRef && git(repo, ["rev-parse", "--verify", "--end-of-options", baseRef + "^{commit}"], [0, 128]);
  const baseSha = baseResult?.status === 0 ? baseResult.stdout.trim() : null;
  if (base && !baseSha) throw new Error("Base does not resolve to a commit: " + base);
  const rows = entries.map((entry, index) => {
    const row = {
      path: entry.path, primary: index === 0, current: false,
      locked: Object.hasOwn(entry, "locked"), branch: entry.branch?.replace(/^refs\/heads\//, "") ?? null,
      head: entry.HEAD && !/^0+$/.test(entry.HEAD) ? entry.HEAD : null,
      staged: null, unstaged: null, untracked: null, ignored: null, merged: null, bytes: null,
    };
    const reasons = [];
    if (row.primary) reasons.push("primary");
    if (row.locked) reasons.push("locked" + (entry.locked ? ": " + entry.locked : ""));
    if (Object.hasOwn(entry, "prunable")) reasons.push("prunable metadata; inspect manually");
    try {
      row.current = current.has(physical(entry.path));
      if (row.current) reasons.push("current");
      if (Object.hasOwn(entry, "bare")) reasons.push("bare");
      else Object.assign(row, statusCounts(entry.path));
      row.bytes = directoryBytes(entry.path);
      if (baseSha && row.head) {
        row.merged = git(repo, ["merge-base", "--is-ancestor", row.head, baseSha], [0, 1]).status === 0;
      }
    } catch (error) {
      reasons.push("inspection incomplete: " + error.message);
    }
    if (row.staged || row.unstaged) reasons.push("dirty");
    if (row.untracked) reasons.push("untracked files");
    if (row.ignored) reasons.push("ignored files");
    if (!row.head) reasons.push("no HEAD commit");
    if (row.merged !== true) reasons.push(row.merged === false ? "HEAD not merged into base" : "merge containment unknown");
    return {
      ...row, disposition: reasons.length ? "KEEP" : "CANDIDATE_RETIRE",
      reason: reasons.join("; ") || "clean and HEAD is contained in base",
    };
  });
  if (json) return console.log(JSON.stringify({ base: baseRef, baseSha, worktrees: rows }, null, 2));
  console.log("Base: " + (baseRef ?? "(unknown)") + " (" + (baseSha ?? "no commit") + ")");
  const table = [
    ["DISPOSITION", "BRANCH", "HEAD", "STAGED", "UNSTAGED", "UNTRACKED", "IGNORED", "MERGED", "BYTES", "PATH / REASON"],
    ...rows.map(row => [
      row.disposition, row.branch ?? "(detached)", row.head ?? "-", row.staged, row.unstaged,
      row.untracked, row.ignored, row.merged, row.bytes, JSON.stringify(row.path) + " — " + JSON.stringify(row.reason),
    ].map(value => String(value ?? "-"))),
  ];
  const widths = table[0].map((_, i) => Math.max(...table.map(row => row[i].length)));
  console.log(table.map(row => row.map((cell, i) => i === row.length - 1 ? cell : cell.padEnd(widths[i])).join("  ")).join("\n"));
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error("worktree_audit: " + error.message);
  process.exitCode = 1;
}

