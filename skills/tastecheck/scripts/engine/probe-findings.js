"use strict";

// Probe findings: a captured DOM-probe run folded into detect's output
// (Task V2-9).
//
// The probe (probe.js) runs inside a rendered page and returns one JSON
// result. This module is the bridge on the Node side: it validates that a
// file really is one probe run's output - a wrong file is an error naming the
// file and the problem, the same rule a broken waiver or design file follows -
// maps the result's keys onto findings in the engine's own shape, and hands
// back the rule records a SARIF log must declare so every probe result
// resolves against the driver.
//
// The ids are probe-sourced and provisional: each is named for the probe key
// it reads (a documented mapping table lives in reference/rendered.md), not
// for the registry, because the registry's 18 browser-dependent rules
// (reference/limits.md lists them) get their real matchers in V2-11 and after,
// reading this same probe data. Nothing here touches the registry: a probe id
// never appears in list-rules, and --ignore does not accept one yet. Every
// finding carries `source: "browser"` and the run's `viewport`, so a consumer
// can tell a rendered-page lead from a code finding, and every message is a
// lead, not a verdict: the probe reads one page pass, and a hit is confirmed
// on the screen before it is reported.

const fs = require("fs");
const path = require("path");

// The keys one probe run always returns (probe.js builds them
// unconditionally), with the shape each must have. A file missing any of
// these, or carrying one at the wrong type, is not probe output. Unknown extra
// keys are allowed, so a future probe can add a key without breaking the
// reader; every known key is still checked.
const COUNT_KEYS = [
  "controls",
  "positiveTabindex",
  "imgNoAlt",
  "h1",
  "pageOverflow",
  "smallText",
  "contrastFailTotal",
  "contrastUnchecked",
];
const STRING_LIST_KEYS = [
  "noName",
  "small",
  "dupNames",
  "clickableNonControls",
  "clipped",
  "overflowOffenders",
  "meaningAlone",
  "copy",
  "questionsInCopy",
  "justifiedText",
  "tightLeading",
  "crampedPadding",
  "scriptErrors",
  "lineLengths",
  "stragglers",
  "unbalancedHeadings",
  "headingRhythm",
  "edgeFlushCards",
  "columnOverflows",
];

const describe = (value) => {
  if (value === null) return "null";
  if (Array.isArray(value)) return `an array (${value.length} item(s))`;
  if (typeof value === "object") return "an object";
  return `${typeof value} ${JSON.stringify(value)}`;
};

const isCount = (value) => typeof value === "number" && Number.isFinite(value);

// Every problem that disqualifies `result` as one probe run's output, each
// phrased so the message can name it directly. An empty list means the file
// reads as probe output.
function probeResultProblems(result) {
  const problems = [];
  if (result === null || typeof result !== "object" || Array.isArray(result)) {
    problems.push(
      `expected one JSON object (window.tastecheckProbe(options) returns an object), found ${describe(result)}`
    );
    return problems;
  }
  if (!("viewport" in result)) problems.push(`the key "viewport" is missing`);
  else if (
    !Array.isArray(result.viewport)
    || result.viewport.length !== 2
    || !result.viewport.every(isCount)
  ) {
    problems.push(`the key "viewport" should be [width, height] in px, found ${JSON.stringify(result.viewport)}`);
  }
  for (const key of COUNT_KEYS) {
    if (!(key in result)) problems.push(`the key "${key}" is missing`);
    else if (!isCount(result[key])) problems.push(`the key "${key}" should be a number, found ${describe(result[key])}`);
  }
  for (const key of STRING_LIST_KEYS) {
    if (!(key in result)) problems.push(`the key "${key}" is missing`);
    else if (!Array.isArray(result[key]) || !result[key].every((item) => typeof item === "string")) {
      problems.push(`the key "${key}" should be a list of strings, found ${describe(result[key])}`);
    }
  }
  if (!("contrastFails" in result)) problems.push(`the key "contrastFails" is missing`);
  else if (
    !Array.isArray(result.contrastFails)
    || !result.contrastFails.every(
      (record) =>
        record !== null
        && typeof record === "object"
        && !Array.isArray(record)
        && isCount(record.n)
        && isCount(record.ratio)
        && isCount(record.size)
        && typeof record.sample === "string"
    )
  ) {
    problems.push(
      `the key "contrastFails" should be a list of records ({n, ratio, size, color, bg, sample}), found ${describe(result.contrastFails)}`
    );
  }
  if (!("tooltips" in result)) problems.push(`the key "tooltips" is missing`);
  else {
    const tips = result.tooltips;
    if (
      tips === null
      || typeof tips !== "object"
      || Array.isArray(tips)
      || !["total", "onControl", "insideControl"].every((key) => isCount(tips[key]))
    ) {
      problems.push(`the key "tooltips" should be {total, onControl, insideControl} numbers, found ${JSON.stringify(tips)}`);
    }
  }
  if (!("sizes" in result)) problems.push(`the key "sizes" is missing`);
  else {
    const sizes = result.sizes;
    if (
      sizes === null
      || typeof sizes !== "object"
      || Array.isArray(sizes)
      || !Object.values(sizes).every(isCount)
    ) {
      problems.push(
        `the key "sizes" should be an object mapping a rendered font size to the number of text nodes at it, found ${JSON.stringify(sizes)}`
      );
    }
  }
  return problems;
}

