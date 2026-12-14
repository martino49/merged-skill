'use strict';

// Task V2-8: the DOM probe, proved through the zero-dep shim.
//
// The probe (skills/tastecheck/scripts/engine/probe.js) runs inside a rendered
// page. These tests run it against two fixture DOMs built by the shim
// (test/dom-shim.js) - a slop one that trips the probe's keys and a clean one
// that trips none of them - and pin three things:
//
//  1. The fixtures under test/fixtures/probe/ are the real probe output,
//     captured through the shim (never hand-typed), and the live run still
//     reproduces them byte for byte - so shim or probe drift surfaces as a
//     fixture mismatch, not as a silently stale pin.
//  2. The probe is read-only: a second run on the same DOM returns identical
//     JSON, and the DOM's full state snapshot is unchanged by either run. The
//     probe's header states the property; this is the proof of it.
//  3. The two-mode shape holds: in Node, module.exports is the probe; in a
//     browser-shaped context (no `module`, a `window` global) the same source
//     installs itself as window.tastecheckProbe and returns the same result.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const REPO_ROOT = path.join(__dirname, '..');
const ENGINE_DIR = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine');
const PROBE_FILE = path.join(ENGINE_DIR, 'probe.js');
const FIXTURES = path.join(__dirname, 'fixtures', 'probe');
const PROBE_SOURCE = fs.readFileSync(PROBE_FILE, 'utf8');

const { buildSlopDom, buildCleanDom, snapshot, createShimDocument, el, R, SLOP_OPTIONS, CLEAN_OPTIONS } = require('./dom-shim.js');

// Module mode: require the probe the way any Node consumer does.
const probe = require(PROBE_FILE);

const pinned = (name) => JSON.parse(fs.readFileSync(path.join(FIXTURES, `${name}-result.json`), 'utf8'));

// One probe run against a freshly built fixture DOM, with the shim lending
// its document and viewport to globalThis for the duration.
function runOn(build, options) {
  const shim = build();
  shim.install();
  try {
    return { shim, result: probe(options) };
  } finally {
    shim.uninstall();
  }
}

test('the probe runs on the slop DOM through the shim and reproduces its captured fixture', () => {
  const { result } = runOn(buildSlopDom, SLOP_OPTIONS);
  assert.deepEqual(result, pinned('slop'),
    'the live slop result no longer matches the captured fixture: the probe or the shim drifted');
  // Every key the fixture exists to carry really tripped - the capture is
  // evidence, not decoration.
  assert.ok(result.noName.length, 'slop: no unnamed control found');
  assert.ok(result.small.length, 'slop: no undersized control found');
  assert.ok(result.positiveTabindex > 0, 'slop: no positive tabindex found');
  assert.ok(result.imgNoAlt > 0, 'slop: no image without alt found');
  assert.ok(result.dupNames.length, 'slop: no duplicate control names found');
  assert.ok(result.clickableNonControls.length, 'slop: no clickable non-control found');
  assert.ok(result.clipped.length, 'slop: no clipped text found');
  assert.ok(result.pageOverflow > 0 && result.overflowOffenders.length, 'slop: no page overflow found');
  assert.ok(result.meaningAlone.length, 'slop: no color-only meaning group found');
  assert.ok(result.tooltips.total > result.tooltips.onControl + result.tooltips.insideControl,
    'slop: no tooltip sits off a control');
  assert.ok(result.contrastFailTotal > 0 && result.contrastFails.length, 'slop: no contrast failure found');
  assert.ok(result.contrastUnchecked > 0, 'slop: no unchecked contrast found');
  assert.ok(result.smallText > 0, 'slop: no sub-12px text found');
  assert.ok(result.copy.length, 'slop: no vocab word found in copy');
  assert.ok(result.questionsInCopy.length, 'slop: no question found in copy');
  console.log(`slop DOM: ${result.controls} controls, every probed key tripped (noName ${result.noName.length}, small ${result.small.length}, overflow ${result.pageOverflow}px, contrast fails ${result.contrastFailTotal}, copy ${result.copy.length})`);
});

