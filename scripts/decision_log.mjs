#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const columns = ["timestamp", "actor", "decision", "rationale", "evidence", "status"];
const statuses = new Set(["start", "pending", "kept", "reverted", "blocked", "done"]);
const header = columns.join("\t");
const forbidden = /["\p{Cc}\u2028\u2029]/u;
const usage = [
  "Usage: decision_log.mjs init|validate|show <file> [--json]",
  "       decision_log.mjs show <file> [--tail N] [--json]",
  "       decision_log.mjs append <file> --actor A --decision D --rationale R --evidence E --status start|pending|kept|reverted|blocked|done [--json]",
  "Locks older than 5 minutes are reported as stale; remove only after confirming the writer has stopped.",
].join("\n");

const isoUtc = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const rawFormula = /^[=+\-@]/;

function neutralizeFormula(value) {
  return rawFormula.test(value) ? "'" + value : value;
}

function validateRow(cells, line, { checkNormalized = true } = {}) {
  if (cells.length !== columns.length) throw new Error("Line " + line + ": expected exactly 6 columns");
  for (const [i, cell] of cells.entries()) {
    if (!cell.trim() || forbidden.test(cell)) {
      throw new Error("Line " + line + ": " + columns[i] + " is empty or contains quotes/control characters");
    }
    if (checkNormalized && i > 0 && rawFormula.test(cell.trim())) {
      throw new Error("Line " + line + ": " + columns[i] + " has unneutralized spreadsheet formula prefix");
    }
  }
  if (checkNormalized && (!isoUtc.test(cells[0]) || Number.isNaN(Date.parse(cells[0])))) {
    throw new Error("Line " + line + ": timestamp must be UTC ISO-8601 (YYYY-MM-DDTHH:mm:ssZ)");
  }
  if (!statuses.has(cells[5])) throw new Error("Line " + line + ": invalid status " + cells[5]);
}

function readLog(file) {
  if (!fs.lstatSync(file).isFile()) throw new Error("Expected a regular TSV file");
  const raw = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(fs.readFileSync(file));
  const lines = raw.split(/\r?\n/);
  if (lines.at(-1) === "") lines.pop();
  if (lines.shift() !== header) throw new Error("Invalid TSV header; expected " + header);
  const rows = lines.map((line, i) => {
    const cells = line.split("\t");
    validateRow(cells, i + 2);
    return cells;
  });
  return { raw, rows };
}

function withLock(file, fn) {
  const lock = file + ".lock";
  let fd;
  try {
    fd = fs.openSync(lock, "wx", 0o600);
  } catch (error) {
    if (error.code !== "EEXIST") throw error;
    const info = fs.lstatSync(lock, { throwIfNoEntry: false });
    const stale = info && Date.now() - info.mtimeMs > 300_000;
    throw new Error(stale
      ? "Stale lock: " + lock + " (verify the writer stopped before removing it)"
      : "Log is locked: " + lock + " (retry)");
  }
  try {
    fs.writeFileSync(fd, String(process.pid) + "\n");
    return fn();
  } finally {
    fs.closeSync(fd);
    fs.unlinkSync(lock);
  }
}

function append(file, cells) {
  return withLock(file, () => {
    const { raw, rows } = readLog(file);
    const scratch = fs.mkdtempSync(path.join(path.dirname(file), ".decisions-"));
    const next = path.join(scratch, "next.tsv");
    try {
      const eol = raw.includes("\r\n") ? "\r\n" : "\n";
      const fd = fs.openSync(next, "wx", fs.statSync(file).mode & 0o777);
      try {
        fs.writeFileSync(fd, raw + (raw.endsWith("\n") ? "" : eol) + cells.join("\t") + eol);
        fs.fsyncSync(fd);
      } finally {
        fs.closeSync(fd);
      }
      fs.renameSync(next, file);
    } finally {
      if (fs.existsSync(next)) fs.unlinkSync(next);
      fs.rmdirSync(scratch);
    }
    return rows.length + 1;
  });
}

function main(args) {
  if (args.includes("--help") || args.includes("-h")) return console.log(usage);
  const [command, filename, ...options] = args;
  if (!["init", "append", "validate", "show"].includes(command) || !filename || filename.startsWith("--")) {
    throw new Error(usage);
  }
  const allowed = command === "append" ? columns.slice(1) : command === "show" ? ["tail"] : [];
  const flags = new Map();
  for (let i = 0; i < options.length; i++) {
    const flag = options[i];
    const name = flag.slice(2);
    if (!flag.startsWith("--") || flags.has(name)) throw new Error("Unexpected option: " + flag);
    if (name === "json") flags.set(name, true);
    else if (allowed.includes(name) && options[i + 1] && !options[i + 1].startsWith("--")) {
      flags.set(name, options[++i]);
    } else throw new Error("Unexpected option or missing value: " + flag);
  }
  const file = path.resolve(filename);
  function report(json, plain) {
    console.log(flags.has("json") ? JSON.stringify(json, null, 2) : plain);
  }
  if (command === "init") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    let created = false;
    try {
      fs.writeFileSync(file, header + "\n", { flag: "wx" });
      created = true;
    } catch (error) {
      if (error.code !== "EEXIST") throw error;
    }
    return report({ file, created }, created ? "Initialized " + file : "Already exists: " + file);
  }
  if (command === "append") {
    const values = columns.slice(1).map(key => flags.get(key) ?? "");
    validateRow([new Date().toISOString(), ...values], "to append", { checkNormalized: false }); // Reject raw controls before trimming/neutralizing.
    const cells = [new Date().toISOString(), ...values.map(value => neutralizeFormula(value.trim()))];
    const row = append(file, cells);
    return report({ file, row }, "Appended row " + row + " to " + file);
  }
  const { rows } = readLog(file);
  if (command === "validate") return report({ file, valid: true, rows: rows.length }, "Valid: " + rows.length + " row(s)");
  const tail = flags.has("tail") ? Number(flags.get("tail")) : rows.length;
  if (flags.has("tail") && (!/^\d+$/.test(flags.get("tail")) || !Number.isSafeInteger(tail))) {
    throw new Error("--tail must be a non-negative integer");
  }
  const selected = rows.slice(Math.max(0, rows.length - tail));
  const table = [columns, ...selected];
  const widths = columns.map((_, i) => table.reduce((width, row) => Math.max(width, row[i].length), 0));
  return report(
    { file, total: rows.length, rows: selected.map(row => Object.fromEntries(columns.map((key, i) => [key, row[i]]))) },
    table.map(row => row.map((cell, i) => i === row.length - 1 ? cell : cell.padEnd(widths[i])).join("  ")).join("\n"),
  );
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error("decision_log: " + error.message);
  process.exitCode = 1;
}