// Read and validate one probe run's JSON. Throws naming the file and the
// problem when the file is unreadable, is not JSON, or is not probe output -
// the caller reports it as bad input (exit 1).
function readProbeResult(file) {
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (err) {
    throw new Error(`Could not read probe file ${file}: ${err.message}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (err) {
    throw new Error(
      `Probe file ${file}: not valid JSON (${err.message.split("\n")[0]}). The file must hold one run's window.tastecheckProbe(options) output.`
    );
  }
  const problems = probeResultProblems(parsed);
  if (problems.length) {
    throw new Error(
      `Probe file ${file}: not probe output (${problems.length === 1 ? "1 problem" : `${problems.length} problems`}):\n${problems.map((p) => `- ${p}`).join("\n")}`
    );
  }
  return parsed;
}

// The mapping table: probe key to finding id, one row per probe-sourced id.
// Severity and family follow the registry's own conventions - the registry
// carries no critical rule, so none is claimed here - and `records()` below
// hands the same rows to the SARIF writer as registry-shaped records, so the
// log declares what ran and every result resolves.
const PROBE_RULES = [
  {
    id: "probe:unnamed-control",
    key: "noName",
    family: "a11y",
    severity: "noticeable",
    message: "A control has no accessible name.",
    fix: "Give every control a name the probe can read: text, aria-label, aria-labelledby, value or title.",
  },
  {
    id: "probe:small-target",
    key: "small",
    family: "a11y",
    severity: "noticeable",
    message: "A control is smaller than the pointer-target minimum the run checked.",
    fix: "Make pointer targets at least 24 by 24 CSS px (44 for primary targets), padding and hit area included.",
  },
  {
    id: "probe:positive-tabindex",
    key: "positiveTabindex",
    family: "a11y",
    severity: "minor",
    message: "The page carries a positive tabindex, which breaks natural focus order.",
    fix: "Use tabindex=\"0\" (or none at all) and let DOM order set the tab order.",
  },
  {
    id: "probe:image-no-alt",
    key: "imgNoAlt",
    family: "a11y",
    severity: "noticeable",
    message: "An image has no alt attribute.",
    fix: "Give every image an alt (empty for decoration), so its meaning survives without the pixels.",
  },
  {
    id: "probe:heading-structure",
    key: "h1",
    family: "a11y",
    severity: "minor",
    message: "The page does not carry exactly one h1 heading.",
    fix: "Give the page exactly one h1; use h2 and below for the rest of the outline.",
  },
  {
    id: "probe:duplicate-name",
    key: "dupNames",
    family: "a11y",
    severity: "minor",
    message: "Controls share one accessible name, so a voice user cannot tell them apart.",
    fix: "Name controls by what they do (\"Open invoice 41\", not a second \"Learn more\").",
  },
  {
    id: "probe:clickable-non-control",
    key: "clickableNonControls",
    family: "a11y",
    severity: "noticeable",
    message: "A clickable element is not a control, so keyboard and assistive tech cannot reach it.",
    fix: "Make it a real button or link, or give it a role, a tabindex of 0 and keyboard handling.",
  },
  {
    id: "probe:clipped-text",
    key: "clipped",
    family: "a11y",
    severity: "noticeable",
    message: "Text is clipped mid-word with no title to recover it.",
    fix: "Let the text wrap or the container scroll, or carry the full text in a title.",
  },
  {
    id: "probe:page-overflow",
    key: "pageOverflow",
    family: "native-fit",
    severity: "noticeable",
    message: "The page scrolls sideways at the run's viewport.",
    fix: "Find the offender (the evidence names it) and let it wrap, shrink, or scroll inside its own container.",
  },
  {
    id: "probe:color-only-meaning",
    key: "meaningAlone",
    family: "a11y",
    severity: "noticeable",
    message: "A group means something by color alone: hidden from assistive tech and empty of text.",
    fix: "Label the group's meaning in text or aria, or drop the aria-hidden so it is read.",
  },
  {
    id: "probe:tooltip-inside-control",
    key: "tooltips.insideControl",
    family: "a11y",
    severity: "minor",
    message: "A tooltip sits inside a control, wrapped twice.",
    fix: "Put the tooltip on the control itself (data-tip), not on an element inside it.",
  },
  {
    id: "probe:tooltip-off-control",
    key: "tooltips.offControl",
    family: "a11y",
    severity: "minor",
    message: "A tooltip sits on a non-control, where hover-only reveal is out of reach for touch and keyboard.",
    fix: "Move the tooltip onto a control, or surface the content without hover.",
  },
  {
    id: "probe:tiny-text",
    key: "smallText",
    family: "a11y",
    severity: "noticeable",
    message: "Text renders under 12px.",
    fix: "Keep body text at 16px and UI text at 12px or more; never ship a size the eye needs a zoom for.",
  },
  {
    id: "probe:low-contrast",
    key: "contrastFails",
    family: "a11y",
    severity: "noticeable",
    message: "Text renders under the WCAG AA contrast ratio.",
    fix: "Darken the text or lighten what is behind it to 4.5:1 (3:1 for large text), dark mode included.",
  },
  {
    id: "probe:contrast-unchecked",
    key: "contrastUnchecked",
    family: "a11y",
    severity: "minor",
    message: "A text node's contrast could not be computed.",
    fix: "Check that node on the screen: the run could not read one of its colors (an image or gradient behind text, most likely).",
  },
  {
    id: "probe:vocab-in-copy",
    key: "copy",
    family: "copy",
    severity: "noticeable",
    message: "Project vocabulary sits in the shipped copy.",
    fix: "Replace it with the words this product's users would say; the run's vocab option names the words it watched for.",
  },
  {
    id: "probe:question-in-copy",
    key: "questionsInCopy",
    family: "copy",
    severity: "minor",
    message: "Body copy asks the user a question.",
    fix: "Say what the product does instead of asking; a question in the interface is a placeholder that shipped.",
  },
];