test('the clean DOM trips none of the interesting keys and reproduces its captured fixture', () => {
  const { result } = runOn(buildCleanDom, CLEAN_OPTIONS);
  assert.deepEqual(result, pinned('clean'),
    'the live clean result no longer matches the captured fixture: the probe or the shim drifted');
  // The counter-shape, spelled out: every find-something key is empty, and
  // what remains is the informational counts a healthy page still carries.
  assert.deepEqual(result.noName, [], 'clean: an unnamed control');
  assert.deepEqual(result.small, [], 'clean: an undersized control');
  assert.equal(result.positiveTabindex, 0, 'clean: a positive tabindex');
  assert.equal(result.imgNoAlt, 0, 'clean: an image without alt');
  assert.deepEqual(result.dupNames, [], 'clean: duplicate control names');
  assert.deepEqual(result.clickableNonControls, [], 'clean: a clickable non-control');
  assert.deepEqual(result.clipped, [], 'clean: clipped text');
  assert.equal(result.pageOverflow, 0, 'clean: page overflow');
  assert.deepEqual(result.overflowOffenders, [], 'clean: an overflow offender');
  assert.deepEqual(result.meaningAlone, [], 'clean: meaning by color alone');
  assert.deepEqual(result.contrastFails, [], 'clean: a contrast failure');
  assert.equal(result.contrastFailTotal, 0, 'clean: a contrast failure total');
  assert.equal(result.contrastUnchecked, 0, 'clean: an unchecked contrast');
  assert.equal(result.smallText, 0, 'clean: sub-12px text');
  assert.deepEqual(result.copy, [], 'clean: a vocab word in copy');
  assert.deepEqual(result.questionsInCopy, [], 'clean: a question in copy');
  // The one tooltip is on a control - the correct use the probe counts apart.
  assert.deepEqual(result.tooltips, { total: 1, onControl: 1, insideControl: 0 }, 'clean: tooltip split changed');
  console.log(`clean DOM: ${result.controls} controls, every one named, every finding key empty`);
});

test('the probe changes nothing: a second run returns identical JSON and the DOM is untouched', () => {
  for (const [name, build, options] of [['slop', buildSlopDom, SLOP_OPTIONS], ['clean', buildCleanDom, CLEAN_OPTIONS]]) {
    const shim = build();
    shim.install();
    try {
      const before = snapshot(shim);
      const first = probe(options);
      const second = probe(options);
      const after = snapshot(shim);
      assert.equal(JSON.stringify(first), JSON.stringify(second),
        `${name}: the second run's JSON differs from the first's`);
      assert.deepEqual(second, first, `${name}: the second run's result differs from the first's`);
      assert.equal(after, before,
        `${name}: the DOM's state changed across two probe runs - the probe is not read-only`);
      // And both runs still match the pin, so the read-only runs are the
      // same runs the fixture was captured from.
      assert.deepEqual(first, pinned(name), `${name}: the pinned fixture no longer matches`);
      console.log(`${name}: two runs, identical JSON, DOM snapshot unchanged (${before.length} bytes of state)`);
    } finally {
      shim.uninstall();
    }
  }
});

