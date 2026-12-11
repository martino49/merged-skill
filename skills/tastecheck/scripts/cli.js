#!/usr/bin/env node
"use strict";

// tastecheck's front door: one command, one file, zero dependencies.
//
// The engine (scripts/engine/detect.js), its rule registry
// (scripts/engine/list-rules.js), the wiring record (scripts/engine/record.js)
// and the edit hook (scripts/hook.js) each keep their own entry and their own
// argv contract; this file is the single command a person, a hook or a CI
// workflow types, and the single place those commands are named:
//
//   tastecheck detect [paths...] [--json | --sarif [file.sarif]]
//       [--fail-on critical|noticeable|minor] [--platform mobile|web|universal]
//       [--ignore rule,rule] [--include-tests] [--report-unused-ignores]
//   tastecheck record [paths...] [--check] [--file <path>] [--json]
//   tastecheck hook            (the host pipes the edit it just made in on stdin)
//   tastecheck list-rules [--all | --include-ports] [--json]
//
// Exit codes are the engine's, unchanged here: 0 clean, 1 unscanable target or
// bad input - which is where a refused (reason-less) waiver lands - 2 findings
// at or above --fail-on, and 2 as well for a waiver that no longer swallows any
// finding under --report-unused-ignores. The hook always exits 0: it can only
// report.
//
// Node >= 18, CommonJS, no dependency, no network, no subprocess: Windows and
// POSIX alike, with forward slashes in every committed path. Requiring this
// file as a module (the hook does) runs nothing: the dispatcher below runs
// only when this file is the entry point, and it is async because loading the
// implemented ports is a dynamic import.

const path = require("path");

const ENGINE_DIR = path.join(__dirname, "engine");
const detect = require(path.join(ENGINE_DIR, "detect.js"));
const record = require(path.join(ENGINE_DIR, "record.js"));
const listRules = require(path.join(ENGINE_DIR, "list-rules.js"));

const USAGE = `Usage: tastecheck <command> [options]

Commands:
  detect [paths...]    scan source files for generated-looking UI and
                        website-in-a-phone patterns (the detector)
  record [paths...]    snapshot the project's wiring before a treatment
                        (--check compares after it)
  hook                 check one edited file, for the edit hook: the host
                        pipes the edit in on stdin
  list-rules [--all]   print the rule registry (--all adds the ports)

Run \`tastecheck <command> --help\` for a command's own options.
Common detect options: --json, --sarif [file], --fail-on <severity>,
--platform <mobile|web|universal>, --ignore <rules>, --report-unused-ignores.
Exit codes: 0 clean, 1 unscanable target, 2 findings at or above --fail-on.`;

// The scan an embedder calls: the same scan the detect command runs, with the
// implemented impeccable ports loaded first, so no caller can quietly run with
// the ported rules absent. The edit hook goes through here.
async function scanWithPorts(targets, options = {}) {
  const portRules = await detect.loadPortRules();
  return detect.scan(targets, { ...options, portRules });
}

async function dispatch(argv) {
  const [command, ...rest] = argv;
  switch (command) {
    case "detect":
      return detect.main(rest);
    case "record":
      return record.main(rest);
    case "list-rules":
      return listRules.main(rest);
    // The hook is required lazily: it requires this file back, and a lazy
    // require keeps that cycle out of the load order.
    case "hook":
      return require(path.join(__dirname, "hook.js")).run(rest);
    case "--version":
    case "-v":
      return detect.main(["--version"]);
    case "--help":
    case "-h":
    case "help":
      console.log(USAGE);
      return 0;
    default:
      console.error(`Unknown command: ${command === undefined ? "(none)" : command}\n\n${USAGE}`);
      return 1;
  }
}

// What an embedder gets: the ports-loaded scan, and the engine's own stack
// test so a caller can skip a file the detector would not read (the hook does
// exactly that, to stay quiet on anything but source).
module.exports = { scanWithPorts, stackForFile: detect.stackForFile, dispatch };

if (require.main === module) {
  dispatch(process.argv.slice(2)).then(
    (code) => { process.exitCode = code; },
    (error) => { console.error(error.message); process.exitCode = 1; },
  );
}
