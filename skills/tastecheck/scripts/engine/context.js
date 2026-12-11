"use strict";

// The project context file: `.tastecheck/context.md`, hand-written by the
// project next to its source. It records what the product is, who it is for and
// which platform it targets, and it holds the brand waivers - rules the project
// deliberately keeps, each with the reason it keeps them.
//
// The format is human-first markdown with a machine-readable part, so a person
// can write a page of prose around it:
//
//   - The machine part is the bullet lines. A bullet of the form
//     `- key: value` fills in a field, and a bullet of the form
//     `- <rule-id>: <reason>` inside a `waivers` section is a waiver.
//   - Everything else - headings, paragraphs, code fences, blank lines - is
//     prose and is ignored. A field bullet with an empty value takes its value
//     from the indented lines under it, so a long product description reads like
//     a description instead of one enormous line.
//
// Zero dependencies, no configuration file to compile: `loadContext(dir)` reads
// the file and returns a plain object. A missing file is not an error (the skill
// asks for one); a file that cannot be parsed is, because a waiver that parses
// wrong is a waiver that silently does not apply, and a scan that reads clean
// because a waiver was ignored is the worst outcome for a gate.

const fs = require("fs");
const path = require("path");

const CONTEXT_DIR = ".tastecheck";
const CONTEXT_FILE = "context.md";

// A field bullet's key, lower-cased and stripped of spaces, hyphens and
// underscores, so `product`, `Product`, `product-name` and `product_name` all
// name the same field. The value is free text: whatever the person wrote.
const FIELD_ALIASES = {
  product: "product",
  productname: "product",
  audience: "audience",
  targetaudience: "audience",
  primaryaudience: "audience",
  platform: "platform",
  targetplatform: "platform",
  platformkind: "platform",
};

const HEADING_RE = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const BULLET_RE = /^\s{0,3}[-*+]\s+(.*?)\s*$/;
// A rule id: a letter followed by letters, digits, hyphens and underscores.
const RULE_ID_RE = /^[A-Za-z][\w-]*$/;
const KEY_VALUE_SPLIT = /^([A-Za-z][\w\s-]*?)\s*:(.*)$/;