test('the two-mode shape: module.exports in Node, window.tastecheckProbe in a browser-shaped context', () => {
  assert.equal(typeof probe, 'function', 'module mode: module.exports is not the probe');
  assert.ok(!PROBE_SOURCE.includes('unslopProbe'), 'the upstream global name survived the port');
  assert.ok(!/\brequire\s*\(/.test(PROBE_SOURCE) && !/\bimport\s[\s"']/.test(PROBE_SOURCE),
    'the probe pulls in a module: it must stay dependency-free to run inside a page');

  // Browser mode: the probe's source in a context with a window and no
  // module, so the else-branch runs and the global gets the tastecheck name.
  const shim = buildSlopDom();
  shim.install();
  let moduleJson;
  try {
    moduleJson = JSON.stringify(probe(SLOP_OPTIONS));
  } finally {
    shim.uninstall();
  }
  const context = vm.createContext({ window: shim.window });
  vm.runInContext(PROBE_SOURCE, context);
  const browserProbe = shim.window.tastecheckProbe;
  assert.equal(typeof browserProbe, 'function', 'browser mode: window.tastecheckProbe was not installed');
  assert.equal('tastecheckProbe' in shim.window, true, 'browser mode: the global is not tastecheckProbe');
  const browserJson = JSON.stringify(browserProbe(SLOP_OPTIONS));
  assert.equal(browserJson, moduleJson, 'browser mode returned a different result than module mode');
  console.log('window.tastecheckProbe(options) returns the same JSON as module.exports on the same DOM');
});

test('the options the port kept are honored: minTarget and root', () => {
  // minTarget: the clean DOM's links sit exactly at the 24px default; a 40px
  // minimum must name them, and must not change anything else's verdict.
  const { result: strict } = runOn(buildCleanDom, { minTarget: 40 });
  assert.ok(strict.small.includes('Read the docs 100x24'),
    `minTarget 40 did not flag the 24px link: ${JSON.stringify(strict.small)}`);
  assert.equal(strict.controls, pinned('clean').controls, 'minTarget changed the control count');
  // root: probing inside the h1 sees no controls at all, where the whole
  // body sees the full set - the option, not the document, chose the scope.
  const { result: scoped } = runOn(buildSlopDom, { ...SLOP_OPTIONS, root: 'h1' });
  assert.equal(scoped.controls, 0, `root "h1" still saw controls: ${scoped.controls}`);
  assert.equal(scoped.pageOverflow, pinned('slop').pageOverflow, 'root changed the document-level overflow read');
  console.log('minTarget 40 flags the 24px link; root "h1" scopes the slop run to 0 controls');
});

test('the vocab option survives the straggler walker: a project word the probe\'s own regex misses is still flagged', () => {
  // Task V3-5b: the straggler walker declared `var words` inside probe() and
  // clobbered the binding the vocab option fills (var hoists to function
  // scope, and the straggler walker runs before the text walker). A DOM whose
  // straggler really runs - a paragraph ending in one short word - plus a
  // text node carrying a vocab term the VOCAB regex does not know ("dashboard",
  // a plain project word) proves which binding the text walker reads: with the
  // bug the term is invisible and the straggler's own prose is flagged
  // instead; with the fix the term rides in copy and the prose stays clean.
  const build = () => {
    const shim = createShimDocument({ width: 1280, height: 800 });
    shim.document.body.append(
      el("h1", { text: "Account overview", rect: R(32, 24, 400, 40), style: { fontSize: "32px" } }),
      // Three lines tall, ending in one short word: the straggler walker runs
      // over it, and its word list is what the buggy binding ends up holding.
      el("p", { text: "Zebras quietly juggle oversized contraptions then stop ok", rect: R(32, 96, 400, 72), style: { fontSize: "16px", lineHeight: "24px" } }),
      // Outside the straggler walker's block-level whitelist, so this text node
      // cannot re-clobber the binding after the straggler has run.
      el("main", { rect: R(32, 200, 400, 48) },
        el("p", { text: "Dashboard widgets show monthly totals.", rect: R(32, 208, 380, 24) })),
    );
    return shim;
  };
  const { result } = runOn(build, { vocab: ["dashboard"] });
  assert.ok(result.stragglers.length,
    'the straggler detector did not run: without it the shadowing walker does not run either, and this test proves nothing');
  assert.ok(result.copy.some((entry) => entry.includes("Dashboard")),
    `the vocab term is invisible in copy - the straggler walker ate the vocab option: ${JSON.stringify(result.copy)}`);
  assert.ok(!result.copy.some((entry) => entry.includes("Zebras")),
    'ordinary prose flagged as project vocabulary - the clobbered word list is still being read');
  console.log(`vocab "dashboard" rides in copy (${result.copy.length} entr${result.copy.length === 1 ? 'y' : 'ies'}) while the straggler paragraph stays clean`);
});
