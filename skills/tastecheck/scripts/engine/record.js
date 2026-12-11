#!/usr/bin/env node
"use strict";

// The wiring snapshot, ported from unslop-anything's record.js (vendor/unslop/
// skills/unslop-anything/scripts/record.js, read-only) for the merged skill.
// The matchers, the snapshot shape and the --check contract are the upstream
// ones; what changed is naming: the record lives in this skill's own state
// directory, .tastecheck/wiring.json (the upstream .unslop-anything name is
// gone here), and the engine it reads is tastecheck's fork next to this file.
//
// The config and the project's context file are the detector's, read through
// detect.js's own loadConfig() - against the same registry the detect command
// scans with (the fork rules plus the implemented impeccable ports, loaded
// here the same way detect loads them), so a project that waived a ported rule
// id can still record. Validating against the fork rules alone would refuse
// that waiver as an unknown rule and break step 10's pre-edit snapshot for
// exactly the projects that carry one.

const fs = require("fs");
const path = require("path");
const { rules, walk, loadConfig, loadPortRules, ignoredPath, stackForFile, blankComments, blankTemplateComments } = require("./detect.js");

// The merged skill's state directory: .tastecheck/ holds the project's context
// (Task 8), its config and this wiring record.
const STATE_DIR = ".tastecheck";

const KINDS = [
  ["link", "links"],
  ["field", "fields"],
  ["handler", "handlers"],
  ["testid", "test ids"],
  ["id", "ids"],
  ["route", "routes"],
  ["file", "files"],
];

const usage = `Usage:
  tastecheck record [paths...]           record the wiring before a treatment
  tastecheck record --check [paths...]   check that nothing recorded went missing
Options:
  --file <path>   where the record lives (default ${STATE_DIR}/wiring.json)
  --json          print the result as JSON
Run it through the skill's front door: node <skill-dir>/scripts/cli.js record`;

