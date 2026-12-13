"use strict";

// A throwaway, zero-dependency DOM shim for the probe tests (Task V2-8).
//
// The probe (skills/tastecheck/scripts/engine/probe.js) is written to run
// inside a browser page, or in Node against a DOM global. To test it without
// a browser and without jsdom, this file implements exactly the surface the
// probe touches - and nothing more:
//
//   document     querySelector, querySelectorAll, getElementById,
//                createTreeWalker, documentElement, body
//   element      tagName, className (a string), getAttribute/setAttribute,
//                textContent, children, parentElement, closest, matches,
//                outerHTML, getBoundingClientRect, scrollWidth, clientWidth,
//                value, labels
//   text node    nodeValue, parentElement
//   tree walker  nextNode (text nodes, whatToShow === 4 only)
//   computed     getComputedStyle(el) with the eleven properties the probe
//                reads: visibility, display, cursor, position, textOverflow,
//                backgroundColor, backgroundImage, color, fontSize,
//                fontWeight, opacity
//   viewport     innerWidth, innerHeight
//
// Selectors: comma lists of simple compounds - a tag or *, attribute
// presence, [attr=value], [attr*=value], and :not(...) around one attribute
// selector. Every selector the probe uses is of that shape, and it never uses
// a descendant or child combinator, so the shim does not implement one.
//
// Deliberate simplifications (a shim, not a layout engine): computed styles
// do not inherit, rects and scroll sizes are whatever the fixture sets (with
// sane defaults), and getComputedStyle never merges a style attribute. The
// fixture DOMs below are built with element constructors in plain JS - no
// HTML is parsed anywhere.

// ---------------------------------------------------------------------------
// The shim
// ---------------------------------------------------------------------------

// The computed-style defaults a bare element carries, mirroring a browser's
// initial values for the properties the probe reads: transparent background
// over a white canvas, black 16px text, everything visible and static.
const DEFAULT_COMPUTED = {
  visibility: "visible",
  display: "block",
  cursor: "auto",
  position: "static",
  textOverflow: "clip",
  backgroundColor: "rgba(0, 0, 0, 0)",
  backgroundImage: "none",
  color: "rgb(0, 0, 0)",
  fontSize: "16px",
  fontWeight: "400",
  opacity: "1",
};

const VOID_TAGS = new Set(["IMG", "INPUT", "BR", "HR", "WBR", "SOURCE"]);

const escapeText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const escapeAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

