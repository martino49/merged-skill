// Opt-in browser validation for the DOM probe (Task V3-4).
//
// The shim (test/dom-shim.js) has no layout engine: it hands the probe
// whatever rects and computed styles its fixtures declare. So a probe change
// that only shows up in a real browser - CSS parsing, layout, inherited
// computed values - passes the whole suite and never shows. This harness
// closes that hole whenever a browser is available, and stays silent when it
// is not.
//
// The contract, which is the one thing that must never break:
//
//   TASTECHECK_BROWSER unset   -> "browser validation skipped (TASTECHECK_BROWSER not set)"        exit 0
//   playwright not resolvable  -> "browser validation skipped (playwright not installed)"          exit 0
//   no browser who will launch-> "browser validation skipped (playwright browser not available)"  exit 0
//   no references, no --refresh-> "no reference captures yet — run --refresh with a browser"      exit 0
//
// Every skip writes nothing, and every skip is a pass: a contributor with no
// browser on the machine gets the same green as one with it. Playwright is
// resolved dynamically below and never appears in package.json - this repo has
// zero dependencies and `npm test` must pass with no node_modules present.
//
// What "agreement" means: the probe result is a bag of keys (arrays, counts,
// objects). Two captures agree on a key when they agree about whether it
// carries entries or is empty. Numbers are printed as information only: the
// shim has no layout engine, so a browser capture can never be byte-identical
// to a shim fixture, and this harness does not claim it is.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const REPO_ROOT = path.resolve(fileURLToPath(new URL('.', import.meta.url)), '..');
const PROBE_FILE = path.join(REPO_ROOT, 'skills', 'tastecheck', 'scripts', 'engine', 'probe.js');
const PROBE_SOURCE = fs.readFileSync(PROBE_FILE, 'utf8');
const REFERENCE_DIR = path.join(REPO_ROOT, 'test', 'fixtures', 'probe', 'browser-reference');

// The viewport the captures are taken at: the shim fixtures were built at
// 1280x800, so a browser measure at any other size is comparing two pages.
const VIEWPORT = { width: 1280, height: 800 };

// The probe options each page is measured with, mirroring test/dom-shim.js's
// SLOP_OPTIONS / CLEAN_OPTIONS so the two captures differ by environment
// alone. scriptErrors rides the probe's own test seam: the probe is injected
// after navigation here, so a load-time error is not observable on the page
// either way, and passing it keeps the key comparable on both sides. If a
// future version injects the probe before navigation (addInitScript), the seam
// can be dropped and the page's real errors read instead.
const SLOP_OPTIONS = {
  root: 'body',
  minTarget: 24,
  vocab: ['seamless'],
  scriptErrors: ["Uncaught TypeError: Cannot read property 'foo' of undefined at app.js:42"],
};
const CLEAN_OPTIONS = { root: 'body', minTarget: 24 };

// One screen per fixture pair: the slop page trips the probe's keys, the clean
// page trips none of them, and each is compared against both its committed
// browser reference and the shim fixture it mirrors.
const PAGES = [
  {
    name: 'slop',
    page: 'test/browser/slop.html',
    reference: 'slop.json',
    shimFixture: 'test/fixtures/probe/slop-result.json',
    options: SLOP_OPTIONS,
  },
  {
    name: 'clean',
    page: 'test/browser/clean.html',
    reference: 'clean.json',
    shimFixture: 'test/fixtures/probe/clean-result.json',
    options: CLEAN_OPTIONS,
  },
];

const skip = (message) => {
  console.log(message);
  process.exitCode = 0;
};

// What "the browser will not run here" reads like in an error Playwright
// throws. Playwright codes none of these, so the markers are its own wording,
// and they are used only around the page work: there a probe error or a page
// file that is missing is a real failure that must stay one. The launch below
// does not need them - `chromium.launch()` takes no options, so nothing in this
// file can cause it to fail and every refusal is the machine's answer.
const BROWSER_WENT_AWAY = /has been closed|Target closed|Browser closed|browser process|Disconnected|crash/i;

// Line one of an error's message: Playwright prints its "executable doesn't
// exist" reason as a multi-line banner in which the useful sentence is the
// first one, and a maintainer reading the skip wants that line.
const firstLine = (err) => String((err && err.message) || err).split('\n')[0].trim();

// A key "carries entries" when it holds something a reader would act on: a
// non-empty array, a non-zero count, a non-empty string, a non-empty object.
// `viewport: [1280, 800]` carries entries; `clipped: []` and `imgNoAlt: 0` do
// not.
const isEmptyValue = (value) => {
  if (value === null || value === undefined) return true;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'number') return value === 0;
  if (typeof value === 'string') return value.trim().length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
};

const describe = (value) => {
  if (Array.isArray(value)) return `${value.length} ${value.length === 1 ? 'entry' : 'entries'}`;
  if (value && typeof value === 'object') return `${Object.keys(value).length} key(s)`;
  return String(value);
};

