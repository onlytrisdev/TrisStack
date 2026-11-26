#!/usr/bin/env node
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const hookPath = fileURLToPath(import.meta.url);
const SESSION = "[TRISSTACK SESSION ANCHOR v1]";
const HELP = "[TRISSTACK HELP ANCHOR v1]";
const RUNTIME = /^\[TRISSTACK RUNTIME ANCHOR v1 - Compactions: (\d+)\](?:\r?\n|$)/;
const TRANSCRIPT_BYTES = 2 * 1024 * 1024;
const STATE_CHARS = 6000;
const LOG_PATH = path.join(".system_generated", "logs", "transcript.jsonl");

const toPosix = value => value.replaceAll("\\", "/");
const text = value => typeof value === "string" ? value : "";
const isFile = file => Boolean(file && fs.lstatSync(file, { throwIfNoEntry: false })?.isFile());

function userRequest(input) {
  const request = text(input).trim();
  return /^<USER_REQUEST>/i.test(request)
    ? request.replace(/^<USER_REQUEST>/i, "").replace(/<\/USER_REQUEST>$/i, "").trim()
    : request;
}

function command(request) {
  return /^\/(tris-mode|tris-help)(?=$|[\s.,!?])/i.exec(request)?.[1].toLowerCase();
}

function locations(payload) {
  const id = text(payload.conversationId).trim();
  const brain = /^[A-Za-z0-9_-]+$/.test(id)
    ? path.join(os.homedir(), ".gemini", "antigravity", "brain", id)
    : "";
  const artifact = text(payload.artifactDirectoryPath).trim();
  return { artifact: artifact ? path.resolve(artifact) : "", brain };
}

function transcriptLocation(payload, { artifact, brain }) {
  const explicit = text(payload.transcriptPath).trim();
  const candidates = [explicit, artifact && path.join(artifact, LOG_PATH), brain && path.join(brain, LOG_PATH)];
  return candidates.find(file => file && fs.existsSync(file)) || explicit;
}

function diagnostic(context, error) {
  // Never print exception messages: they can contain paths, inputs, or control characters.
  const code = text(error?.code);
  const label = /^(?:E[A-Z0-9_]{1,40}|ERR_[A-Z0-9_]{1,40})$/.test(code) ? code : "error";
  process.stderr.write("[trisstack_hook] " + context + ": " + label + "\n");
}

function withFile(file, read) {
  const linkStat = fs.lstatSync(file);
  if (!linkStat.isFile()) throw new Error("Expected a regular non-symlink file");
  const fd = fs.openSync(file, "r");
  try {
    const stat = fs.fstatSync(fd);
    if (!stat.isFile()) throw new Error("Expected a regular file");
    return read(fd, stat.size);
  } finally {
    fs.closeSync(fd);
  }
}

function readBytes(fd, size, start) {
  const data = Buffer.allocUnsafe(size);
  let offset = 0;
  while (offset < size) {
    const count = fs.readSync(fd, data, offset, size - offset, start + offset);
    if (!count) break;
    offset += count;
  }
  return data.subarray(0, offset);
}

function readTranscriptTail(file) {
  return withFile(file, (fd, size) => {
    if (size <= TRANSCRIPT_BYTES) return readBytes(fd, size, 0).toString("utf8");

    // Keep the first record if the tail starts exactly at a newline boundary.
    const data = readBytes(fd, TRANSCRIPT_BYTES + 1, size - TRANSCRIPT_BYTES - 1);
    const boundary = data.indexOf(0x0a);
    return boundary === -1 ? "" : data.toString("utf8", boundary + 1);
  });
}

function decodeJson(raw) {
  try { return JSON.parse(raw); }
  catch { return null; }
}

function stringArgument(value) {
  if (typeof value !== "string") return "";
  const trimmed = value.trim();
  return trimmed.startsWith('"') ? text(decodeJson(trimmed)) : trimmed;
}

function isPoll(call) {
  if (call?.name === "read_board") return true;
  if (call?.name !== "manage_subagents" && call?.name !== "manage_task") return false;
  const action = stringArgument(call.args?.Action ?? call.args?.action).trim().toLowerCase();
  return action === "list" || action === "status";
}

