#!/usr/bin/env node
"use strict";

// The edit hook, ported from unslop-anything's hook.js (vendor/unslop/skills/
// unslop-anything/scripts/hook.js, read-only) for the merged skill. A host
// (Claude Code's PostToolUse) pipes the edit it just made in as JSON on stdin;
// this runs the detector on the edited file and hands the findings back as
// additional context before the agent calls the work done. It reads the file
// the host names and writes to stdout: it never edits project files, never
// touches the network and never sees a secret.
//
// What changed from upstream is naming only: the project marker is this
// skill's own state directory, .tastecheck/, and the entry it runs is the
// merged skill's CLI (Task 11), so the hook scans with the full registry -
// the fork rules and the implemented impeccable ports alike, because the CLI
// loads the ports before it scans. That entry is named once, here, so the
// front door is the single place to re-point if it moves. The scan is
// awaited, since loading the ports is an async import in a CommonJS codebase
// (Node 18 has no synchronous ESM load); the invocation style is otherwise
// upstream's: in-process, no shelling out, no network.

const fs = require("fs");
const path = require("path");

const ENGINE = path.join(__dirname, "cli.js");
const PROJECT_DIR = ".tastecheck";

function finish(output) {
  if (output) process.stdout.write(JSON.stringify(output));
  process.exit(0);
}

function inTastecheckProject(file) {
  let dir = path.dirname(path.resolve(file));
  for (;;) {
    try {
      if (fs.statSync(path.join(dir, PROJECT_DIR)).isDirectory()) return true;
    } catch {}
    const up = path.dirname(dir);
    if (up === dir) return false;
    dir = up;
  }
}

async function run(argv = []) {
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(0, "utf8"));
  } catch {
    return finish();
  }
  const file = payload && payload.tool_input && payload.tool_input.file_path;
  if (typeof file !== "string" || !file) return finish();
  let engine;
  try {
    engine = require(ENGINE);
  } catch {
    return finish();
  }
  const { scanWithPorts, stackForFile } = engine;
  if (!stackForFile(file) || !fs.existsSync(file)) return finish();
  if (!argv.includes("--always") && !inTastecheckProject(file)) return finish();
  let findings;
  try {
    findings = (await scanWithPorts([file])).findings;
  } catch {
    return finish();
  }
  if (!findings.length) return finish();
  const name = path.basename(file);
  const shown = findings.slice(0, 10).map((f) => `- line ${f.line}, ${f.rule} (${f.severity}): ${f.message} Fix: ${f.fix}`);
  const more = findings.length > 10 ? `\n(${findings.length - 10} more: run the detector on the file to see them.)` : "";
  const context = `tastecheck checked ${name} after the edit: ${findings.length} finding${findings.length === 1 ? "" : "s"}.\n${shown.join("\n")}${more}\nEach is a lead, not a verdict: confirm it in context, fix it now, or silence a false positive with a tastecheck-ignore comment naming the rule.`;
  return finish({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext: context } });
}

module.exports = { run };

if (require.main === module) {
  run(process.argv.slice(2)).catch(() => finish());
}
