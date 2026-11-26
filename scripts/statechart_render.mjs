#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

const usage = "Usage: statechart_render.mjs --input FILE.json|FILE.dot [--out CHART.mmd] [--max-states 40] [--json]\n" +
  "Reachability starts at marked initial states, or the first observed state by default. Above the limit, only observed violation paths are drawn.";

function parseDot(source) {
  // This reader covers directed node/edge statements, attributes, comments and nested groups.
  const lex = /\s+|\/\/[^\r\n]*|\/\*[\s\S]*?\*\/|#[^\r\n]*|"(?:[^"\\]|\\[\s\S])*"|->|[{}[\]=;,+:]|-?(?:\d+(?:\.\d*)?|\.\d+)|[a-z_\u0080-\uffff][\w\u0080-\uffff]*/iy;
  const tokens = [];
  while (lex.lastIndex < source.length) {
    const offset = lex.lastIndex;
    const token = lex.exec(source)?.[0];
    if (!token) throw new Error("Unsupported DOT syntax at offset " + offset);
    if (!/^(?:\s|\/\/|\/\*|#)/.test(token)) tokens.push(token);
  }
  let pos = 0;
  const next = () => tokens[pos];
  const take = token => {
    if (next()?.toLowerCase() !== token) return false;
    pos++;
    return true;
  };
  const expect = token => {
    if (next()?.toLowerCase() !== token) throw new Error("Expected DOT " + token + " before " + (next() ?? "EOF"));
    pos++;
  };
  const isId = token => Boolean(token && /^["\w.\u0080-\uffff-]/u.test(token) && token !== "->");
  function id() {
    const token = next();
    if (!isId(token)) throw new Error("Expected DOT identifier before " + (token ?? "EOF"));
    pos++;
    if (!token.startsWith('"')) return token;
    const value = token.slice(1, -1).replace(/\\(?:\r?\n|["\\nlr])/g, escape =>
      /^\\[\r\n]/.test(escape) ? "" : /[nlr]$/.test(escape) ? "\n" : escape.slice(1));
    return take("+") ? value + id() : value;
  }
  function attrs() {
    const values = new Map();
    while (take("[")) {
      while (!take("]")) {
        if (take(",") || take(";")) continue;
        const key = id().toLowerCase();
        expect("=");
        values.set(key, id());
      }
    }
    return values;
  }
  const states = new Map();
  const transitions = [];
  let tlc = false;
  const node = name => {
    if (!states.has(name)) states.set(name, { id: name });
    return states.get(name);
  };
  const flag = (values, key) => /^(?:true|1)$/i.test(values.get(key) ?? "");

  function group(edgeDefaults = new Map(), nodeDefaults = new Map()) {
    expect("{");
    while (!take("}")) {
      if (take(";") || take(",")) continue;
      if (next() === "{" || take("subgraph")) {
        const groupName = next() === "{" ? "" : id();
        if (tlc && groupName === "cluster_legend") {
          expect("{");
          for (let depth = 1; depth;) {
            if (take("{")) depth++;
            else if (take("}")) depth--;
            else if (pos < tokens.length) pos++;
            else throw new Error("Unclosed DOT legend");
          }
          continue;
        }
        group(new Map(edgeDefaults), new Map(nodeDefaults));
        continue;
      }
      const keyword = next()?.toLowerCase();
      const first = id();
      if (take("=")) { id(); continue; }
      if (["graph", "node", "edge"].includes(keyword)) {
        const values = attrs();
        if (keyword !== "graph") {
          const defaults = keyword === "edge" ? edgeDefaults : nodeDefaults;
          for (const [key, value] of values) defaults.set(key, value);
        }
        continue;
      }
      function applyDefaults(name) {
        if (states.has(name)) return states.get(name);
        const state = node(name);
        for (const key of ["initial", "terminal", "violation", "frontier"]) state[key] = flag(nodeDefaults, key);
        if (nodeDefaults.has("label")) state.label = nodeDefaults.get("label");
        return state;
      }
      const state = applyDefaults(first);
      if (take("->")) {
        const chain = [first];
        do { chain.push(applyDefaults(id()).id); } while (take("->"));
        const action = attrs().get("label") ?? edgeDefaults.get("label") ?? "";
        for (let i = 1; i < chain.length; i++) transitions.push({ from: chain[i - 1], to: chain[i], action });
      } else {
        const values = attrs();
        if (values.has("label")) state.label = values.get("label");
        for (const key of ["initial", "terminal", "violation", "frontier"]) {
          if (values.has(key)) state[key] = flag(values, key);
        }
        // TLC initial states are filled; out-of-model nodes also specify a fillcolor.
        if (tlc && !values.has("initial") && values.get("style") === "filled" && !values.has("fillcolor")) {
          state.initial = true;
        }
      }
    }
  }
  take("strict");
  expect("digraph");
  if (next() !== "{") tlc = id() === "DiskGraph";
  group();
  if (pos !== tokens.length) throw new Error("Unexpected content after DOT graph");
  return { states: [...states.values()], transitions };
}

function normalize(graph) {
  if (!Array.isArray(graph?.states) || !Array.isArray(graph.transitions)) {
    throw new Error("Expected states and transitions arrays");
  }
  const byId = new Map();
  const outgoing = new Map();
  for (const state of graph.states) {
    if (!state || typeof state.id !== "string" || !state.id.trim() || byId.has(state.id)) {
      throw new Error("State IDs must be unique non-empty strings");
    }
    if (state.label !== undefined && typeof state.label !== "string") throw new Error("Invalid state label: " + state.id);
    for (const flag of ["terminal", "violation", "initial"]) {
      if (state[flag] !== undefined && typeof state[flag] !== "boolean") throw new Error("Invalid " + flag + ": " + state.id);
    }
    byId.set(state.id, state);
    outgoing.set(state.id, []);
  }
  for (const edge of graph.transitions) {
    if (!edge || !byId.has(edge.from) || !byId.has(edge.to) || typeof edge.action !== "string") {
      throw new Error("Transition must reference observed states and contain an action string");
    }
    outgoing.get(edge.from).push(edge);
  }
  const trace = graph.counterexample ?? [];
  if (!Array.isArray(trace) || trace.some(id => !byId.has(id))) throw new Error("Invalid counterexample states");
  const traceEdges = new Set();
  for (let i = 1; i < trace.length; i++) {
    const matches = outgoing.get(trace[i - 1]).filter(edge => edge.to === trace[i]);
    if (!matches.length) throw new Error("Counterexample uses an unobserved edge: " + trace[i - 1] + " -> " + trace[i]);
    for (const edge of matches) traceEdges.add(edge);
  }
  return { byId, outgoing, trace, traceEdges };
}

function render(graph, maxStates) {
  const { byId, outgoing, trace, traceEdges } = normalize(graph);
  const { states, transitions } = graph;
  const initialStates = states.filter(state => state.initial).map(state => state.id);
  if (!initialStates.length && states.length) initialStates.push(states[0].id);
  const queue = [...initialStates];
  const predecessors = new Map(initialStates.map(id => [id, null]));
  for (let i = 0; i < queue.length; i++) {
    for (const edge of outgoing.get(queue[i])) {
      if (predecessors.has(edge.to)) continue;
      predecessors.set(edge.to, edge);
      queue.push(edge.to);
    }
  }
  const deadlockStates = states
    .filter(state => predecessors.has(state.id) && !outgoing.get(state.id).length && !state.terminal && !state.frontier)
    .map(state => state.id);
  const frontierStates = states
    .filter(state => predecessors.has(state.id) && state.frontier)
    .map(state => state.id);
  const unreachableStates = states
    .filter(state => !predecessors.has(state.id))
    .map(state => state.id);
  const violationStates = states.filter(state => state.violation).map(state => state.id);
  const limited = states.length > maxStates;
  const keep = new Set(trace);
  const keptEdges = new Set(traceEdges);
  if (limited) {
    // Include shortest observed prefixes to marked violations. An unreachable violation is shown alone.
    const expanded = new Set();
    for (const id of violationStates) {
      keep.add(id);
      for (let edge = predecessors.get(id); edge; edge = predecessors.get(edge.from)) {
        if (expanded.has(edge)) break;
        expanded.add(edge);
        keep.add(edge.from);
        keptEdges.add(edge);
      }
    }
  }
  const drawnStates = limited ? states.filter(state => keep.has(state.id)) : states;
  const drawnEdges = limited ? transitions.filter(edge => keptEdges.has(edge)) : transitions;
  const stats = {
    view: limited ? "violation-path-only" : "full",
    initialStates, states: byId.size, reachableStates: predecessors.size, edges: transitions.length,
    deadlockStates, frontierStates, unreachableStates,
    omittedStates: states.length - drawnStates.length, omittedEdges: transitions.length - drawnEdges.length,
  };
  const names = new Map(states.map(({ id }, i) => [id, "S" + i]));
  const label = value => value.replace(/[\p{Cc}\u2028\u2029]/gu, " ").replace(/["#;:%<>{}&\\]/g, ch => "#" + ch.charCodeAt(0) + ";").trim();
  const traceIds = new Set(trace);
  const lines = [
    "stateDiagram-v2",
    "    %% " + stats.view + ": reachable=" + stats.reachableStates + "/" + stats.states + ", edges=" + stats.edges,
    "    %% omitted states=" + stats.omittedStates + ", omitted edges=" + stats.omittedEdges,
    "    %% deadlocks (" + deadlockStates.length + "): " + deadlockStates.map(id => JSON.stringify(id)
      .replace(/[\u0085\u2028\u2029]/g, " ")).join(", "),
  ];
  for (const state of drawnStates) lines.push('    state "' + (label(state.label ?? state.id) || names.get(state.id)) + '" as ' + names.get(state.id));
  for (const edge of drawnEdges) {
    const action = label(edge.action);
    lines.push("    " + names.get(edge.from) + " --> " + names.get(edge.to) + (action ? " : " + action : ""));
  }
  if (drawnStates.some(state => state.violation)) lines.push("    classDef violation fill:#fecaca,stroke:#b91c1c,stroke-width:3px");
  if (drawnStates.some(state => traceIds.has(state.id) && !state.violation)) lines.push("    classDef counterexample fill:#fef3c7,stroke:#b45309,stroke-width:2px");
  for (const state of drawnStates) {
    if (state.violation || traceIds.has(state.id)) lines.push("    class " + names.get(state.id) + " " + (state.violation ? "violation" : "counterexample"));
  }
  return { ...stats, mermaid: lines.join("\n") + "\n" };
}

function main(args) {
  if (args.includes("--help") || args.includes("-h")) return console.log(usage);
  let json = false;
  const options = new Map();
  for (let i = 0; i < args.length; i++) {
    const flag = args[i];
    if (flag === "--json") json = true;
    else if (["--input", "--out", "--max-states"].includes(flag) && args[i + 1] && !args[i + 1].startsWith("--") && !options.has(flag)) {
      options.set(flag, args[++i]);
    } else throw new Error("Unknown option or missing value: " + flag);
  }
  const input = options.get("--input");
  const out = options.get("--out");
  const limit = options.get("--max-states") ?? "40";
  const maxStates = Number(limit);
  if (!input || ![".json", ".dot"].includes(path.extname(input).toLowerCase())) throw new Error("Expected --input FILE.json|FILE.dot");
  if (!/^\d+$/.test(limit) || !Number.isSafeInteger(maxStates) || maxStates < 1) throw new Error("--max-states must be a positive integer");
  const raw = fs.readFileSync(input, "utf8").replace(/^\uFEFF/, "");
  const graph = /\.dot$/i.test(input) ? parseDot(raw) : JSON.parse(raw);
  const report = render(graph, maxStates);
  if (out) {
    const current = fs.statSync(out, { throwIfNoEntry: false });
    const original = fs.statSync(input);
    if (current && current.dev === original.dev && current.ino === original.ino) throw new Error("--out must not overwrite the input");
    fs.writeFileSync(out, report.mermaid);
  }
  if (json) console.log(JSON.stringify(report, null, 2));
  else if (!out) process.stdout.write(report.mermaid);
  else {
    console.log("Wrote " + out + ": " + report.reachableStates + " reachable, " + report.edges + " edges, " +
      "deadlocks: " + (report.deadlockStates.map(id => JSON.stringify(id)).join(", ") || "none") + ", omitted " +
      report.omittedStates + " states and " + report.omittedEdges + " edges");
  }
}

try {
  main(process.argv.slice(2));
} catch (error) {
  console.error("statechart_render: " + error.message);
  process.exitCode = 1;
}

