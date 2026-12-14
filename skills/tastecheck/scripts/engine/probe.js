/* DOM probe for tastecheck. One pass over a rendered page, one JSON result.
   Browser: window.tastecheckProbe(options). Node with a DOM: module.exports is the same function.
   options: root   CSS selector to measure (default: the open dialog, else the body)
            vocab  project words that should not appear in product copy (strings)
            minTarget  smallest pointer target in px (default 24)
   It reads the page and changes nothing. A hit is a lead: confirm it on the screen. */
(function (g) {
  var CONTROLS = "button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=switch],[tabindex]:not([tabindex='-1'])";
  var SEMANTIC = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION)$/;
  var VOCAB = /\bQ-\d+\b|\bTBD\b|\bTODO\b|lorem ipsum|\bassumption\b|mock-?up\)/i;

  // Capture script errors during page load (browser only)
  var globalScriptErrors = [];
  if (typeof g.addEventListener === "function") {
    var originalError = g.console.error;
    g.console.error = function () {
      var args = [].slice.call(arguments).map(function (a) { return String(a); });
      globalScriptErrors.push(args.join(" "));
      return originalError.apply(g.console, arguments);
    };
    g.addEventListener("error", function (e) {
      globalScriptErrors.push(e.message + " at " + (e.filename || "") + ":" + (e.lineno || 0));
    });
  }

  function probe(options) {
    var o = options || {};
    var doc = g.document;
    var root = (o.root && doc.querySelector(o.root)) || doc.querySelector("dialog[open]") || doc.body;
    var min = o.minTarget || 24;
    // Allow injecting script errors for testing (Task V2-12)
    var scriptErrors = o.scriptErrors || globalScriptErrors;
    var words = (o.vocab || []).map(function (w) { return String(w).toLowerCase(); });
    var cs = function (e) { return g.getComputedStyle(e); };
    var box = function (e) { return e.getBoundingClientRect(); };
    var vis = function (e) { var r = box(e), s = cs(e); return r.width > 0 && r.height > 0 && s.visibility !== "hidden" && s.display !== "none"; };
    var all = function (sel) { return [].slice.call(root.querySelectorAll(sel)).filter(vis); };
    var label = function (e) { return e.tagName.toLowerCase() + (e.className && typeof e.className === "string" ? "." + e.className.trim().split(/\s+/)[0] : ""); };
    var name = function (e) {
      var l = e.getAttribute("aria-labelledby"), t = l && doc.getElementById(l.split(" ")[0]);
      return (e.getAttribute("aria-label") || (t && t.textContent) || e.textContent || e.value || e.getAttribute("title") || (e.labels && e.labels[0] && e.labels[0].textContent) || "").trim();
    };

    var controls = all(CONTROLS);
    var R = { viewport: [g.innerWidth, g.innerHeight], controls: controls.length };
    R.noName = controls.filter(function (e) { return !name(e); }).map(function (e) { return e.outerHTML.slice(0, 100); });
    R.small = controls.filter(function (e) { var r = box(e); return r.width < min || r.height < min; })
      .map(function (e) { var r = box(e); return name(e).slice(0, 24) + " " + Math.round(r.width) + "x" + Math.round(r.height); });
    R.positiveTabindex = all("[tabindex]").filter(function (e) { return parseInt(e.getAttribute("tabindex"), 10) > 0; }).length;
    R.imgNoAlt = all("img").filter(function (e) { return e.getAttribute("alt") === null; }).length;
    R.h1 = all("h1").length;
    var seen = {};
    controls.forEach(function (e) { if (/^(BUTTON|A)$/.test(e.tagName)) { var k = e.tagName + ":" + name(e); seen[k] = (seen[k] || 0) + 1; } });
    R.dupNames = Object.keys(seen).filter(function (k) { return seen[k] > 1; }).map(function (k) { return k + " x" + seen[k]; }).slice(0, 8);
    R.clickableNonControls = all("*").filter(function (e) {
      return !SEMANTIC.test(e.tagName) && !e.getAttribute("role") && cs(e).cursor === "pointer" && !e.closest("button,a,summary,label,[role=button]") &&
        !(e.parentElement && cs(e.parentElement).cursor === "pointer");
    }).map(label).slice(0, 8);
    R.clipped = all("*").filter(function (e) {
      return !e.children.length && e.textContent.trim() && cs(e).textOverflow === "ellipsis" && e.scrollWidth > e.clientWidth + 1 && !e.getAttribute("title");
    }).map(function (e) { return e.textContent.trim().slice(0, 40); }).slice(0, 8);

    // overflow: what pushes the page wider than the window
    var W = g.innerWidth;
    R.pageOverflow = doc.documentElement.scrollWidth - W;
    R.overflowOffenders = [].slice.call(doc.body.querySelectorAll("*")).filter(function (e) { var r = box(e); return r.width > 0 && r.right > W + 0.5; })
      .slice(0, 8).map(function (e) { return label(e) + " right=" + Math.round(box(e).right) + " " + cs(e).position + (e.closest("[style*='overflow']") ? " in-scroller?" : ""); });

    // meaning by color alone: aria-hidden groups of empty, equal boxes with different fills
    R.meaningAlone = all("[aria-hidden=true]").filter(function (e) {
      var k = [].slice.call(e.children);
      if (k.length < 3 || e.textContent.trim()) return false;
      var fills = {};
      k.forEach(function (c) { fills[cs(c).backgroundColor] = 1; });
      return Object.keys(fills).length > 1;
    }).map(label).slice(0, 5);
    var tips = all("[data-tip],[data-tooltip]");
    R.tooltips = {
      total: tips.length,
      onControl: tips.filter(function (e) { return e.matches(CONTROLS); }).length,
      insideControl: tips.filter(function (e) { return !e.matches(CONTROLS) && e.closest(CONTROLS); }).length
    };

    // justified-text: elements with text-align: justify and substantial text content
    R.justifiedText = all("*").filter(function (e) {
      return e.textContent.trim().length >= 40 && cs(e).textAlign === "justify";
    }).map(function (e) { return label(e) + " " + e.textContent.trim().slice(0, 60); }).slice(0, 8);

    // tight-leading: elements where line-height < 1.3 * font-size
    R.tightLeading = all("*").filter(function (e) {
      var s = cs(e);
      var fs = parseFloat(s.fontSize);
      var lh = s.lineHeight;
      if (!fs || lh === "normal") return false;
      var lhPx = parseFloat(lh);
      if (isNaN(lhPx)) return false;
      return lhPx < fs * 1.3 && e.textContent.trim().length >= 20;
    }).map(function (e) { return label(e) + " lh=" + Math.round(parseFloat(cs(e).lineHeight)) + "px fs=" + Math.round(parseFloat(cs(e).fontSize)) + "px"; }).slice(0, 8);

    // cramped-padding: text nodes too close to container edge (less than 8px from border box)
    R.crampedPadding = [];
    var textWalker = doc.createTreeWalker(root, 4);
    for (var n; (n = textWalker.nextNode());) {
      var t = n.nodeValue.trim(), e = n.parentElement;
      if (!t || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vis(e) || e.closest("[disabled],[aria-disabled=true]")) continue;
      var s = cs(e);
      var r = box(e);
      var pr = e.parentElement ? box(e.parentElement) : null;
      if (pr) {
        var leftGap = r.left - pr.left;
        var rightGap = pr.right - r.right;
        var topGap = r.top - pr.top;
        var bottomGap = pr.bottom - r.bottom;
        var minGap = Math.min(leftGap, rightGap, topGap, bottomGap);
        if (minGap < 8 && (s.borderLeftWidth !== "0px" || s.borderRightWidth !== "0px" || s.borderTopWidth !== "0px" || s.borderBottomWidth !== "0px" || s.backgroundColor !== "rgba(0, 0, 0, 0)" && s.backgroundColor !== "transparent")) {
          R.crampedPadding.push(label(e) + " gap=" + Math.round(minGap) + "px");
        }
      }
    }
    R.crampedPadding = R.crampedPadding.slice(0, 8);

    // line-length: measure character count per rendered line for text blocks
    R.lineLengths = [];
    var lineWalker = doc.createTreeWalker(root, 4);
    for (var n2; (n2 = lineWalker.nextNode());) {
      var t2 = n2.nodeValue.trim(), e2 = n2.parentElement;
      if (!t2 || !e2 || /^(SCRIPT|STYLE|NOSCRIPT|BR|HR|IMG|INPUT)$/.test(e2.tagName) || !vis(e2)) continue;
      var s2 = cs(e2);
      var fs2 = parseFloat(s2.fontSize);
      var lh2 = s2.lineHeight;
      if (!fs2 || lh2 === "normal") continue;
      var lhPx2 = parseFloat(lh2);
      if (isNaN(lhPx2)) continue;
      var r2 = box(e2);
      if (r2.width <= 0) continue;
      // Estimate chars per line: container width / (font-size * 0.6 avg char width)
      var avgCharWidth = fs2 * 0.6;
      var charsPerLine = Math.round(r2.width / avgCharWidth);
      if (charsPerLine > 80) {
        R.lineLengths.push(label(e2) + " chars=" + charsPerLine + " width=" + Math.round(r2.width) + "px fs=" + Math.round(fs2) + "px");
      }
    }
    R.lineLengths = R.lineLengths.slice(0, 8);

    // straggler: detect last line of paragraph with single word
    R.stragglers = [];
    var stragglerWalker = doc.createTreeWalker(root, 4);
    for (var n3; (n3 = stragglerWalker.nextNode());) {
      var t3 = n3.nodeValue.trim(), e3 = n3.parentElement;
      if (!t3 || !e3 || /^(SCRIPT|STYLE|NOSCRIPT|BR|HR|IMG|INPUT)$/.test(e3.tagName) || !vis(e3)) continue;
      var s3 = cs(e3);
      // Only check block-level text containers (p, div, li, etc.)
      if (!/^(P|DIV|LI|ARTICLE|SECTION|BLOCKQUOTE|FIGCAPTION|TD|TH|SPAN|H[1-6])$/i.test(e3.tagName)) continue;
      var r3 = box(e3);
      if (r3.width <= 0 || r3.height <= 0) continue;
      var fs3 = parseFloat(s3.fontSize);
      var lh3 = s3.lineHeight;
      if (!fs3 || lh3 === "normal") continue;
      var lhPx3 = parseFloat(lh3);
      if (isNaN(lhPx3)) continue;
      // Estimate number of lines
      var numLines = Math.max(1, Math.round(r3.height / lhPx3));
      if (numLines < 2) continue; // Need at least 2 lines to have a "last line"
      // Get last line approximate width by measuring the last words
      // Simplified: check if text ends with a short word (single word on last line)
      var lastLineWords = t3.split(/\s+/).filter(Boolean);
      if (lastLineWords.length < 2) continue;
      var lastWord = lastLineWords[lastLineWords.length - 1];
      var secondLastWord = lastLineWords[lastLineWords.length - 2];
      // Heuristic: if last word is short (< 8 chars) and second-last is longer, likely a straggler
      if (lastWord.length <= 8 && secondLastWord.length > lastWord.length) {
        // More precise: estimate last line width
        var avgCharWidth3 = fs3 * 0.6;
        var lastLineEstWidth = lastWord.length * avgCharWidth3;
        var prevLineEstWidth = r3.width * 0.8; // rough estimate
        if (lastLineEstWidth < prevLineEstWidth * 0.5) {
          R.stragglers.push(label(e3) + " last-word=\"" + lastWord + "\" est-width=" + Math.round(lastLineEstWidth) + "px");
        }
      }
    }
    R.stragglers = R.stragglers.slice(0, 8);

    // unbalanced-heading: heading wraps with last line much shorter than previous
    R.unbalancedHeadings = [];
    var headingWalker = doc.createTreeWalker(root, 4);
    for (var n4; (n4 = headingWalker.nextNode());) {
      var t4 = n4.nodeValue.trim(), e4 = n4.parentElement;
      if (!t4 || !e4 || !/^H[1-6]$/i.test(e4.tagName) || !vis(e4)) continue;
      var s4 = cs(e4);
      var r4 = box(e4);
      if (r4.width <= 0 || r4.height <= 0) continue;
      var fs4 = parseFloat(s4.fontSize);
      var lh4 = s4.lineHeight;
      if (!fs4 || lh4 === "normal") continue;
      var lhPx4 = parseFloat(lh4);
      if (isNaN(lhPx4)) continue;
      var numLines4 = Math.max(1, Math.round(r4.height / lhPx4));
      if (numLines4 < 2) continue;
      var words4 = t4.split(/\s+/).filter(Boolean);
      if (words4.length < 2) continue;
      var lastWord4 = words4[words4.length - 1];
      var secondLastWord4 = words4[words4.length - 2];
      if (lastWord4.length <= 8 && secondLastWord4.length > lastWord4.length * 2) {
        var avgCharWidth4 = fs4 * 0.6;
        var lastLineEstWidth4 = lastWord4.length * avgCharWidth4;
        var fullWidth4 = r4.width;
        if (lastLineEstWidth4 < fullWidth4 * 0.4) {
          R.unbalancedHeadings.push(label(e4) + " last-word=\"" + lastWord4 + "\" est-width=" + Math.round(lastLineEstWidth4) + "px full=" + Math.round(fullWidth4) + "px");
        }
      }
    }
    R.unbalancedHeadings = R.unbalancedHeadings.slice(0, 8);

    // heading-rhythm: space above heading vs space below heading
    R.headingRhythm = [];
    var rhythmWalker = doc.createTreeWalker(root, 4);
    for (var n5; (n5 = rhythmWalker.nextNode());) {
      var t5 = n5.nodeValue.trim(), e5 = n5.parentElement;
      if (!t5 || !e5 || !/^H[1-6]$/i.test(e5.tagName) || !vis(e5)) continue;
      var r5 = box(e5);
      var prev = e5.previousElementSibling;
      var next = e5.nextElementSibling;
      var spaceAbove = 0, spaceBelow = 0;
      if (prev) {
        var prevBox = box(prev);
        spaceAbove = r5.top - prevBox.bottom;
      }
      if (next) {
        var nextBox = box(next);
        spaceBelow = nextBox.top - r5.bottom;
      }
      // Also check margins
      var cs5 = cs(e5);
      var mt = parseFloat(cs5.marginTop) || 0;
      var mb = parseFloat(cs5.marginBottom) || 0;
      spaceAbove += mt;
      spaceBelow += mb;
      if (spaceAbove > 0 && spaceBelow > 0 && spaceAbove <= spaceBelow) {
        R.headingRhythm.push(label(e5) + " above=" + Math.round(spaceAbove) + "px below=" + Math.round(spaceBelow) + "px");
      }
    }
    R.headingRhythm = R.headingRhythm.slice(0, 8);

    // Helper to get all elements in the tree (shim doesn't have getElementsByTagName)
    function allElementsIn(root) {
      var out = [];
      function walk(node) {
        // In browser: node.nodeType === 1 (ELEMENT_NODE)
        // In shim: elements have tagName and children array
        if (node.tagName && node.children) out.push(node);
        if (node.childNodes) {
          for (var i = 0; i < node.childNodes.length; i++) {
            walk(node.childNodes[i]);
          }
        }
      }
      walk(root);
      return out;
    }

    // edge-flush-cards: cards in horizontal scroller touching container edge
    R.edgeFlushCards = [];
    var allElements = allElementsIn(root);
    for (var i6 = 0; i6 < allElements.length; i6++) {
      var e6 = allElements[i6];
      if (!vis(e6)) continue;
      var s6 = cs(e6);
      // Check if this is a horizontal scroller
      var isScroller = s6.overflowX === "auto" || s6.overflowX === "scroll" || s6.overflow === "auto" || s6.overflow === "scroll";
      if (!isScroller) continue;
      var scrollerBox = box(e6);
      // Check children for cards
      for (var i = 0; i < e6.children.length; i++) {
        var child = e6.children[i];
        if (!vis(child)) continue;
        var childBox = box(child);
        var csChild = cs(child);
        // Check if child looks like a card (has border, radius, or background)
        var isCard = csChild.borderLeftWidth !== "0px" || csChild.borderRadius !== "0px" || (csChild.backgroundColor !== "rgba(0, 0, 0, 0)" && csChild.backgroundColor !== "transparent");
        if (!isCard) continue;
        // Check if card touches left or right edge of scroller
        var leftGap = childBox.left - scrollerBox.left;
        var rightGap = scrollerBox.right - childBox.right;
        if (leftGap < 8 || rightGap < 8) {
          R.edgeFlushCards.push(label(child) + " in " + label(e6) + " left-gap=" + Math.round(leftGap) + "px right-gap=" + Math.round(rightGap) + "px");
        }
      }
    }
    R.edgeFlushCards = R.edgeFlushCards.slice(0, 8);

    // first-viewport-column-overflow: multi-column layout with one column far past fold
    R.columnOverflows = [];
    var allElements2 = allElementsIn(root);
    for (var i7 = 0; i7 < allElements2.length; i7++) {
      var e7 = allElements2[i7];
      if (!vis(e7)) continue;
      var s7 = cs(e7);
      // Check for multi-column layout (CSS columns or flex/grid with multiple columns)
      var isMultiCol = s7.columnCount && parseInt(s7.columnCount) > 1;
      var isFlexRow = s7.display === "flex" && (s7.flexDirection === "row" || s7.flexDirection === "row-reverse");
      var isGridCols = s7.display === "grid" && s7.gridTemplateColumns && s7.gridTemplateColumns.split(/\s+/).length > 1;
      if (!isMultiCol && !isFlexRow && !isGridCols) continue;
      var containerBox = box(e7);
      var viewportHeight = g.innerHeight;
      var fold = containerBox.top + viewportHeight;
      // Check children (columns)
      for (var j = 0; j < e7.children.length; j++) {
        var col = e7.children[j];
        if (!vis(col)) continue;
        var colBox = box(col);
        // If column extends far past the fold (more than 1.5x viewport height past fold)
        if (colBox.bottom > fold + viewportHeight * 0.5) {
          R.columnOverflows.push(label(col) + " in " + label(e7) + " bottom=" + Math.round(colBox.bottom) + "px fold=" + Math.round(fold) + "px viewport=" + viewportHeight + "px");
        }
      }
    }
    R.columnOverflows = R.columnOverflows.slice(0, 8);

    // script errors captured during load
    R.scriptErrors = scriptErrors.slice(0, 10);

    // text: sizes, contrast, project words, questions in the copy
    var P = function (s) {
      var m = s.match(/rgba?\(([^)]+)\)/), a;
      if (m) { a = m[1].split(/[ ,/]+/).filter(Boolean).map(parseFloat); return [a[0], a[1], a[2], a.length > 3 ? a[3] : 1]; }
      m = s.match(/color\(srgb ([^)]+)\)/);
      if (m) { a = m[1].split(/[ /]+/).filter(Boolean).map(parseFloat); return [a[0] * 255, a[1] * 255, a[2] * 255, a.length > 3 ? a[3] : 1]; }
      return null;
    };
    var over = function (f, b) { var a = f[3]; return [f[0] * a + b[0] * (1 - a), f[1] * a + b[1] * (1 - a), f[2] * a + b[2] * (1 - a), 1]; };
    var bgOf = function (e) {
      var L = [], n, s, c, b = [255, 255, 255, 1], i;
      for (n = e; n; n = n.parentElement) {
        s = cs(n);
        if (s.backgroundImage && s.backgroundImage !== "none") return null;
        c = P(s.backgroundColor);
        if (c && c[3] > 0) { L.push(c); if (c[3] >= 0.99) break; }
      }
      for (i = L.length - 1; i >= 0; i--) b = over(L[i], b);
      return b;
    };
    var lum = function (c) { var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
    var ratio = function (a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
    var opacity = function (e) { var v = 1; for (; e; e = e.parentElement) v *= parseFloat(cs(e).opacity); return v; };

    var fails = {}, sizes = {}, copy = [], questions = [], unchecked = 0, smallText = 0;
    var walker = doc.createTreeWalker(root, 4);
    for (var n; (n = walker.nextNode());) {
      var t = n.nodeValue.trim(), e = n.parentElement;
      if (!t || !e || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName) || !vis(e) || e.closest("[disabled],[aria-disabled=true]")) continue;
      var s = cs(e), fs = parseFloat(s.fontSize);
      sizes[fs] = (sizes[fs] || 0) + 1;
      if (fs < 12) smallText++;
      var fg = P(s.color), bg = bgOf(e);
      if (!fg || !bg) { unchecked++; }
      else {
        fg[3] *= opacity(e);
        var rt = ratio(over(fg, bg), bg), big = fs >= 24 || (fs >= 18.66 && parseInt(s.fontWeight, 10) >= 700);
        if (rt < (big ? 3 : 4.5)) {
          var key = s.color + "|" + bg.map(Math.round).join(",") + "|" + fs;
          (fails[key] = fails[key] || { n: 0, ratio: +rt.toFixed(2), size: fs, color: s.color, bg: bg.map(Math.round).join(","), sample: t.slice(0, 34) }).n++;
        }
      }
      var low = t.toLowerCase();
      if (VOCAB.test(t) || words.some(function (w) { return low.indexOf(w) >= 0; })) copy.push(t.slice(0, 80));
      if (/\?$/.test(t) && t.length <= 120 && !e.closest("h1,h2,h3,h4,h5,h6,button,a,summary,label,legend")) questions.push(t.slice(0, 80));
    }
    R.sizes = sizes;
    R.smallText = smallText;
    R.contrastFailTotal = Object.keys(fails).reduce(function (a, k) { return a + fails[k].n; }, 0);
    R.contrastFails = Object.keys(fails).map(function (k) { return fails[k]; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    R.contrastUnchecked = unchecked;
    R.copy = copy.slice(0, 12);
    R.questionsInCopy = questions.slice(0, 10);
    return R;
  }

  if (typeof module !== "undefined" && module.exports) module.exports = probe;
  else g.tastecheckProbe = probe;
})(typeof window !== "undefined" ? window : globalThis);