// Key-level agreement between two captures: which keys both sides agree carry
// entries (or both agree are empty), and which do not. A key that exists on
// one side only is a shape change and is always a divergence.
function compareKeys(capture, other) {
  const keys = [...new Set([...Object.keys(capture), ...Object.keys(other)])];
  const agree = [];
  const divergences = [];
  for (const key of keys) {
    const inCapture = Object.prototype.hasOwnProperty.call(capture, key);
    const inOther = Object.prototype.hasOwnProperty.call(other, key);
    if (!inCapture || !inOther) {
      divergences.push(`${key}: ${inCapture ? 'only in the capture' : 'missing from the capture'} (${inCapture ? describe(capture[key]) : describe(other[key])})`);
      continue;
    }
    const emptyCapture = isEmptyValue(capture[key]);
    const emptyOther = isEmptyValue(other[key]);
    if (emptyCapture === emptyOther) agree.push(key);
    else divergences.push(`${key}: capture ${emptyCapture ? 'is empty' : `carries entries (${describe(capture[key])})`}, the other ${emptyOther ? 'is empty' : `carries entries (${describe(other[key])})`}`);
  }
  return { agree, divergences };
}

const report = (label, result) => {
  console.log(`${label}: ${result.agree.length} key(s) agree, ${result.divergences.length} diverge`);
  for (const line of result.divergences) console.log(`  ${line}`);
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

async function main() {
  if (process.env.TASTECHECK_BROWSER !== '1') {
    skip('browser validation skipped (TASTECHECK_BROWSER not set)');
    return;
  }

  let chromium;
  try {
    ({ chromium } = await import('playwright'));
  } catch {
    // The package itself is missing.
    skip('browser validation skipped (playwright not installed)');
    return;
  }

  const refresh = process.argv.includes('--refresh');
  if (!refresh) {
    const missing = PAGES.filter((p) => !fs.existsSync(path.join(REFERENCE_DIR, p.reference)));
    if (missing.length) {
      console.log('no reference captures yet — run --refresh with a browser');
      for (const p of missing) console.log(`  missing: test/fixtures/probe/browser-reference/${p.reference}`);
      process.exitCode = 0;
      return;
    }
  }

  // The package resolved but the browser may not: a `npm i -D playwright`
  // without the browser download leaves exactly this state, and the same
  // population as no browser at all is the same clean skip. Every launch
  // refusal is environmental here, because `chromium.launch()` is called with
  // no options and nothing in this file can make it fail.
  let browser;
  try {
    browser = await chromium.launch();
  } catch (err) {
    skip('browser validation skipped (playwright browser not available)');
    console.log(`  chromium.launch() failed: ${firstLine(err)}`);
    return;
  }

  const captures = {};
  const failures = [];
  try {
    const page = await browser.newPage({ viewport: VIEWPORT });
    for (const entry of PAGES) {
      const url = pathToFileURL(path.join(REPO_ROOT, entry.page)).href;
      await page.goto(url);
      await page.addScriptTag({ content: PROBE_SOURCE });
      const result = await page.evaluate((options) => window.tastecheckProbe(options), entry.options);
      captures[entry.name] = result;

      if (refresh) {
        fs.mkdirSync(REFERENCE_DIR, { recursive: true });
        const file = path.join(REFERENCE_DIR, entry.reference);
        fs.writeFileSync(file, `${JSON.stringify(result, null, 2)}\n`);
        console.log(`${entry.name}: wrote test/fixtures/probe/browser-reference/${entry.reference}`);
      }

      // The shim fixture is the DOM intent this page mirrors. The comparison
      // is informational, never the exit code: the shim has no layout engine,
      // so a key that fires on one side only is a drift lead for a person to
      // read, not a gate the suite can honestly enforce.
      const shimPath = path.join(REPO_ROOT, entry.shimFixture);
      if (fs.existsSync(shimPath)) {
        report(`${entry.name}: browser vs shim fixture (${entry.shimFixture}) - informational`, compareKeys(result, readJson(shimPath)));
      }
    }
    await page.close();
  } catch (err) {
    // The browser died mid-run: no usable browser here either, so the same
    // skip, with the reason on its own line. Anything else rethrows, because a
    // probe error or a page file that is missing is a failure this file owns.
    if (!BROWSER_WENT_AWAY.test(firstLine(err))) throw err;
    skip('browser validation skipped (playwright browser not available)');
    console.log(`  the browser went away mid-run: ${firstLine(err)}`);
    return;
  } finally {
    // A browser that already died closes with a refusal of its own: this run
    // has nothing to say about that, and an unhandled rejection here would
    // turn a clean skip into an exit 1.
    await browser.close().catch(() => {});
  }

  if (refresh) {
    console.log('browser validation: references refreshed (compare on the next run without --refresh)');
    process.exitCode = 0;
    return;
  }

  for (const entry of PAGES) {
    const reference = readJson(path.join(REFERENCE_DIR, entry.reference));
    const result = compareKeys(captures[entry.name], reference);
    report(`${entry.name}: browser vs reference (test/fixtures/probe/browser-reference/${entry.reference})`, result);
    if (result.divergences.length) failures.push(entry.name);
  }

  if (failures.length) {
    console.log(`browser validation: ${failures.length} page(s) diverge from their reference (${failures.join(', ')}) - re-read the named keys above; --refresh re-captures them`);
    process.exitCode = 1;
    return;
  }
  console.log('browser validation: every capture agrees with its reference');
  process.exitCode = 0;
}

main().catch((err) => {
  console.error(`browser validation failed (${err && err.message ? err.message : err})`);
  process.exitCode = 1;
});