function callee(expression) {
  const body = expression
    .trim()
    .replace(/^async\s+/, "")
    .replace(/^(?:\([^()]*\)|[A-Za-z_$][\w$]*)\s*=>\s*\{?\s*/, "")
    .replace(/^function\s*\w*\s*\([^()]*\)\s*\{\s*/, "")
    .replace(/^\{\s*/, "")
    .replace(/^(?:await|return|void)\s+/, "");
  const m = /^[!]?\s*([A-Za-z_$][\w$]*(?:\??\.[A-Za-z_$][\w$]*)*)/.exec(body);
  return m ? m[1].replace(/\?\./g, ".") : null;
}

function valueAfter(code, at) {
  const rest = code.slice(at);
  const quoted = /^\s*(["'`])([\s\S]*?)\1/.exec(rest);
  if (quoted) return quoted[2];
  if (/^\s*\{/.test(rest)) {
    const open = at + rest.indexOf("{");
    let depth = 0;
    for (let i = open; i < code.length && i < open + 4000; i++) {
      if (code[i] === "{") depth++;
      else if (code[i] === "}" && --depth === 0) return code.slice(open + 1, i);
    }
    return null;
  }
  const bare = /^\s*([A-Za-z_$][\w$.]*)/.exec(rest);
  return bare ? bare[1] : null;
}

function extract(text, file) {
  const stack = stackForFile(file);
  if (!stack) return [];
  const code = blankComments(blankTemplateComments(text, file), stack);
  const items = [];
  const starts = [0];
  for (let i = 0; i < code.length; i++) if (code[i] === "\n") starts.push(i + 1);
  const lineOf = (index) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= index) lo = mid;
      else hi = mid - 1;
    }
    return lo + 1;
  };
  const add = (kind, value, index) => {
    const v = String(value || "").trim();
    if (v && v.length <= 200 && !/\$\{|\{\{/.test(v)) items.push({ kind, value: v, line: lineOf(index) });
  };
  const each = (re, fn) => {
    const g = new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`);
    for (let m; (m = g.exec(code)); ) {
      fn(m);
      if (m[0] === "") g.lastIndex++;
    }
  };

  each(/(?<![\w:-])(?:href|to|routerLink|:href|:to|\[routerLink\])\s*=\s*\{?\s*["'`]([^"'`\s{}]+)["'`]/, (m) => add("link", m[1], m.index));
  each(/\b(?:push|replace|navigate|navigateByUrl)\(\s*\[?\s*["'`]([^"'`\s]+)["'`]/, (m) => add("link", m[1], m.index));

  each(/<(?:input|select|textarea|Input|Select|Textarea|TextField|TextInput|Checkbox|Radio|Switch)\b[^<>]*?\bname\s*=\s*\{?\s*["'`]([^"'`]+)["'`]/, (m) => add("field", m[1], m.index));
  each(/(?<![\w-])(?:formControlName|v-model(?:\.[\w]+)?|\[\(ngModel\)\]|bind:value|bind:checked)\s*=\s*\{?\s*["'`]?([\w$.[\]]+)/, (m) => add("field", m[1], m.index));
  each(/\bregister\(\s*["'`]([^"'`]+)["'`]/, (m) => add("field", m[1], m.index));

  const handlerAttr = stack === "web" ? /(?<![\w.:-])(on[A-Z]\w*|on[a-z]{4,}|@[a-z][\w.:-]*|v-on:[a-z][\w.-]*|on:[a-z][\w|]*|\([a-z][\w.]*\))\s*=\s*/ : /(?<![\w.:-])(on[A-Z]\w*|@[a-z][\w.:-]*|v-on:[a-z][\w.-]*|on:[a-z][\w|]*|\([a-z][\w.]*\))\s*=\s*/;
  if (stack === "js" || stack === "web") each(handlerAttr, (m) => {
    const value = valueAfter(code, m.index + m[0].length);
    const name = value == null ? null : callee(value);
    if (name) add("handler", `${m[1]} ${name}`, m.index);
  });
  if (stack === "swift" || stack === "kotlin" || stack === "dart") {
    each(/\b(onTapGesture|onLongPressGesture|onPressed|onTap|onLongPress|onChanged|onSubmitted|onClick|action)\b\s*[:=]?\s*(?=[{A-Za-z_(])/, (m) => {
      const value = valueAfter(code, m.index + m[0].length);
      const name = value == null ? null : callee(value.replace(/^\(\)\s*(?:=>|\{)?\s*/, ""));
      if (name && !/^(?:true|false|null|nil)$/.test(name)) add("handler", `${m[1]} ${name}`, m.index);
    });
  }

  each(/(?<![\w-])(?:data-testid|data-test-id|data-test|data-cy|testID|testId)\s*=\s*\{?\s*["'`]([^"'`]+)["'`]/, (m) => add("testid", m[1], m.index));
  each(/\b(?:accessibilityIdentifier|testTag)\(\s*"([^"]+)"/, (m) => add("testid", m[1], m.index));
  each(/\b(?:Key|ValueKey)\(\s*["']([^"']+)["']\s*\)/, (m) => add("testid", m[1], m.index));

  if (stack === "web" || stack === "js") each(/(?<![\w:.-])id\s*=\s*\{?\s*["'`]([^"'`\s{}$]+)["'`]/, (m) => add("id", m[1], m.index));

  each(/<Route\b[^<>]*?\bpath\s*=\s*\{?\s*["'`]([^"'`]*)["'`]/, (m) => add("route", m[1], m.index));
  each(/\bpath\s*:\s*["'`]([^"'`]*)["'`]/, (m) => add("route", m[1], m.index));
  each(/\bcomposable\(\s*(?:route\s*=\s*)?["']([^"']+)["']/, (m) => add("route", m[1], m.index));

  return items;
}

// The full registry the detector scans with: the fork rules plus the
// implemented impeccable ports. loadConfig validates a config's ignoreRules and
// every context waiver against it, so this is the registry the record must
// hand it - the one `detect` uses - or a project that waived a ported id cannot
// record at all. loadPortRules is detect.js's own loader (it refuses to run
// with the ports silently absent), so a ports module that is missing fails
// here exactly as it fails a scan.
async function scanRegistry() {
  const portRules = await loadPortRules();
  return portRules.length ? rules.concat(portRules) : rules;
}

async function collect(targets) {
  const cwd = process.cwd();
  const items = [];
  const files = new Set();
  const registry = await scanRegistry();
  for (const target of targets) {
    const root = path.resolve(target);
    let stat;
    try {
      stat = fs.statSync(root);
    } catch {
      throw new Error(`Cannot read ${target}`);
    }
    const config = loadConfig(stat.isDirectory() ? root : path.dirname(root), registry);
    for (const file of walk(root, {})) {
      if (ignoredPath(file, config, file)) continue;
      const rel = path.relative(cwd, file).split(path.sep).join("/") || file;
      if (files.has(rel)) continue;
      let text;
      try {
        text = fs.readFileSync(file, "utf8");
      } catch {
        continue;
      }
      files.add(rel);
      items.push({ kind: "file", value: rel, file: rel, line: 1 });
      for (const item of extract(text, file)) items.push({ ...item, file: rel });
    }
  }
  return items;
}

function tally(items) {
  const counts = new Map();
  for (const item of items) {
    const key = `${item.kind}\t${item.value}`;
    if (!counts.has(key)) counts.set(key, { kind: item.kind, value: item.value, at: [] });
    counts.get(key).at.push(`${item.file}:${item.line}`);
  }
  return counts;
}

function summary(items) {
  return KINDS.map(([kind, plural]) => `${items.filter((i) => i.kind === kind).length} ${plural}`).join(", ");
}

// main() is async for the same reason detect's is: loading the ports registry
// is a dynamic import (a CommonJS require cannot load an ESM module on Node
// 18), and the record validates the project's rules against it.
async function main(argv) {
  const args = [...argv];
  if (args.includes("--help") || args.includes("-h")) {
    console.log(usage);
    return 0;
  }
  const check = args.includes("--check");
  const json = args.includes("--json");
  let recordFile = path.join(STATE_DIR, "wiring.json");
  const fileAt = args.indexOf("--file");
  if (fileAt !== -1) {
    if (!args[fileAt + 1] || args[fileAt + 1].startsWith("--")) {
      console.error(usage);
      return 1;
    }
    recordFile = args[fileAt + 1];
    args.splice(fileAt, 2);
  }
  const unknown = args.find((a) => a.startsWith("-") && !["--check", "--json"].includes(a));
  if (unknown) {
    console.error(`Unknown option ${unknown}\n\n${usage}`);
    return 1;
  }
  const targets = args.filter((a) => !a.startsWith("-"));

  if (!check) {
    let items;
    try {
      items = await collect(targets.length ? targets : ["."]);
    } catch (e) {
      console.error(e.message);
      return 1;
    }
    const record = { version: 1, targets: targets.length ? targets : ["."], items };
    fs.mkdirSync(path.dirname(path.resolve(recordFile)), { recursive: true });
    fs.writeFileSync(recordFile, `${JSON.stringify(record, null, 2)}\n`);
    if (json) console.log(JSON.stringify({ recorded: items.length, file: recordFile }));
    else console.log(`Wiring recorded: ${summary(items)}.\nSaved to ${recordFile}. After the treatment, run it again with --check.`);
    return 0;
  }

  let record;
  try {
    record = JSON.parse(fs.readFileSync(recordFile, "utf8"));
  } catch {
    console.error(`No wiring record at ${recordFile}. Run it without --check before the first edit.`);
    return 1;
  }
  let items;
  try {
    items = await collect(targets.length ? targets : record.targets || ["."]);
  } catch (e) {
    console.error(e.message);
    return 1;
  }
  const before = tally(record.items || []);
  const after = tally(items);
  const missing = [];
  for (const [key, entry] of before) {
    const now = after.get(key)?.at.length || 0;
    if (now < entry.at.length) missing.push({ kind: entry.kind, value: entry.value, before: entry.at.length, after: now, was: entry.at });
  }
  if (json) {
    console.log(JSON.stringify({ missing }, null, 2));
    return missing.length ? 2 : 0;
  }
  const kept = KINDS.map(([kind, plural]) => {
    const total = (record.items || []).filter((i) => i.kind === kind).length;
    const lost = missing.filter((m) => m.kind === kind).reduce((n, m) => n + m.before - m.after, 0);
    return `${total - lost}/${total} ${plural}`;
  }).join(", ");
  console.log(`Wiring kept: ${kept}.`);
  if (!missing.length) return 0;
  console.log("\nMissing:");
  for (const m of missing) {
    const count = m.before > 1 ? ` (${m.before - m.after} of ${m.before})` : "";
    console.log(`  ${m.kind.padEnd(8)} ${m.value}${count}   was at ${m.was.slice(0, 3).join(", ")}${m.was.length > 3 ? ", ..." : ""}`);
  }
  console.log("\nRestore each one, or list it in the report under Ask first with the reason it went.");
  return 2;
}

module.exports = { extract, main };

if (require.main === module) {
  main(process.argv.slice(2)).then(
    (code) => { process.exitCode = code; },
    (error) => { console.error(error.message); process.exitCode = 1; },
  );
}
