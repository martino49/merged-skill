"use strict";

// The project's design tokens: `.tastecheck/design.md`, hand-written next to
// the project's source as the sibling of `.tastecheck/context.md`. It records
// the fonts, font sizes, colors and border radii the design system documents,
// and the four `design-system-*` ports read it before they charge a literal as
// drift against the documented ramp.
//
// The format is human-first markdown with a machine-readable part, the same
// bargain as context.md. A section whose heading contains "token" holds one
// entry per line - a bullet or a fenced line - each naming a kind and its
// values:
//
//   ## Tokens
//
//   - font: Inter
//   - font: Söhne
//   - sizes: 12, 14, 16, 20, 24
//   - color: #18181B
//   - color: rgb(24 24 27 / 0.9), rebeccapurple
//   - radius: 4, 8, 16, 999
//
// Everything outside that section is prose and is ignored, so a page of brand
// writing can surround the tokens, and a fenced block of any other kind (a
// pasted example, a snippet) is prose like any other.
//
// Zero dependencies, no configuration file to compile: `loadDesign(dir)` reads
// the file and returns a plain object. A missing file is not an error (the
// four rules stay silent: a literal is only drift against a documented ramp).
// A malformed file is an error that names the file and the line, the same rule
// context.md follows - a token line that cannot be read is a documented ramp
// the engine silently lost.

const fs = require("fs");
const path = require("path");

const DESIGN_DIR = ".tastecheck";
const DESIGN_FILE = "design.md";

// The four kinds, with the spellings a person actually writes. A key is matched
// case-insensitively and with spaces, hyphens and underscores ignored, the same
// normalization context.js uses for its field keys.
const DESIGN_KINDS = {
  font: "fonts",
  fonts: "fonts",
  family: "fonts",
  families: "fonts",
  face: "fonts",
  typeface: "fonts",
  size: "sizes",
  sizes: "sizes",
  fontsize: "sizes",
  typesize: "sizes",
  ramp: "sizes",
  color: "colors",
  colors: "colors",
  colour: "colors",
  colours: "colors",
  palette: "colors",
  radius: "radii",
  radii: "radii",
  rounded: "radii",
  borderradius: "radii",
};

// The keyword families a stylesheet may state that name no project font: the
// CSS generic families and the CSS-wide keywords. They are never a literal
// against the documented list, because they are the language's own words.
const CSS_GENERIC_FAMILIES = new Set([
  "serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui", "math",
  "emoji", "fangsong", "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded",
  "inherit", "initial", "unset", "revert", "revert-layer",
]);