const ruleById = new Map(PROBE_RULES.map((rule) => [rule.id, rule]));

// Long probe evidence stays one line: the emitters print the snippet as-is.
const clip = (text) => {
  const line = String(text).replace(/\s+/g, " ").trim();
  return line.length > 160 ? `${line.slice(0, 157)}...` : line;
};

// Map one validated probe result onto findings. `file` is the probe file the
// result was read from: every finding cites it (line 1 - the whole file is
// the one record) the way a code finding cites its source line. The run's
// informational keys (`viewport`, `controls`, `sizes`, a tooltip count that is
// all correct use) carry no finding: a healthy page still reports them.
function probeFindings(result, file) {
  // The path as given, with the platform's separators normalized, so a
  // Windows path reads the same in --json and in a SARIF URI.
  const where = String(file).split(path.sep).join("/");
  const viewport = result.viewport;
  const findings = [];
  const add = (rule, snippet, message) => {
    findings.push({
      rule: rule.id,
      family: rule.family,
      severity: rule.severity,
      file: where,
      line: 1,
      snippet: clip(snippet),
      message,
      fix: rule.fix,
      source: "browser",
      viewport,
    });
  };

  for (const html of result.noName) {
    add(ruleById.get("probe:unnamed-control"), html, "A control has no accessible name.");
  }
  for (const entry of result.small) {
    add(ruleById.get("probe:small-target"), entry, "A control is smaller than the pointer-target minimum the run checked.");
  }
  if (result.positiveTabindex > 0) {
    const rule = ruleById.get("probe:positive-tabindex");
    add(rule, `count: ${result.positiveTabindex}`, `${result.positiveTabindex} element(s) carry a positive tabindex, which breaks natural focus order.`);
  }
  if (result.imgNoAlt > 0) {
    add(ruleById.get("probe:image-no-alt"), `count: ${result.imgNoAlt}`, `${result.imgNoAlt} image(s) have no alt attribute.`);
  }
  if (result.h1 === 0) {
    add(ruleById.get("probe:heading-structure"), `count: 0`, "The page has no h1 heading.");
  } else if (result.h1 > 1) {
    add(ruleById.get("probe:heading-structure"), `count: ${result.h1}`, `The page has ${result.h1} h1 headings; one page is one document.`);
  }
  for (const entry of result.dupNames) {
    add(ruleById.get("probe:duplicate-name"), entry, "Two or more controls share one accessible name, so a voice user cannot tell them apart.");
  }
  for (const label of result.clickableNonControls) {
    add(ruleById.get("probe:clickable-non-control"), label, "A clickable element is not a control, so keyboard and assistive tech cannot reach it.");
  }
  for (const text of result.clipped) {
    add(ruleById.get("probe:clipped-text"), text, "Text is clipped mid-word with no title to recover it.");
  }
  if (result.pageOverflow > 0) {
    add(
      ruleById.get("probe:page-overflow"),
      result.overflowOffenders.join("; ") || "no offender named",
      `The page is ${Math.round(result.pageOverflow)}px wider than the ${viewport[0]}px viewport, so it scrolls sideways.`
    );
  }
  for (const label of result.meaningAlone) {
    add(ruleById.get("probe:color-only-meaning"), label, "A group means something by color alone: hidden from assistive tech and empty of text.");
  }
  const offControl = result.tooltips.total - result.tooltips.onControl - result.tooltips.insideControl;
  if (result.tooltips.insideControl > 0) {
    add(ruleById.get("probe:tooltip-inside-control"), `count: ${result.tooltips.insideControl}`, `${result.tooltips.insideControl} tooltip(s) sit inside a control, wrapped twice.`);
  }
  if (offControl > 0) {
    add(ruleById.get("probe:tooltip-off-control"), `count: ${offControl}`, `${offControl} tooltip(s) sit on a non-control, where hover-only reveal is out of reach for touch and keyboard.`);
  }
  if (result.smallText > 0) {
    add(ruleById.get("probe:tiny-text"), `count: ${result.smallText}`, `${result.smallText} text node(s) render under 12px.`);
  }
  for (const record of result.contrastFails) {
    add(
      ruleById.get("probe:low-contrast"),
      `${record.color} on rgb(${record.bg}) at ${record.size}px: "${record.sample}"`,
      `Text renders at ${record.ratio}:1 (${record.n} node(s) at ${record.size}px), under WCAG AA.`
    );
  }
  if (result.contrastUnchecked > 0) {
    add(ruleById.get("probe:contrast-unchecked"), `count: ${result.contrastUnchecked}`, `${result.contrastUnchecked} text node(s) had a contrast the run could not compute.`);
  }
  for (const text of result.copy) {
    add(ruleById.get("probe:vocab-in-copy"), text, "Project vocabulary sits in the shipped copy.");
  }
  for (const text of result.questionsInCopy) {
    add(ruleById.get("probe:question-in-copy"), text, "Body copy asks the user a question.");
  }
  return findings;
}

// The probe rules as registry-shaped records ({id, severity, family, message,
// fix}), for the SARIF log's driver: the log declares what ran, and a probe
// result must resolve there like a code finding's does. These are not registry
// rules and never reach list-rules.
function probeRuleRecords() {
  return PROBE_RULES.map(({ id, severity, family, message, fix }) => ({ id, severity, family, message, fix }));
}

module.exports = { readProbeResult, probeResultProblems, probeFindings, probeRuleRecords, PROBE_RULES };