// One simple-selector token: { tag }, { attr: { name, op, value } }, or
// { not: [tokens] } for :not(...).
function parseCompound(selector) {
  const tokens = [];
  const re = /:not\(([^()]*)\)|\[([^\]]*)\]|([A-Za-z][\w-]*|\*)/g;
  let m;
  while ((m = re.exec(selector)) !== null) {
    if (m[1] !== undefined) {
      tokens.push({ not: parseCompound(m[1]) });
    } else if (m[2] !== undefined) {
      const body = m[2];
      const star = body.indexOf("*=");
      const eq = body.indexOf("=");
      let name, op, value;
      if (star !== -1) {
        name = body.slice(0, star).trim();
        op = "*=";
        value = body.slice(star + 2).trim();
      } else if (eq !== -1) {
        name = body.slice(0, eq).trim();
        op = "=";
        value = body.slice(eq + 1).trim();
      } else {
        name = body.trim();
        op = "";
        value = "";
      }
      value = value.replace(/^['"]|['"]$/g, "");
      tokens.push({ attr: { name, op, value } });
    } else {
      tokens.push({ tag: m[3] === "*" ? "*" : m[3].toUpperCase() });
    }
  }
  return tokens;
}

function matchesTokens(element, tokens) {
  return tokens.every((token) => {
    if (token.not) return !matchesTokens(element, token.not);
    if (token.tag) return token.tag === "*" || element.tagName === token.tag;
    const actual = element.getAttribute(token.attr.name);
    if (actual === null) return false;
    if (token.attr.op === "=") return actual === token.attr.value;
    if (token.attr.op === "*=") return actual.includes(token.attr.value);
    return true;
  });
}

// A selector list: comma-separated compounds, any of which may match.
function selectorList(selector) {
  return String(selector)
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map(parseCompound);
}

class ShimNode {}

class ShimText extends ShimNode {
  constructor(value) {
    super();
    this.nodeValue = String(value);
    this.parentElement = null;
  }
}

class ShimElement extends ShimNode {
  constructor(tagName) {
    super();
    this.tagName = String(tagName).toUpperCase();
    this.attrs = {};
    this.childNodes = []; // ShimElement and ShimText, in order
    this.parentElement = null;
    this.computed = {}; // per-element overrides over DEFAULT_COMPUTED
    this.rect = { left: 0, top: 0, width: 0, height: 0 };
    this._scrollWidth = null;
    this._clientWidth = null;
    this.value = undefined;
    this.labels = undefined;
  }

  get className() {
    return Object.prototype.hasOwnProperty.call(this.attrs, "class") ? this.attrs.class : "";
  }

  set className(value) {
    this.attrs.class = String(value);
  }

  getAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this.attrs, name) ? this.attrs[name] : null;
  }

  setAttribute(name, value) {
    this.attrs[name] = String(value);
  }

  // Text of the descendant text nodes, in document order.
  get textContent() {
    let out = "";
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child instanceof ShimText) out += child.nodeValue;
        else walk(child);
      }
    };
    walk(this);
    return out;
  }

  // Element children only, the way the DOM's HTMLCollection behaves for the
  // probe's uses ([].slice.call(e.children), e.children.length).
  get children() {
    return this.childNodes.filter((child) => child instanceof ShimElement);
  }

  append(...nodes) {
    for (const node of nodes) {
      node.parentElement = this;
      this.childNodes.push(node);
    }
  }

  matches(selector) {
    return selectorList(selector).some((tokens) => matchesTokens(this, tokens));
  }

  closest(selector) {
    for (let node = this; node; node = node.parentElement) {
      if (node instanceof ShimElement && node.matches(selector)) return node;
    }
    return null;
  }

  // Subtree search, exclusive of this element, in document order - the same
  // shape element.querySelectorAll has in the DOM.
  _descendants(selector) {
    const out = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (!(child instanceof ShimElement)) continue;
        if (child.matches(selector)) out.push(child);
        walk(child);
      }
    };
    walk(this);
    return out;
  }

  querySelector(selector) {
    return this._descendants(selector)[0] || null;
  }

  querySelectorAll(selector) {
    return this._descendants(selector);
  }

  getBoundingClientRect() {
    return {
      left: this.rect.left,
      top: this.rect.top,
      width: this.rect.width,
      height: this.rect.height,
      right: this.rect.left + this.rect.width,
      bottom: this.rect.top + this.rect.height,
      x: this.rect.left,
      y: this.rect.top,
    };
  }

  get scrollWidth() {
    return this._scrollWidth !== null ? this._scrollWidth : Math.max(0, Math.round(this.rect.width));
  }

  set scrollWidth(value) {
    this._scrollWidth = value;
  }

  get clientWidth() {
    return this._clientWidth !== null ? this._clientWidth : Math.max(0, Math.round(this.rect.width));
  }

  set clientWidth(value) {
    this._clientWidth = value;
  }

  // A browser-shaped serialization: lowercase tag, attributes in insertion
  // order, text escaped, void elements self-closing without children.
  get outerHTML() {
    const tag = this.tagName.toLowerCase();
    const attrs = Object.entries(this.attrs)
      .map(([name, value]) => ` ${name}="${escapeAttr(value)}"`)
      .join("");
    if (VOID_TAGS.has(this.tagName)) return `<${tag}${attrs}>`;
    const inner = this.childNodes
      .map((child) => (child instanceof ShimText ? escapeText(child.nodeValue) : child.outerHTML))
      .join("");
    return `<${tag}${attrs}>${inner}</${tag}>`;
  }
}

class ShimTreeWalker {
  // whatToShow 4 is NodeFilter.SHOW_TEXT, the only thing the probe asks for.
  constructor(root, whatToShow) {
    if (whatToShow !== 4) throw new Error(`dom-shim: createTreeWalker supports whatToShow 4 (text), got ${whatToShow}`);
    const nodes = [];
    const walk = (node) => {
      for (const child of node.childNodes) {
        if (child instanceof ShimText) nodes.push(child);
        else walk(child);
      }
    };
    if (root instanceof ShimElement) walk(root);
    this.nodes = nodes;
    this.index = -1;
  }

  nextNode() {
    this.index += 1;
    return this.index < this.nodes.length ? this.nodes[this.index] : null;
  }
}