// The CSS named colors, as hex, so a documented or a stated name and the same
// color written as a hex are one value. This is the CSS3 extended keyword set.
const CSS_NAMED_COLORS = {
  aliceblue: "F0F8FF", antiquewhite: "FAEBD7", aqua: "00FFFF", aquamarine: "7FFFD4",
  azure: "F0FFFF", beige: "F5F5DC", bisque: "FFE4C4", black: "000000",
  blanchedalmond: "FFEBCD", blue: "0000FF", blueviolet: "8A2BE2", brown: "A52A2A",
  burlywood: "DEB887", cadetblue: "5F9EA0", chartreuse: "7FFF00", chocolate: "D2691E",
  coral: "FF7F50", cornflowerblue: "6495ED", cornsilk: "FFF8DC", crimson: "DC143C",
  cyan: "00FFFF", darkblue: "00008B", darkcyan: "008B8B", darkgoldenrod: "B8860B",
  darkgray: "A9A9A9", darkgreen: "006400", darkgrey: "A9A9A9", darkkhaki: "BDB767",
  darkmagenta: "8B008B", darkolivegreen: "556B2F", darkorange: "FF8C00", darkorchid: "9932CC",
  darkred: "8B0000", darksalmon: "E9967A", darkseagreen: "8FBC8F", darkslateblue: "483D8B",
  darkslategray: "2F4F4F", darkslategrey: "2F4F4F", darkturquoise: "00CED1", darkviolet: "9400D3",
  deeppink: "FF1493", deepskyblue: "00BFFF", dimgray: "696969", dimgrey: "696969",
  dodgerblue: "1E90FF", firebrick: "B22222", floralwhite: "FFFAF0", forestgreen: "228B22",
  fuchsia: "FF00FF", gainsboro: "DCDCDC", ghostwhite: "F8F8FF", gold: "FFD700",
  goldenrod: "DAA520", gray: "808080", green: "008000", greenyellow: "ADFF2F",
  grey: "808080", honeydew: "F0FFF0", hotpink: "FF69B4", indianred: "CD5C5C",
  indigo: "4B0082", ivory: "FFFFF0", khaki: "F0E68C", lavender: "E6E6FA",
  lavenderblush: "FFF0F5", lawngreen: "7CFC00", lemonchiffon: "FFFACD", lightblue: "ADD8E6",
  lightcoral: "F08080", lightcyan: "E0FFFF", lightgoldenrodyellow: "FAFAD2", lightgray: "D3D3D3",
  lightgreen: "90EE90", lightgrey: "D3D3D3", lightpink: "FFB6C1", lightsalmon: "FFA07A",
  lightseagreen: "20B2AA", lightskyblue: "87CEFA", lightslategray: "778899", lightslategrey: "778899",
  lightsteelblue: "B0C4DE", lightyellow: "FFFFE0", lime: "00FF00", limegreen: "32CD32",
  linen: "FAF0E6", magenta: "FF00FF", maroon: "800000", mediumaquamarine: "66CDAA",
  mediumblue: "0000CD", mediumorchid: "BA55D3", mediumpurple: "9370DB", mediumseagreen: "3CB371",
  mediumslateblue: "7B68EE", mediumspringgreen: "00FA9A", mediumturquoise: "48D1CC", mediumvioletred: "C71585",
  midnightblue: "191970", mintcream: "F5FFFA", mistyrose: "FFE4E1", moccasin: "FFE4B5",
  navajowhite: "FFDEAD", navy: "000080", oldlace: "FDF5E6", olive: "808000",
  olivedrab: "6B8E23", orange: "FFA500", orangered: "FF4500", orchid: "DA70D6",
  palegoldenrod: "EEE8AA", palegreen: "98FB98", paleturquoise: "AFEEEE", palevioletred: "DB7093",
  papayawhip: "FFEFD5", peachpuff: "FFDAB9", peru: "CD853F", pink: "FFC0CB",
  plum: "DDA0DD", powderblue: "B0E0E6", purple: "800080", rebeccapurple: "663399",
  red: "FF0000", rosybrown: "BC8F8F", royalblue: "4169E1", saddlebrown: "8B4513",
  salmon: "FA8072", sandybrown: "F4A460", seagreen: "2E8B57", seashell: "FFF5EE",
  sienna: "A0522D", silver: "C0C0C0", skyblue: "87CEEB", slateblue: "6A5ACD",
  slategray: "708090", slategrey: "708090", snow: "FFFAFA", springgreen: "00FF7F",
  steelblue: "4682B4", tan: "D2B48C", teal: "008080", thistle: "D8BFD8",
  tomato: "FF6347", turquoise: "40E0D0", violet: "EE82EE", wheat: "F5DEB3",
  white: "FFFFFF", whitesmoke: "F5F5F5", yellow: "FFFF00", yellowgreen: "9ACD32",
  // The two color keywords CSS defines outside the named list: a keyword a
  // token may carry, never a literal against a palette.
  transparent: "000000", currentcolor: "000000",
};

const HEADING_RE = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/;
const BULLET_RE = /^\s{0,3}[-*+]\s+(.*?)\s*$/;
const ENTRY_RE = /^([A-Za-z][\w\s-]*?)\s*:(.*)$/;

function normalizeKey(key) {
  return key.replace(/[\s_-]+/g, "").toLowerCase();
}