function rememberRead(state, call) {
  if (call?.name !== "read_file" && call?.name !== "view_file") return;
  const args = call.args;
  const target = toPosix(stringArgument(args?.Path || args?.path || args?.file_path ||
    args?.TargetFile || args?.AbsolutePath));
  const playbook = /(?:^|\/)skills\/tris-mode\/playbooks\/([a-z0-9-]+)\.md$/i.exec(target);
  const principle = /(?:^|\/)skills\/(principle-[a-z0-9-]+)\/SKILL\.md$/i.exec(target);
  const reads = playbook ? state.playbooks : state.principles;
  const name = (playbook || principle)?.[1].toLowerCase();
  if (!name) return;
  reads.delete(name);
  reads.set(name, state.checkpointCount);
}

function parseTranscript(transcriptPath) {
  const state = {
    modeActive: false,
    lastRequest: "",
    checkpointCount: 0,
    anchored: false,
    consecutivePolls: 0,
    playbooks: new Map(),
    principles: new Map(),
  };
  if (!transcriptPath) return state;

  let raw;
  try {
    raw = readTranscriptTail(transcriptPath);
  } catch (error) {
    diagnostic("transcript_read_error", error);
    return state;
  }

  for (const line of raw.split("\n")) {
    const record = decodeJson(line.trim());
    if (!record) continue;
    const { type, content } = record;
    if (type === "CHECKPOINT" || (type === "SYSTEM_MESSAGE" &&
        text(content).trimStart().startsWith("# Resuming from a compaction"))) {
      state.checkpointCount += 1;
      state.anchored = false;
    } else if (type === "SYSTEM_MESSAGE" || type === "EPHEMERAL_MESSAGE") {
      const marker = RUNTIME.exec(text(content).trimStart());
      if (marker) {
        const count = Number(marker[1]);
        if (!Number.isSafeInteger(count)) continue;
        // A retained anchor can carry the count after older checkpoints roll out of the tail.
        state.checkpointCount = Math.max(state.checkpointCount, count);
        state.modeActive = true;
        state.anchored = true;
      }
    } else if (type === "USER_INPUT") {
      state.lastRequest = userRequest(content);
      if (command(state.lastRequest) === "tris-mode") state.modeActive = true;
      state.consecutivePolls = 0;
    } else if (type === "PLANNER_RESPONSE") {
      const calls = Array.isArray(record.tool_calls) ? record.tool_calls : [];
      state.consecutivePolls = calls.length && calls.every(isPoll) ? state.consecutivePolls + 1 : 0;
      for (const call of calls) rememberRead(state, call);
    }
  }
  return state;
}

function clip(body, limit, file) {
  if (body.length <= limit) return body;
  let end = limit;
  if (/[\uD800-\uDBFF]/.test(body[end - 1])) end -= 1;
  return body.slice(0, end) + "\n[Truncated; read " + toPosix(file) + " for the rest.]";
}

function restoreSnippets(reads, checkpoint, maxFiles, maxChars, filename) {
  const blocks = [];
  for (const [name, lastRead] of [...reads].reverse()) {
    if (lastRead >= checkpoint) continue;
    const file = filename(name);
    if (!isFile(file)) continue;
    const body = fs.readFileSync(file, "utf8").replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/, "").trim();
    if (!body) continue;
    blocks.push("### " + name + "\nSource: " + toPosix(file) + "\n" + clip(body, maxChars, file));
    if (blocks.length === maxFiles) break;
  }
  return blocks.join("\n\n");
}

function stateSnapshot(file) {
  return withFile(file, (fd, size) => {
    const bytes = readBytes(fd, Math.min(size, STATE_CHARS * 4 + 4), 0);
    const body = bytes.toString("utf8").trim();
    const snapshot = clip(body, STATE_CHARS, file);
    return bytes.length < size && body.length <= STATE_CHARS
      ? snapshot + "\n[Snapshot limited; read the live state file.]"
      : snapshot;
  });
}

function inject(systemMessage, event, extra = {}) {
  const metadata = { source: "trisstack-hook", event, ...extra };
  return { injectSteps: [{ systemMessage: { systemMessage, metadata } }] };
}

function preWork(root, statePath) {
  const modeDir = toPosix(root) + "/skills/tris-mode";
  return [
    "PRE-WORK GATE: Before editing or dispatching, read " + modeDir + "/SKILL.md and " +
      modeDir + "/worker.md, then the matching playbook and invoked principles.",
    "Choose Lite or Strict by risk, not diff size. Lite can skip state. Strict requires the eight-section " +
      toPosix(statePath || "<artifactDir>/tris-state.md") + " before editing or dispatching.",
  ].join("\n");
}