class ShimDocument {
  constructor() {
    this.documentElement = new ShimElement("html");
    this.body = new ShimElement("body");
    this.documentElement.append(this.body);
  }

  // Search from the root element down, inclusive, in document order.
  _all(selector) {
    const out = [];
    const walk = (node) => {
      if (node.matches(selector)) out.push(node);
      for (const child of node.childNodes) if (child instanceof ShimElement) walk(child);
    };
    walk(this.documentElement);
    return out;
  }

  querySelector(selector) {
    return this._all(selector)[0] || null;
  }

  querySelectorAll(selector) {
    return this._all(selector);
  }

  getElementById(id) {
    return this._all("*").find((node) => node.getAttribute("id") === String(id)) || null;
  }

  createTreeWalker(root, whatToShow) {
    return new ShimTreeWalker(root, whatToShow);
  }
}

// Build one shim: the document, the computed-style reader, the viewport, and
// the install/uninstall pair that lends these to globalThis while a probe run
// is under way (the probe captured globalThis as its `g` when it was loaded).
function createShimDocument({ width = 1280, height = 800 } = {}) {
  const document = new ShimDocument();
  // Set body rect to viewport size so parent rect calculations work
  document.body.rect = { left: 0, top: 0, width, height };
  const getComputedStyle = (element) => ({ ...DEFAULT_COMPUTED, ...element.computed });
  const window = { document, getComputedStyle, innerWidth: width, innerHeight: height };
  let saved = null;
  return {
    document,
    getComputedStyle,
    window,
    innerWidth: width,
    innerHeight: height,
    install() {
      if (saved) throw new Error("dom-shim: already installed");
      const g = globalThis;
      saved = {
        document: g.document,
        getComputedStyle: g.getComputedStyle,
        innerWidth: g.innerWidth,
        innerHeight: g.innerHeight,
      };
      g.document = document;
      g.getComputedStyle = getComputedStyle;
      g.innerWidth = width;
      g.innerHeight = height;
    },
    uninstall() {
      if (!saved) throw new Error("dom-shim: not installed");
      const g = globalThis;
      g.document = saved.document;
      g.getComputedStyle = saved.getComputedStyle;
      g.innerWidth = saved.innerWidth;
      g.innerHeight = saved.innerHeight;
      saved = null;
    },
  };
}

// A full state snapshot of every node, for the read-only proof: the probe
// must leave this byte-for-byte unchanged. outerHTML covers structure,
// attributes and text; the record adds the state outerHTML does not carry
// (computed overrides, rects, scroll sizes, value, labels).
function snapshot(shim) {
  const records = [];
  const walk = (node) => {
    if (node instanceof ShimText) {
      records.push({ text: node.nodeValue, parent: node.parentElement.tagName });
      return;
    }
    records.push({
      tag: node.tagName,
      attrs: { ...node.attrs },
      computed: { ...node.computed },
      rect: { ...node.rect },
      scrollWidth: node.scrollWidth,
      clientWidth: node.clientWidth,
      value: node.value,
      labels: node.labels ? node.labels.map((l) => l.textContent) : undefined,
    });
    for (const child of node.childNodes) walk(child);
  };
  walk(shim.document.documentElement);
  return JSON.stringify(records);
}

// ---------------------------------------------------------------------------
// Fixture-builder helpers
// ---------------------------------------------------------------------------

// rect(left, top, width, height)
const R = (left, top, width, height) => ({ left, top, width, height });

// One element: tag, props, then child elements. Props: className, text (one
// text child), attrs, style (computed-style overrides), rect, scrollWidth,
// clientWidth, value, labels (array of elements).
function el(tag, props = {}, ...kids) {
  const node = new ShimElement(tag);
  if (props.className !== undefined) node.className = props.className;
  for (const [name, value] of Object.entries(props.attrs || {})) node.setAttribute(name, value);
  Object.assign(node.computed, props.style || {});
  if (props.rect) node.rect = { ...props.rect };
  if (props.scrollWidth !== undefined) node.scrollWidth = props.scrollWidth;
  if (props.clientWidth !== undefined) node.clientWidth = props.clientWidth;
  if (props.value !== undefined) node.value = props.value;
  if (props.labels !== undefined) node.labels = props.labels;
  if (props.text !== undefined) node.append(new ShimText(props.text));
  node.append(...kids);
  return node;
}

// ---------------------------------------------------------------------------
// The two fixture DOMs
// ---------------------------------------------------------------------------

