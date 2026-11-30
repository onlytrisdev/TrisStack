#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const hook = "scripts/trisstack_hook.mjs";
const harnesses = ["antigravity", "claude-code", "cursor", "codex", "generic"];
const usage = "Usage: trisstack_doctor.mjs [--json] [--harness <" + harnesses.join("|") +
  ">] [--gemini-config-dir PATH] [--skip-live-install]";
const claudeManifestPath = ".claude-plugin/plugin.json";
const cursorManifestPath = ".cursor-plugin/plugin.json";
const cursorRulePath = "docs/harness/cursor/trisstack.mdc";
const harnessDoc = name => `docs/harness/${name}.md`;
const requiredEvents = ["SessionStart", "PreInvocation"];
const rulePath = "rules/AGENTS.md";
const maxRuleBytes = 4500;
const readText = file => fs.readFileSync(file, "utf8").replace(/^\uFEFF/, "");
const readJson = file => JSON.parse(readText(file));
const isFile = file => fs.statSync(file, { throwIfNoEntry: false })?.isFile() === true;
const sha256 = file => createHash("sha256").update(fs.readFileSync(file)).digest("hex");

function insist(condition, message) {
  if (!condition) throw new Error(message);
}

export function validatePlugin(directory) {
  const manifest = readJson(path.join(directory, "plugin.json"));
  insist(manifest?.name === "trisstack" && manifest.disabled !== true &&
    typeof manifest.description === "string" && manifest.description.trim(), "Invalid or disabled plugin.json");
  return manifest.version ?? "(no version)";
}

function validateAdapterManifest(directory, filename, extraKeys = []) {
  const file = path.join(directory, filename);
  insist(isFile(file), "Missing " + filename);
  const manifest = readJson(file);
  insist(manifest && typeof manifest === "object" && !Array.isArray(manifest), filename + ": expected a JSON object");
  const allowed = new Set(["name", "version", "description", "author", ...extraKeys]);
  const unexpected = Object.keys(manifest).filter(key => !allowed.has(key));
  insist(!unexpected.length, filename + ": forbidden keys: " + unexpected.join(", "));
  const version = readJson(path.join(directory, "plugin.json"))?.version;
  insist(typeof version === "string" && version.trim() && manifest.version === version,
    filename + ": version must match root plugin.json");
  insist(manifest.name === "trisstack", filename + ": name must be trisstack");
  insist(manifest.author?.name === "OnlyTris", filename + ": author.name must be OnlyTris");
  insist(typeof manifest.description === "string" && manifest.description.trim(),
    filename + ": description must be a non-empty string");
  return manifest;
}

export function validateClaudeManifest(directory) {
  return "version " + validateAdapterManifest(directory, claudeManifestPath).version;
}

export function validateCursorManifest(directory) {
  const manifest = validateAdapterManifest(directory, cursorManifestPath, ["rules"]);
  const rule = manifest.rules;
  insist(typeof rule === "string" && rule.trim() && !path.isAbsolute(rule) &&
    !path.win32.isAbsolute(rule) && !/^[a-z]:/i.test(rule),
    cursorManifestPath + ": rules must be a relative path");
  const resolved = path.resolve(directory, rule);
  insist(resolved === path.resolve(directory, cursorRulePath),
    cursorManifestPath + ": rules must point to " + cursorRulePath + " inside the package");
  insist(isFile(resolved), "Missing Cursor rule: " + cursorRulePath);
  const realRule = fs.realpathSync(resolved);
  const relative = path.relative(fs.realpathSync(directory), realRule);
  insist(path.extname(realRule) === ".mdc" && !path.isAbsolute(relative) &&
    relative !== ".." && !relative.startsWith(".." + path.sep),
    cursorManifestPath + ": rules must resolve to an .mdc file inside the package");
  return "version " + manifest.version + ", rule " + cursorRulePath;
}

export function validateHarnessDocs(directory) {
  const files = [harnessDoc("README"), ...harnesses.map(harnessDoc), cursorRulePath];
  const missing = files.filter(file => !isFile(path.join(directory, file)));
  insist(!missing.length, "Missing harness adapter files: " + missing.join(", "));
  return files.length + " adapter files present";
}