function stripBom(text) {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

// A length in px: a bare number is px, rem and em are read on the 16px root (the
// assumption the ports' own readers make of a stylesheet's type scale), and
// anything else - a keyword, a percentage, a calculation - is unreadable here.
function normalizeLength(value) {
  const m = /^(\d+(?:\.\d+)?)(px|rem|em)?$/i.exec(value.trim());
  if (!m) return null;
  return Number(m[1]) * (m[2] && /^(?:rem|em)$/i.test(m[2]) ? 16 : 1);
}

// #RGB, #RGBA, #RRGGBB and #AARRGGBB to six-digit uppercase hex, or null.
function normalizeHex(value) {
  let hex = value.trim().replace(/^#/, "").replace(/^0x/i, "");
  if (hex.length === 10 && hex.slice(0, 2).toLowerCase() === "ff") hex = hex.slice(2);
  if (hex.length === 8) hex = hex.slice(0, 6);
  if (hex.length === 4) hex = hex.slice(0, 3).split("").map((c) => c + c).join("");
  if (hex.length === 3) hex = hex.split("").map((c) => c + c).join("");
  return hex.length === 6 ? hex.toUpperCase() : null;
}

// rgb()/rgba() to six-digit uppercase hex, or null. Channels are numbers or
// percentages, comma- or space-separated; the alpha is dropped, because a token
// is documented once whatever it is drawn at.
function normalizeRgb(token) {
  const call = /^rgba?\(([^)]*)\)$/i.exec(token.trim());
  if (!call) return null;
  const parts = call[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const channel = (v) => {
    const pct = v.endsWith("%");
    const n = Number(v.replace(/%$/, ""));
    if (Number.isNaN(n)) return null;
    return Math.round(Math.min(255, Math.max(0, pct ? (n * 255) / 100 : n)));
  };
  const hex = parts.slice(0, 3).map(channel).map((v) => (v === null ? null : v.toString(16).padStart(2, "0")));
  return hex.every((v) => typeof v === "string") ? hex.join("").toUpperCase() : null;
}

function hslToHex(h, s, l) {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const hp = (((h % 360) + 360) % 360) / 60;
  const x = c * (1 - Math.abs((hp % 2) - 1));
  const rgb = hp < 1 ? [c, x, 0] : hp < 2 ? [x, c, 0] : hp < 3 ? [0, c, x]
    : hp < 4 ? [0, x, c] : hp < 5 ? [x, 0, c] : [c, 0, x];
  const m = l - c / 2;
  return rgb.map((v) => Math.round((v + m) * 255).toString(16).padStart(2, "0")).join("").toUpperCase();
}

// hsl()/hsla() to six-digit uppercase hex, or null. The hue may carry an angle
// unit and saturation and lightness may be percentages.
function normalizeHsl(token) {
  const call = /^hsla?\(([^)]*)\)$/i.exec(token.trim());
  if (!call) return null;
  const parts = call[1].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const unit = /(deg|grad|rad|turn)$/i.exec(parts[0]);
  const scale = { deg: 1, turn: 360, rad: 180 / Math.PI, grad: 0.9 }[(unit ? unit[1] : "deg").toLowerCase()] || 1;
  const h = Number(parts[0].replace(/(deg|grad|rad|turn)$/i, "")) * scale;
  const s = Number(parts[1].replace(/%$/, "")) / 100;
  const l = Number(parts[2].replace(/%$/, "")) / 100;
  if ([h, s, l].some(Number.isNaN)) return null;
  return hslToHex(h, s, l);
}

// oklch()/oklab() to six-digit uppercase hex, or null. Written for modern
// stylesheets that state a token in one of them: L, C and H (or a, b) are read
// as specified, chroma is floored at zero, and a color outside sRGB is clamped
// into it rather than dropped. `none` reads as 0.
function normalizeOk(token) {
  const call = /^ok(lch|lab)\(([^)]*)\)$/i.exec(token.trim());
  if (!call) return null;
  const space = call[1].toLowerCase();
  const parts = call[2].split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3) return null;
  const value = (v) => (v.toLowerCase() === "none" ? 0 : Number(v.replace(/%$/, "")));
  const L = Math.min(1, Math.max(0, value(parts[0])));
  if (L === 0) return "000000";
  if (L === 1) return "FFFFFF";
  let a, b;
  if (space === "lch") {
    const unit = /(deg|grad|rad|turn)$/i.exec(parts[2]);
    const scale = { deg: 1, turn: 360, rad: 180 / Math.PI, grad: 0.9 }[(unit ? unit[1] : "deg").toLowerCase()] || 1;
    const chroma = Math.max(0, value(parts[1]));
    const h = Number(parts[2].replace(/(deg|grad|rad|turn)$/i, "")) * scale * (Math.PI / 180);
    [a, b] = [chroma * Math.cos(h), chroma * Math.sin(h)];
  } else {
    [a, b] = [value(parts[1]), value(parts[2])];
  }
  const lc = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const mc = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const sc = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const to255 = (v) => {
    const gamma = v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
    return Math.round(Math.min(1, Math.max(0, gamma)) * 255).toString(16).padStart(2, "0");
  };
  return (to255(4.0767416621 * lc - 3.3077115913 * mc + 0.2309699292 * sc)
    + to255(-1.2684380046 * lc + 2.6097574011 * mc - 0.3413193965 * sc)
    + to255(-0.0041960863 * lc - 0.7034186147 * mc + 1.7076147009 * sc)).toUpperCase();
}

