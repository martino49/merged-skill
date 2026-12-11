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
// skill's own state directory, .tastecheck/, and the engine it runs is
// tastecheck's fork, one path below this file. The engine entry is named once,
// here, so the CLI (Task 11) has a single place to re-point the hook if it
// moves.

const fs = require("fs");
const path = require("path");

const ENGINE = path.join(__dirname, "engine", "detect.js");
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

function run() {
  let payload;
  try {
    payload = JSON.parse(fs.readFileSync(0, "utf8"));
  } catch {
    return finish();
  }
  const file = payload && payload.tool_input && payload.tool_input.file_path;
  if (typeof file !== "string" || !file) return finish();
  const { scan, stackForFile } = require(ENGINE);
  if (!stackForFile(file) || !fs.existsSync(file)) return finish();
  if (!process.argv.includes("--always") && !inTastecheckProject(file)) return finish();
  let findings;
  try {
    findings = scan([file]).findings;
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

try {
  run();
} catch {
  finish();
}