export function validateHooks(directory) {
  const hooks = readJson(path.join(directory, "hooks.json"));
  const config = hooks?.["trisstack-lifecycle"];
  insist(config && Object.keys(hooks).length === 1, "Expected only the trisstack-lifecycle hook group");
  insist(Object.keys(config).length === requiredEvents.length, "Expected exactly " + requiredEvents.join(", "));
  for (const event of requiredEvents) {
    const handlers = config[event];
    insist(Array.isArray(handlers) && handlers.length === 1, event + ": expected one command handler");
    const [handler] = handlers;
    insist(handler?.type === "command" && handler.command === `node ${hook} --event ${event}` &&
      !Object.hasOwn(handler, "matcher") && !Object.hasOwn(handler, "hooks"), event + ": invalid hook command");
  }
  insist(isFile(path.join(directory, hook)), "Missing " + hook);
  return requiredEvents.join(", ");
}

export function readRule(directory) {
  const file = path.join(directory, rulePath);
  const bytes = fs.statSync(file).size;
  insist(isFile(file) && bytes <= maxRuleBytes, rulePath + " must be a file of at most " + maxRuleBytes + " bytes (" + bytes + " B)");
  return { text: readText(file), bytes };
}

function prose(text, stripInline = true) {
  let fence;
  const filtered = text.split(/\r?\n/).map(line => {
    const match = /^ {0,3}([\x60~])\1{2,}/.exec(line);
    if (match && !fence) { fence = match[0].trim(); return ""; }
    if (fence) {
      if (match && match[1] === fence[0] && match[0].trim().length >= fence.length && !line.slice(match[0].length).trim()) fence = undefined;
      return "";
    }
    return line;
  }).join("\n").replace(/<!--[\s\S]*?(?:-->|$)/g, token => token.replace(/[^\n]/g, " "));
  return stripInline ? filtered.replace(/(?<!\x60)(\x60+)(?!\x60)[\s\S]*?(?<!\x60)\1(?!\x60)/g,
    token => token.replace(/[^\n]/g, " ")) : filtered;
}