function handleSessionStart(payload, pluginRoot, statePath = "") {
  const trigger = command(userRequest(payload.lastUserInput));
  if (trigger === "tris-help" || (trigger !== "tris-mode" && !isFile(statePath))) return {};
  return inject(SESSION + "\n" + preWork(pluginRoot, statePath), "SessionStart");
}

function handlePreInvocation(payload, pluginRoot, statePath = "", parsed = parseTranscript("")) {
  const current = userRequest(payload.lastUserInput);
  const trigger = command(current || parsed.lastRequest);
  const event = "PreInvocation";
  if (trigger === "tris-help") {
    return inject(HELP + "\nRead " + toPosix(pluginRoot) +
      "/skills/tris-help/SKILL.md and recommend a playbook and principles. Read-only: no edits, state, or workers.",
    event, { mode: "help" });
  }

  const hasState = isFile(statePath);
  if (trigger !== "tris-mode" && !parsed.modeActive && !hasState) return {};

  const newRequest = current && parsed.lastRequest && current !== parsed.lastRequest;
  const polls = newRequest ? 0 : parsed.consecutivePolls;
  const alert = polls >= 2
    ? "ANTI-POLLING: " + polls + " consecutive subagent, task, or board polls. Wait for Reactive Wakeup instead."
    : "";
  const compactions = parsed.checkpointCount;
  if (parsed.anchored) {
    return alert ? inject(alert, event, { compactions, fastPathAlert: true }) : {};
  }

  const sections = [
    "[TRISSTACK RUNTIME ANCHOR v1 - Compactions: " + compactions + "]",
    preWork(pluginRoot, statePath),
  ];
  if (alert) sections.push(alert);
  if (hasState) sections.push("SESSION STATE (" + toPosix(statePath) + "):\n" + stateSnapshot(statePath));
  if (compactions > 0) {
    const skills = path.join(pluginRoot, "skills");
    const playbooks = restoreSnippets(parsed.playbooks, compactions, 2, 4800,
      name => path.join(skills, "tris-mode", "playbooks", name + ".md"));
    const principles = restoreSnippets(parsed.principles, compactions, 6, 900,
      name => path.join(skills, name, "SKILL.md"));
    if (playbooks) sections.push("POST-COMPACTION RESTORED PLAYBOOKS:\n" + playbooks);
    if (principles) sections.push("POST-COMPACTION RESTORED PRINCIPLES:\n" + principles);
  }

  return inject(sections.join("\n\n"), event, { compactions });
}

function eventName(argv, payload) {
  for (const [i, arg] of argv.entries()) {
    if (arg === "--event") return argv[i + 1];
    if (arg.startsWith("--event=")) return arg.slice("--event=".length);
  }
  return text(payload.hookEventName) || "PreInvocation";
}

function main() {
  const payload = JSON.parse(fs.readFileSync(0, "utf8").trim() || "{}");
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) throw new Error("Invalid payload");
  const event = eventName(process.argv.slice(2), payload);
  const root = path.resolve(process.env.PLUGIN_ROOT?.trim() || path.join(path.dirname(hookPath), ".."));
  if (command(userRequest(payload.lastUserInput)) === "tris-help") {
    return event === "PreInvocation" ? handlePreInvocation(payload, root) : {};
  }

  const dirs = locations(payload);
  const stateDir = dirs.artifact || dirs.brain;
  const statePath = stateDir ? path.join(stateDir, "tris-state.md") : "";
  if (event === "SessionStart") return handleSessionStart(payload, root, statePath);
  if (event !== "PreInvocation") return {};
  return handlePreInvocation(payload, root, statePath, parseTranscript(transcriptLocation(payload, dirs)));
}

export { parseTranscript, handleSessionStart, handlePreInvocation };

function isMain() {
  try {
    return Boolean(process.argv[1]) && fs.realpathSync.native(process.argv[1]) === fs.realpathSync.native(hookPath);
  } catch {
    return false;
  }
}

if (isMain()) {
  let result = {};
  try {
    result = main();
  } catch (error) {
    diagnostic("unexpected_error", error);
  }
  process.stdout.write(JSON.stringify(result) + "\n");
}