// The slop DOM: one tell per element where possible, so a probe key that
// stops firing shows up as a missing entry in the captured result. The run
// that produced the pinned fixture passes SLOP_OPTIONS.
const SLOP_OPTIONS = { vocab: ["seamless"], scriptErrors: ["Uncaught TypeError: Cannot read property 'foo' of undefined at app.js:42"] };

function buildSlopDom() {
  const shim = createShimDocument({ width: 1280, height: 800 });
  const body = shim.document.body;
  // 1400 of scrollWidth against a 1280 viewport: the page-overflow tell. The
  // overflow-x hack on <html> is what the [style*='overflow'] read looks for.
  shim.document.documentElement.scrollWidth = 1400;
  shim.document.documentElement.setAttribute("style", "overflow-x: hidden");
  body.append(
    el("h1", { text: "We Build Digital Experiences", rect: R(32, 24, 600, 40), style: { fontSize: "32px", fontWeight: "700" } }),
    // A clickable non-control: a div with cursor:pointer, no role.
    el("div", { className: "card", text: "Read the whole story", rect: R(32, 96, 420, 56), style: { cursor: "pointer" } }),
    // An unnamed control: no text, no aria, no title, no label.
    el("button", { className: "icon", rect: R(32, 176, 24, 24) }),
    // An undersized control: 20x20 against the 24px minimum.
    el("button", { text: "Go", rect: R(80, 176, 20, 20) }),
    // A positive tabindex (named, right-sized, so it trips exactly one key).
    el("div", { attrs: { tabindex: "2", "aria-label": "Featured" }, rect: R(120, 176, 48, 48) }),
    // An image with no alt.
    el("img", { attrs: { src: "hero.png" }, rect: R(32, 248, 120, 80) }),
    // Duplicate control names.
    el("button", { text: "Learn more", rect: R(176, 176, 110, 32) }),
    el("button", { text: "Learn more", rect: R(296, 176, 110, 32) }),
    // A tooltip on a control - the correct use, for the split the probe reports.
    el("button", { attrs: { "data-tip": "Save" }, text: "Save", rect: R(400, 176, 80, 32) }),
    // Ellipsis-clipped text with no title attribute.
    el("span", { className: "truncate", text: "The quick brown fox jumps over the lazy dog", rect: R(32, 352, 100, 16), style: { textOverflow: "ellipsis" }, scrollWidth: 220, clientWidth: 100 }),
    // The overflow offender: right edge 1400 on a 1280 viewport.
    el("div", { className: "wide", rect: R(1200, 400, 200, 10) }),
    // Body text overflow offender for body-text-viewport-edge and text-overflow.
    el("p", { className: "body-text", text: "This body paragraph runs far past the viewport edge without a container to constrain it, so it overflows and causes horizontal scrolling.", rect: R(32, 720, 1400, 24), style: { fontSize: "16px" } }),
    // Meaning by color alone: an aria-hidden strip of three empty, equal
    // boxes with three different fills.
    el("div", { className: "legend-strip", attrs: { "aria-hidden": "true" }, rect: R(32, 432, 240, 24) },
      el("span", { style: { backgroundColor: "rgb(220, 38, 38)" } }),
      el("span", { style: { backgroundColor: "rgb(22, 163, 74)" } }),
      el("span", { style: { backgroundColor: "rgb(37, 99, 235)" } })),
    // A misused tooltip: on a non-control, outside any control.
    el("div", { attrs: { "data-tooltip": "Settings" }, rect: R(296, 432, 88, 32) }),
    // Low-contrast text: rgb(150,150,150) on white, ~2.96:1 against 4.5.
    el("div", { className: "panel", rect: R(32, 480, 600, 240), style: { backgroundColor: "rgb(255, 255, 255)" } },
      el("p", { text: "Subtle helper text that nobody can read", rect: R(48, 496, 400, 24), style: { color: "rgb(150, 150, 150)" } })),
    // Sub-12px text.
    el("span", { className: "fine", text: "Fine print", rect: R(48, 544, 80, 12), style: { fontSize: "10px" } }),
    // A project word the probe's own vocabulary knows.
    el("p", { text: "TODO: rewrite this copy before launch", rect: R(48, 576, 400, 24) }),
    // A project word only the vocab option knows.
    el("p", { text: "This journey will feel effortless and seamless.", rect: R(48, 616, 400, 24) }),
    // A question sitting in body copy.
    el("p", { text: "Not sure what to do next?", rect: R(48, 656, 400, 24) }),
    // An unreadable color: the probe counts it unchecked, not failed.
    el("span", { className: "mystery", text: "mystery link text", rect: R(48, 696, 120, 16), style: { color: "teal" } }),
    // Justified text for justified-text probe key.
    el("p", { className: "justified", text: "This paragraph is justified and runs long enough to trigger the rule with its word spacing issues that make it hard to read.", rect: R(32, 760, 600, 40), style: { textAlign: "justify", fontSize: "16px" } }),
    // Tight leading for tight-leading probe key.
    el("p", { className: "tight", text: "This paragraph has tight line height that makes it hard to read multiple lines.", rect: R(32, 810, 600, 36), style: { lineHeight: "18px", fontSize: "16px" } }),
    // Cramped padding for cramped-padding probe key: div with border and text very close to edge.
    el("div", { className: "cramped", text: "Cramped text", rect: R(32, 860, 100, 16), style: { border: "1px solid black", padding: "2px", fontSize: "16px" } }),
  );
  return shim;
}