function headingIds(text) {
  const ids = new Set();
  const counts = new Map();
  const lines = prose(text, false).split("\n");
  for (let i = 0; i < lines.length; i++) {
    const heading = /^ {0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(lines[i])?.[1]
      ?? (/^ {0,3}(?:=+|-+)\s*$/.test(lines[i + 1] ?? "") ? lines[i].trim() : "");
    if (!heading) continue;
    const slug = heading.toLowerCase().trim().replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
      .replace(/[^\p{L}\p{N}\p{M}_ -]/gu, "").replace(/ /g, "-");
    const count = counts.get(slug) ?? 0;
    ids.add(slug + (count ? "-" + count : ""));
    counts.set(slug, count + 1);
  }
  for (const [, id] of text.matchAll(/<[a-z][\w-]*\s+[^>]*?\b(?:id|name)=["']([^"']+)["']/gi)) ids.add(id);
  return ids;
}

export function brokenLinks(text, file, exists = fs.existsSync, load = readText) {
  const clean = prose(text);
  const inline = /(?<!\\)\]\(\s*(?:<([^>\n]+)>|((?:\\[^\n]|\((?:\\[^\n]|[^()\s])*\)|[^\s()])+))(?:\s+(?:"[^"]*"|'[^']*'|\([^)]*\)))?\s*\)/g;
  const reference = /^ {0,3}\[[^\]\n]+\]:[ \t]*(?:\n[ \t]*)?(?:<([^>\n]+)>|((?:\\[^\n]|\((?:\\[^\n]|[^()\s])*\)|[^\s()])+))/gm;
  const errors = [];
  const anchors = new Map();
  let links = 0;
  for (const match of [...clean.matchAll(inline), ...clean.matchAll(reference)].sort((a, b) => a.index - b.index)) {
    const dest = (match[1] ?? match[2]).replace(/\\([!-/:-@[-\x60{-~])/g, "$1");
    if (/^(?:[a-z][a-z\d+.-]*:|\/)/i.test(dest)) continue;
    links++;
    try {
      const [targetPath, fragment] = dest.split(/#(.*)/s);
      const pathname = decodeURIComponent(targetPath.split("?")[0]);
      const resolved = pathname ? path.resolve(path.dirname(file), pathname) : file;
      if (!exists(resolved)) throw new Error("target does not exist");
      if (fragment && /\.md$/i.test(resolved)) {
        if (!anchors.has(resolved)) anchors.set(resolved, headingIds(resolved === file ? text : load(resolved)));
        if (!anchors.get(resolved).has(decodeURIComponent(fragment))) throw new Error("anchor does not exist");
      }
    } catch (error) {
      const line = clean.slice(0, match.index).split("\n").length;
      errors.push(file + ":" + line + ": " + dest + " (" + error.message + ")");
    }
  }
  return { links, errors };
}

function call(command, args, options = {}) {
  return spawnSync(command, args, {
    cwd: root, encoding: "utf8", timeout: 8000, windowsHide: true, maxBuffer: 16 * 1024 * 1024, ...options,
  });
}

function probe(commands, args, accepts = () => true) {
  for (const exe of commands) {
    const run = call(exe, args);
    if (run.status !== 0) continue;
    const version = run.stdout.trim() || run.stderr.trim();
    if (accepts(version)) return { exe, version };
  }
  return null;
}

function frontmatter(file, expectedName = null, requireDisableModelInvocation = false) {
  const body = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?=\r?\n|$)/.exec(readText(file))?.[1];
  if (!body) return false;
  const fields = new Map();
  for (const raw of body.split(/\r?\n/)) {
    const line = raw.trimEnd();
    if (!line.trim() || /^\s*#/.test(line)) continue;
    const match = /^([A-Za-z0-9_-]+):[ \t]*(.*)$/.exec(line);
    if (!match || fields.has(match[1])) return false;
    fields.set(match[1], match[2].trim());
  }
  const unquote = val => {
    if (!val || /^(?:null|~|""|''|\[\s*\]|\{\s*\}|#.*)$/i.test(val)) return "";
    if (val.startsWith('"') || val.endsWith('"')) {
      if (!(val.length >= 2 && val.startsWith('"') && val.endsWith('"'))) return "";
      return val.slice(1, -1).trim();
    }
    if (val.startsWith("'") || val.endsWith("'")) {
      if (!(val.length >= 2 && val.startsWith("'") && val.endsWith("'"))) return "";
      return val.slice(1, -1).trim();
    }
    return val;
  };
  const name = unquote(fields.get("name"));
  const desc = unquote(fields.get("description"));
  if (!name || !desc) return false;
  if (expectedName && name !== expectedName) return false;
  if (requireDisableModelInvocation && fields.get("disable-model-invocation") !== "true") return false;
  return true;
}

function walkMarkdown(directory) {
  const files = [];
  const skipped = new Set([".git", "node_modules", "__pycache__"]);
  function visit(dir) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory() && !skipped.has(entry.name)) visit(file);
      if (entry.isFile() && /\.md$/i.test(entry.name)) files.push(path.relative(directory, file));
    }
  }
  visit(directory);
  return files.sort();
}

function markdown() {
  const top = call("git", ["rev-parse", "--show-toplevel"]);
  let files;
  let scope = "filesystem (no checkout metadata)";
  if (top.status === 0 && fs.realpathSync(top.stdout.replace(/\r?\n$/, "")) === fs.realpathSync(root)) {
    const result = call("git", ["ls-files", "--cached", "--others", "--exclude-standard", "-z"]);
    insist(result.status === 0, "Unable to enumerate Git Markdown: " + (result.error?.message ?? result.stderr.trim()));
    files = [...new Set(result.stdout.split("\0"))].filter(file => /\.md$/i.test(file)).sort();
    scope = "git working tree (tracked + untracked non-ignored)";
  } else files = walkMarkdown(root);
  let count = 0;
  const failures = [];
  for (const filename of files) {
    const file = path.join(root, filename);
    if (!isFile(file)) { failures.push(filename + ": missing Markdown file"); continue; }
    const report = brokenLinks(readText(file), file);
    count += report.links;
    failures.push(...report.errors);
  }
  insist(files.length > 0 && !failures.length, scope + ": " + (failures.join("\n") || "no Markdown files"));
  return files.length + " files, " + count + " relative links, 0 broken (" + scope + ")";
}

function hookSmoke(check) {
  const artifact = fs.mkdtempSync(path.join(os.tmpdir(), "trisstack-doctor-"));
  const state = path.join(artifact, "tris-state.md");
  const generated = path.join(artifact, ".system_generated");
  const logs = path.join(generated, "logs");
  const transcript = path.join(logs, "transcript.jsonl");
  try {
    fs.mkdirSync(logs, { recursive: true });
    const writeTranscript = (...records) =>
      fs.writeFileSync(transcript, records.map(record => JSON.stringify(record)).join("\n") + "\n");
    const run = (event, payload) => {
      const result = call(process.execPath, [path.join(root, hook), "--event", event], {
        env: { ...process.env, PLUGIN_ROOT: root, PLUGIN_DATA: artifact },
        input: JSON.stringify({ artifactDirectoryPath: artifact, ...payload }),
      });
      insist(result.status === 0, result.error?.message ?? (result.stderr.trim() || "Hook exited " + result.status));
      insist(!result.stderr.trim(), "Unexpected hook stderr: " + result.stderr.trim());
      const answer = JSON.parse(result.stdout);
      insist(answer && typeof answer === "object" && !Array.isArray(answer), "Expected a hook response object");
      return answer;
    };
    const idle = response => Object.keys(response).length === 0;
    const anchor = (response, expected) => response.injectSteps?.some(step => step.systemMessage?.systemMessage?.includes(expected));
    const prompt = { lastUserInput: "Hello" };
    const mode = { lastUserInput: "<USER_REQUEST> /tris-mode inspect fixture </USER_REQUEST>" };
    const help = { lastUserInput: "/tris-help /tris-mode inspect fixture" };
    const runtime = "[TRISSTACK RUNTIME ANCHOR v1 - Compactions: 1]";
    const userMode = { type: "USER_INPUT", content: mode.lastUserInput };
    const turn = (...tool_calls) => ({ type: "PLANNER_RESPONSE", tool_calls });
    const poll = turn({ name: "read_board" });
    const test = (label, event, payload, expected) => check(label, () => {
      const response = run(event, payload);
      insist(expected(response), "Unexpected hook response: " + JSON.stringify(response));
      return "observed expected " + event + " response from local hook subprocess";
    });
    test("SessionStart plain", "SessionStart", prompt, idle);
    test("SessionStart anchor", "SessionStart", mode, response => anchor(response, "[TRISSTACK SESSION ANCHOR v1]"));
    test("SessionStart /tris-help", "SessionStart", help, idle);
    test("PreInvocation plain", "PreInvocation", prompt, idle);
    test("PreInvocation prose mention", "PreInvocation", { lastUserInput: "Explain /tris-mode please" }, idle);
    test("PreInvocation /tris-mode", "PreInvocation", mode, response =>
      anchor(response, "[TRISSTACK RUNTIME ANCHOR v1 - Compactions: 0]"));
    fs.writeFileSync(state, "## Verification Predicate\nLive receipt fixture\n");
    test("SessionStart live state", "SessionStart", prompt, response => anchor(response, "[TRISSTACK SESSION ANCHOR v1]"));
    test("SessionStart /tris-help with live state", "SessionStart", help, idle);
    const read = target => ({ name: "read_file", args: { Path: target } });
    const history = [userMode, turn(read("skills/tris-mode/playbooks/investigation.md"),
      read("skills/principle-design-data-shape-first/SKILL.md")), { type: "CHECKPOINT" }];
    writeTranscript(...history, poll, poll);
    test("PreInvocation /tris-help isolation", "PreInvocation", help, response =>
      response.injectSteps?.length === 1 && anchor(response, "[TRISSTACK HELP ANCHOR v1]") &&
      !/Live receipt fixture|RUNTIME ANCHOR|PRE-WORK GATE|ANTI-POLLING/.test(response.injectSteps[0].systemMessage.systemMessage));
    test("PreInvocation post-compaction restore", "PreInvocation", { conversationId: "../invalid" }, response =>
      anchor(response, runtime) && anchor(response, "Live receipt fixture") &&
      anchor(response, "# Investigation Playbook") && anchor(response, "principle-design-data-shape-first"));
    const injected = { type: "SYSTEM_MESSAGE", content: runtime };
    writeTranscript(...history, injected);
    test("PreInvocation compaction dedup", "PreInvocation", {}, idle);
    writeTranscript(...history, injected, poll, poll);
    test("PreInvocation consecutive polling", "PreInvocation", {}, response =>
      anchor(response, "ANTI-POLLING") && !anchor(response, runtime));
    writeTranscript(...history, injected, poll, turn(), poll);
    test("PreInvocation polling reset", "PreInvocation", {}, idle);
  } finally {
    if (fs.existsSync(state)) fs.unlinkSync(state);
    if (fs.existsSync(transcript)) fs.unlinkSync(transcript);
    if (fs.existsSync(logs)) fs.rmdirSync(logs);
    if (fs.existsSync(generated)) fs.rmdirSync(generated);
    fs.rmdirSync(artifact);
  }
}

function main(args) {
  if (args.includes("--help") || args.includes("-h")) return console.log(usage);
  let harness = "antigravity";
  let config = path.join(os.homedir(), ".gemini", "config");
  let skip = false;
  let json = false;
  for (let i = 0; i < args.length; i++) {
    if (args[i] === "--json") json = true;
    else if (args[i] === "--skip-live-install") skip = true;
    else if (args[i] === "--gemini-config-dir" && args[i + 1] && !args[i + 1].startsWith("--")) config = path.resolve(args[++i]);
    else if (args[i] === "--harness" && args[i + 1] && !args[i + 1].startsWith("--")) {
      harness = args[++i];
      insist(harnesses.includes(harness), "Unknown harness: " + harness + "\n" + usage);
    } else throw new Error("Unknown option or missing value: " + args[i] + "\n" + usage);
  }
  const checks = [];
  const add = (name, status, detail) => checks.push({ name, status, detail });
  function check(name, run) {
    try { add(name, "pass", run()); return true; }
    catch (error) { add(name, "fail", error.message); return false; }
  }
  check("Node.js >= 18", () => {
    insist(Number(process.versions.node.split(".")[0]) >= 18, "Found " + process.version);
    return process.version;
  });
  const git = probe(["git"], ["--version"]);
  const gitExecPath = git && process.platform === "win32" ? call("git", ["--exec-path"]).stdout?.trim() : "";
  const bashBins = ["bash"];
  if (gitExecPath) bashBins.unshift(path.resolve(gitExecPath, "../../../bin/bash.exe"));
  const bash = probe(bashBins, ["--version"]);
  const powershell = probe(["pwsh", "powershell"], ["-NoProfile", "-NonInteractive", "-Command", "$PSVersionTable.PSVersion.ToString()"]);
  add("Git", git ? "pass" : "fail", git?.version ?? "not available");
  add("Bash", bash ? "pass" : "warn", bash?.version.split(/\r?\n/)[0] ?? "not available");
  add("PowerShell", powershell ? "pass" : "warn", powershell?.version ?? "not available");
  add("Installer shell", bash || powershell ? "pass" : "fail", bash || powershell ? "at least one shell works" : "neither shell works");

  const sdk = (name, found, absent) => add(name, found ? "installed" : "absent", found?.version ?? absent ?? "not found or not runnable");
  sdk("Python SDK", probe(["python3", "python"], ["--version"]) ?? (process.platform === "win32" ? probe(["py"], ["-3", "--version"]) : null));
  sdk("Node SDK", { version: process.version });
  sdk("PHP SDK", probe(["php"], ["--version"]));
  const java = probe(["javac"], ["-version"]);
  sdk("Java SDK", java, !java && probe(["java"], ["-version"]) ? "Java runtime found; javac not available" : null);
  sdk("Go SDK", probe(["go"], ["version"]));
  const dotnet = probe(["dotnet"], ["--list-sdks"], output => /^\d+\.\d+\.\d+/m.test(output));
  sdk(".NET SDK", dotnet, !dotnet && probe(["dotnet"], ["--list-runtimes"], Boolean) ? "Runtimes found; no .NET SDK listed" : null);

  check("plugin.json", () => "version " + validatePlugin(root));
  const claudeManifestOk = check(claudeManifestPath, () => validateClaudeManifest(root));
  const cursorManifestOk = check(cursorManifestPath, () => validateCursorManifest(root));
  check("Harness adapter files", () => validateHarnessDocs(root));
  check("hooks.json", () => validateHooks(root));
  check(rulePath, () => readRule(root).bytes + " B / " + maxRuleBytes + " B");
  const skillDir = path.join(root, "skills");
  const agentDir = path.join(root, "agents");
  const skillFiles = fs.existsSync(skillDir) ? fs.readdirSync(skillDir, { withFileTypes: true })
    .filter(entry => entry.isDirectory()).map(entry => path.join("skills", entry.name, "SKILL.md"))
    .filter(file => isFile(path.join(root, file))).sort() : [];
  const agentFiles = fs.existsSync(agentDir) ? fs.readdirSync(agentDir)
    .filter(name => /\.md$/i.test(name)).map(name => path.join("agents", name)).sort() : [];
  const playbookDir = path.join(root, "skills", "tris-mode", "playbooks");
  const playbookFiles = fs.existsSync(playbookDir) ? fs.readdirSync(playbookDir)
    .filter(name => /\.md$/i.test(name)).map(name => path.join("skills", "tris-mode", "playbooks", name)).sort() : [];
  check("Skill and agent frontmatter", () => {
    insist(skillFiles.length === 59 && agentFiles.length === 3 && playbookFiles.length === 32,
      `Expected 59 skills, 3 agents, 32 playbooks (found ${skillFiles.length}/${agentFiles.length}/${playbookFiles.length})`);
    const badSkills = skillFiles.filter(file => {
      const slug = path.basename(path.dirname(file));
      return !frontmatter(path.join(root, file), slug, slug !== "tris-help");
    });
    const badAgents = agentFiles.filter(file => !frontmatter(path.join(root, file), path.basename(file, ".md"), false));
    const bad = [...badSkills, ...badAgents];
    insist(!bad.length, "Missing or invalid frontmatter: " + bad.join(", "));
    return skillFiles.length + " skills, " + agentFiles.length + " agents, " + playbookFiles.length + " playbooks";
  });
  check("Skill byte budgets", () => {
    insist(skillFiles.length, "No skills found");
    const bytes = skillFiles.map(file => [file, fs.statSync(path.join(root, file)).size]);
    const large = bytes.filter(([, size]) => size > 12 * 1024);
    insist(!large.length, large.map(([file, size]) => file + ": " + size + " B").join(", "));
    return "maximum " + Math.max(...bytes.map(([, size]) => size)) + " B / 12 KiB";
  });
  check("Source Markdown links", markdown);
  try { hookSmoke(check); }
  catch (error) { add("Hook smoke setup/cleanup", "fail", error.message); }
  if (harness !== "antigravity") {
    add("Antigravity live mirror", "skip", "N/A for --harness " + harness);
    check("Harness adapter (" + harness + ")", () => {
      const doc = harnessDoc(harness);
      insist(isFile(path.join(root, doc)), "Missing " + doc);
      if (harness === "claude-code") insist(claudeManifestOk, "See " + claudeManifestPath + " check");
      if (harness === "cursor") insist(cursorManifestOk, "See " + cursorManifestPath + " check (includes the rule)");
      return "static package contract OK; live host registration unverified by local CLI";
    });
  } else if (skip) add("Installed Mirror", "skip", "--skip-live-install");
  else {
    const plugin = path.join(config, "plugins", "trisstack");
    check("Installed plugin directory", () => {
      insist(fs.statSync(plugin).isDirectory(), "Not a directory: " + plugin);
      if (fs.lstatSync(plugin).isSymbolicLink()) {
        add("Install type", "warn", process.platform === "win32"
          ? "NTFS junction or symbolic link detected; use Mirror for language-server discovery"
          : "Symbolic link, not a Mirror");
      }
      return plugin;
    });
    check("Installed plugin parity (SHA-256)", () => {
      if (fs.realpathSync(root) === fs.realpathSync(plugin)) {
        return "self-check (source and installed path are identical)";
      }
      const runtimeRoots = ["plugin.json", "hooks.json", ".claude-plugin", ".cursor-plugin", "README.md",
        "CHANGELOG.md", "CONTRIBUTING.md", "SECURITY.md", "LICENSE", "rules", "agents", "skills", "docs", "scripts"];
      const excludedScripts = new Set(["audit_trisstack.py", "codex_critique.py", "trisstack_slug.py"]);
      const expected = [];
      const walk = dir => {
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name === "__pycache__" || entry.name.endsWith(".pyc")) continue;
          const full = path.join(dir, entry.name);
          const rel = path.relative(root, full);
          if (entry.isDirectory()) walk(full);
          else if (!(rel.startsWith("scripts" + path.sep) && excludedScripts.has(entry.name))) expected.push(rel);
        }
      };
      for (const item of runtimeRoots) {
        const full = path.join(root, item);
        if (!fs.existsSync(full)) continue;
        if (fs.statSync(full).isDirectory()) walk(full);
        else expected.push(item);
      }
      const expectedSet = new Set(expected.map(rel => rel.replaceAll("\\", "/")));
      const mismatches = [];
      for (const rel of expected) {
        const dst = path.join(plugin, rel);
        if (!isFile(dst)) { mismatches.push("missing: " + rel.replaceAll("\\", "/")); continue; }
        if (sha256(path.join(root, rel)) !== sha256(dst)) mismatches.push("differs: " + rel.replaceAll("\\", "/"));
      }
      const walkInstalled = dir => {
        if (!fs.existsSync(dir)) return;
        for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
          if (entry.name === ".git" || entry.name === "__pycache__" || entry.name.endsWith(".pyc")) continue;
          const full = path.join(dir, entry.name);
          const rel = path.relative(plugin, full).replaceAll("\\", "/");
          if (entry.isDirectory()) walkInstalled(full);
          else if (!expectedSet.has(rel)) mismatches.push("extra: " + rel);
        }
      };
      for (const item of runtimeRoots) {
        const full = path.join(plugin, item);
        if (fs.existsSync(full) && fs.statSync(full).isDirectory()) walkInstalled(full);
      }
      insist(!mismatches.length, mismatches.slice(0, 10).join("; "));
      return expected.length + "/" + expected.length + " runtime files matched two-way (hook " + sha256(path.join(plugin, hook)).slice(0, 12) + ")";
    });
    check("Installed plugin rule links", () => {
      const file = path.join(plugin, "rules", "AGENTS.md");
      const { links, errors } = brokenLinks(readText(file), file);
      insist(!errors.length, errors.join("\n"));
      return links + " relative links, 0 broken";
    });
    const legacyGlobalRule = path.join(config, "rules", "trisstack_antigravity.md");
    if (isFile(legacyGlobalRule)) {
      check("Optional global rule links", () => {
        const { links, errors } = brokenLinks(readText(legacyGlobalRule), legacyGlobalRule);
        insist(!errors.length, errors.join("\n"));
        return links + " relative links, 0 broken";
      });
    }
  }
  const ok = !checks.some(entry => entry.status === "fail");
  if (json) console.log(JSON.stringify({ ok, harness, source: root, geminiConfigDir: config, checks }, null, 2));
  else for (const { name, status, detail } of checks) console.log("[" + status.toUpperCase() + "] " + name + ": " + detail);
  if (!ok) process.exitCode = 1;
}

if (process.argv[1] && fs.existsSync(process.argv[1]) &&
    fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  try { main(process.argv.slice(2)); }
  catch (error) {
    console.error("trisstack_doctor: " + error.message);
    process.exitCode = 1;
  }
}