// One color value to six-digit uppercase hex, or null when it is not a color
// this reader can read: hex, rgb()/rgba(), hsl()/hsla(), oklch()/oklab(), or a
// CSS named color. It is the one value every documented and every stated color
// is compared as, so `#663399`, `rgb(102 51 153)` and `rebeccapurple` are one
// token.
function normalizeColorToken(token) {
  const text = String(token).trim().replace(/^["']|["']$/g, "");
  if (!text) return null;
  if (/^#|^0x/i.test(text)) return normalizeHex(text);
  // A documented color may be written as a bare six-digit hex, with no hash:
  // this reader hands every color back as one, and that form is what the
  // documented set is stored as.
  if (/^[0-9a-fA-F]{6}$/.test(text)) return normalizeHex(text);
  if (/^rgba?\(/i.test(text)) return normalizeRgb(text);
  if (/^hsla?\(/i.test(text)) return normalizeHsl(text);
  if (/^ok(?:lch|lab)\(/i.test(text)) return normalizeOk(text);
  return CSS_NAMED_COLORS[text.toLowerCase()] || null;
}

// A font family name to the one form it is compared in: quotes stripped,
// whitespace collapsed, case folded and diacritics removed, so a project that
// writes "Söhne" in its design file and `family=Sohne` in a font link is
// charging nothing.
function normalizeFontName(name) {
  return String(name)
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/\s+/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

// The nearest `.tastecheck/design.md` at or above `root`, then the one in the
// current directory as the last fallback - the same search context.js does, so a
// project's context and its tokens are found from the same place.
function designFileFor(root) {
  const candidates = [];
  for (let dir = path.resolve(root); ; dir = path.dirname(dir)) {
    candidates.push(path.join(dir, DESIGN_DIR, DESIGN_FILE));
    if (path.dirname(dir) === dir) break;
  }
  candidates.push(path.join(process.cwd(), DESIGN_DIR, DESIGN_FILE));
  for (const file of candidates) {
    try {
      if (fs.statSync(file).isFile()) return file;
    } catch {
      // Not there, or not a readable file: keep looking.
    }
  }
  return null;
}

// Parse the file's text into { fonts, sizes, colors, radii, problems }. Every
// problem is collected, so one run names every bad token line instead of the
// first one only. Sizes and radii come back in px (rem and em on the 16px root),
// colors as six-digit uppercase hex, fonts as the person wrote them.
function parseDesign(text, file) {
  const lines = stripBom(text).split(/\r\n|\r|\n/);
  const fonts = [];
  const sizes = [];
  const colors = [];
  const radii = [];
  const problems = [];
  let section = "";
  // The opening marker of a fenced code block, or null outside one: a pasted
  // example is prose, and a fence inside the tokens section holds token lines.
  let fence = null;

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i];
    const lineNo = i + 1;
    const at = (message) => `${file}: line ${lineNo}: ${message}`;

    if (fence !== null) {
      if (/^\s{0,3}(?:`{3,}|~{3,})\s*$/.test(raw) && raw.trim()[0] === fence[0]) fence = null;
      else readEntry(raw.trim(), at);
      continue;
    }
    const fenceOpen = /^\s{0,3}(`{3,}|~{3,})/.exec(raw);
    if (fenceOpen) {
      fence = fenceOpen[1];
      continue;
    }
    const heading = HEADING_RE.exec(raw);
    if (heading) {
      section = heading[1].trim();
      continue;
    }
    // Only a section that names tokens is machine-read, and only its bullets
    // are: the rest is prose, exactly as only the bullets of a waivers section
    // are read by context.md. A fenced block inside that section is a list of
      // token lines, which is why a fence is entered wherever it appears.
    if (!raw.trim() || !/token/i.test(section)) continue;
    const bullet = BULLET_RE.exec(raw);
    if (bullet) readEntry(bullet[1], at);
  }
  return { fonts, sizes, colors, radii, problems };

  // One machine-readable line: `<kind>: <values>`, with the values comma-separated.
  function readEntry(body, at) {
    const m = ENTRY_RE.exec(body);
    if (!m) {
      problems.push(at(`not a token entry. Write \`- <font|size|color|radius>: <values>\`.`));
      return;
    }
    const kind = DESIGN_KINDS[normalizeKey(m[1])];
    if (!kind) {
      problems.push(at(`unknown token kind "${m[1].trim()}". It is one of font, size, color or radius.`));
      return;
    }
    const values = m[2].split(",").map((v) => v.trim().replace(/^["']|["']$/g, "")).filter(Boolean);
    if (!values.length) {
      problems.push(at(`the ${m[1].trim()} entry names no value.`));
      return;
    }
    if (kind === "fonts") {
      for (const value of values) {
        if (CSS_GENERIC_FAMILIES.has(normalizeFontName(value))) {
          problems.push(at(`"${value}" is a CSS keyword, not a family. Name the families the design system uses.`));
          continue;
        }
        fonts.push(value);
      }
      return;
    }
    if (kind === "sizes" || kind === "radii") {
      const list = kind === "sizes" ? sizes : radii;
      for (const value of values) {
        const px = normalizeLength(value);
        if (px === null) {
          problems.push(at(`"${value}" is not a size this reader can read. Use a number, or one with px, rem or em.`));
          continue;
        }
        list.push(px);
      }
      return;
    }
    for (const value of values) {
      const hex = normalizeColorToken(value);
      if (hex === null) {
        problems.push(at(`"${value}" is not a color this reader can read. Use hex, rgb()/hsl(), oklch(), or a CSS color name.`));
        continue;
      }
      colors.push(hex);
    }
  }
}

// Read `.tastecheck/design.md` for a project.
//
// `dir` is the directory to look from (a scan target, or a project root). Returns
// `{ path, fonts, sizes, colors, radii }` - four arrays of documented values,
// any of which is empty when the file documents none of that kind - or null when
// there is no design file. Throws when the file holds a line that cannot be
// read, so a documented ramp the engine silently lost is a loud failure naming
// the file and the line instead of a quiet drift charge everywhere.
function loadDesign(dir) {
  const file = designFileFor(dir);
  if (file === null) return null;
  let text;
  try {
    text = fs.readFileSync(file, "utf8");
  } catch (err) {
    if (err.code === "ENOENT" || err.code === "ENOTDIR") return null;
    throw new Error(`Could not read design file ${file}: ${err.message}`);
  }
  const parsed = parseDesign(text, file);
  if (parsed.problems.length) {
    throw new Error(
      `${file}: the design file has ${parsed.problems.length === 1 ? "a problem" : `${parsed.problems.length} problems`}:\n`
      + parsed.problems.join("\n"),
    );
  }
  return {
    path: file,
    fonts: [...new Set(parsed.fonts.map(normalizeFontName))],
    sizes: [...new Set(parsed.sizes)].sort((a, b) => a - b),
    colors: [...new Set(parsed.colors)].sort(),
    radii: [...new Set(parsed.radii)].sort((a, b) => a - b),
  };
}

module.exports = {
  DESIGN_DIR,
  DESIGN_FILE,
  CSS_NAMED_COLORS,
  CSS_GENERIC_FAMILIES,
  designFileFor,
  parseDesign,
  loadDesign,
  normalizeColorToken,
  normalizeFontName,
  normalizeLength,
  normalizeHex,
};