function normalizeKey(key) {
  return key.replace(/[\s_-]+/g, "").toLowerCase();
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

// The nearest `.tastecheck/context.md` at or above `root`, then the one in the
// current directory as the last fallback - the same search `loadConfig` does for
// `.tastecheck/config.json`, so a project's config and its context are found
// from the same place.
function contextFileFor(root) {
  const candidates = [];
  for (let dir = path.resolve(root); ; dir = path.dirname(dir)) {
    candidates.push(path.join(dir, CONTEXT_DIR, CONTEXT_FILE));
    if (path.dirname(dir) === dir) break;
  }
  candidates.push(path.join(process.cwd(), CONTEXT_DIR, CONTEXT_FILE));
  for (const file of candidates) {
    try {
      if (fs.statSync(file).isFile()) return file;
    } catch {
      // Not there, or not a readable file: keep looking.
    }
  }
  return null;
}

// Parse the file's text into { fields, waivers, problems }. Every problem is
// collected, so one run names every bad waiver instead of the first one only.
function parseContext(text, file, knownIds) {
  const lines = stripBom(text).split(/\r\n|\r|\n/);
  const fields = {};
  const waivers = [];
  const problems = [];
  let section = "";
  // The field whose indented continuation lines are still being read.
  let pending = null;
  // The opening marker of a fenced code block, or null outside one: a pasted
  // example is prose, and prose inside a fence must never be read as fields.
  let fence = null;

  const flush = () => { pending = null; };

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const at = (message) => `${file}: line ${lineNo}: ${message}`;

    if (fence !== null) {
      if (/^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(raw) && raw.trim()[0] === fence[0]) fence = null;
      continue;
    }
    const fenceOpen = /^\s{0,3}(`{3,}|~{3,})/.exec(raw);
    if (fenceOpen) {
      flush();
      fence = fenceOpen[1];
      continue;
    }

    const heading = HEADING_RE.exec(raw);
    if (heading) {
      flush();
      section = heading[1].trim();
      continue;
    }
    if (!raw.trim()) {
      flush();
      continue;
    }
    const inWaiversSection = /waiver/i.test(section);

    const bullet = BULLET_RE.exec(raw);
    if (bullet) {
      flush();
      const body = bullet[1];
      const kv = KEY_VALUE_SPLIT.exec(body);
      const key = kv ? normalizeKey(kv[1]) : null;
      const value = kv ? kv[2].trim() : "";

      if (key && (inWaiversSection || knownIds.has(kv[1].trim()))) {
        // A waiver: a rule id with the reason it is waived. Outside the waivers
        // section a bullet only counts when its key is a real rule id, so prose
        // that happens to look like a bullet is never read as a waiver.
        const ruleId = kv[1].trim();
        if (!RULE_ID_RE.test(ruleId)) {
          problems.push(at(`waiver "${ruleId}" is not a rule id (letters, digits and hyphens).`));
          continue;
        }
        if (!knownIds.has(ruleId)) {
          problems.push(at(`unknown rule "${ruleId}" in a waiver. See tastecheck list-rules for the rule ids.`));
          continue;
        }
        if (!value) {
          problems.push(at(`waiver "${ruleId}" has no reason. Say why the rule stays, as \`- ${ruleId}: <reason>\`.`));
          continue;
        }
        waivers.push({ ruleId, reason: value });
        continue;
      }

      if (key && Object.prototype.hasOwnProperty.call(FIELD_ALIASES, key)) {
        fields[FIELD_ALIASES[key]] = value;
        if (!value) pending = FIELD_ALIASES[key];
        continue;
      }
      // Any other bullet is prose: tolerated, never applied.
      continue;
    }

    // A line under a field bullet with no value of its own: the field's value,
    // written as indented prose.
    if (pending && /^\s+\S/.test(raw)) {
      const add = raw.trim();
      fields[pending] = fields[pending] ? `${fields[pending]} ${add}` : add;
      continue;
    }
    // Prose paragraph: ignored.
  }

  return { fields, waivers, problems };
}

// Read `.tastecheck/context.md` for a project.
//
// `dir` is the directory to look from (a scan target, or a project root).
// `registry` is the full rule registry - the fork rules plus the implemented
// impeccable ports - as the array of rule records that carries `id`; a waiver is
// checked against it, so a waiver naming a rule that does not exist fails the
// scan instead of quietly waiving nothing.
//
// Returns `{ path, product, audience, platform, waivers }` (product, audience
// and platform are "" when the file does not name them, waivers is [] when it
// holds none), or `null` when there is no context file. Throws when the file
// cannot be read or parsed, or when a waiver is malformed, reason-less or names
// an unknown rule.
function loadContext(dir, registry) {
  if (!Array.isArray(registry) || !registry.length) {
    throw new Error(
      "loadContext needs the rule registry to validate waivers against it; "
      + "pass the engine's rules (the fork rules plus the implemented ports).",
    );
  }
  const knownIds = new Set(registry.map((rule) => rule && rule.id));

  const file = contextFileFor(dir);
  if (file === null) return null;

  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "ENOTDIR") return null;
    throw new Error(`Could not read context file ${file}: ${err.message}`);
  }

  const { fields, waivers, problems } = parseContext(text, file, knownIds);
  if (problems.length) {
    throw new Error(`${file}: the context file has ${problems.length === 1 ? "a problem" : `${problems.length} problems`}:\n${problems.join("\n")}`);
  }
  return {
    path: file,
    product: fields.product || "",
    audience: fields.audience || "",
    platform: fields.platform || "",
    waivers,
  };
}

module.exports = {
  CONTEXT_DIR,
  CONTEXT_FILE,
  contextFileFor,
  loadContext,
  parseContext,
};