// The clean DOM: every near-miss of the slop tells, and none of the tells.
// The run that produced the pinned fixture passes CLEAN_OPTIONS (no options).
const CLEAN_OPTIONS = {};

function buildCleanDom() {
  const shim = createShimDocument({ width: 1280, height: 800 });
  const body = shim.document.body;
  shim.document.documentElement.scrollWidth = 1280;
  // A visually-hidden label the aria-labelledby button is named from: the
  // probe reads it for the name, the text walk skips it (display: none).
  const saveLabel = el("span", { attrs: { id: "save-label" }, text: "Save workspace", style: { display: "none" } });
  const emailLabel = el("label", { attrs: { for: "email" }, text: "Email address", rect: R(240, 240, 110, 16) });
  const emailInput = el("input", { attrs: { id: "email", type: "email" }, value: "", rect: R(32, 240, 200, 32), labels: [emailLabel] });
  body.append(
    el("h1", { text: "Settings", rect: R(32, 24, 300, 40), style: { fontSize: "32px", fontWeight: "700" } }),
    el("button", { text: "Save changes", rect: R(32, 96, 120, 32) }),
    saveLabel,
    // Named only through aria-labelledby -> getElementById.
    el("button", { attrs: { "aria-labelledby": "save-label" }, rect: R(168, 96, 140, 32) }),
    // 24px tall: exactly the minimum, not under it.
    el("a", { attrs: { href: "/docs" }, text: "Read the docs", rect: R(32, 152, 100, 24) }),
    el("input", { attrs: { type: "text", "aria-label": "Workspace name" }, value: "Ada", rect: R(32, 192, 200, 32) }),
    // Named only through its labels list.
    emailLabel,
    emailInput,
    el("select", { attrs: { "aria-label": "Region" }, rect: R(32, 288, 160, 32) }),
    el("img", { attrs: { src: "logo.png", alt: "Acme logo" }, rect: R(900, 24, 48, 48) }),
    // A tooltip on a control: the correct use.
    el("button", { attrs: { "data-tip": "Publish" }, text: "Publish", rect: R(32, 336, 90, 32) }),
    // An aria-hidden decoration with no children: not a color-only group.
    el("div", { attrs: { "aria-hidden": "true" }, rect: R(900, 96, 24, 24) }),
    el("p", { text: "Everything syncs in the background.", rect: R(32, 392, 420, 24), style: { color: "rgb(24, 24, 27)" } }),
    // A question mark inside a link: the walk excludes controls.
    el("a", { attrs: { href: "/help" }, text: "What is this?", rect: R(32, 432, 90, 24) }),
    // Ellipsis-clipped but titled: the probe defers to the title.
    el("span", { attrs: { title: "The full product name" }, text: "Full product name", rect: R(32, 472, 100, 16), style: { textOverflow: "ellipsis" }, scrollWidth: 200, clientWidth: 100 }),
    // tabindex="0": not a positive tabindex.
    el("button", { attrs: { tabindex: "0" }, text: "Close", rect: R(32, 504, 90, 32) }),
  );
  return shim;
}

module.exports = {
  createShimDocument,
  snapshot,
  el,
  R,
  buildSlopDom,
  buildCleanDom,
  SLOP_OPTIONS,
  CLEAN_OPTIONS,
};
