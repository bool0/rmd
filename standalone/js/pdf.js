/* rmd · 渲染后的预览 DOM → PDF（pdfmake）。页面按 reMarkable 3:4 屏幕，右侧留批注栏，带页码与目录书签。 */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;

  // reMarkable 2：1404x1872 px @ 226 dpi ≈ 447 x 596 pt；Paper Pro 同为 3:4
  const PAGE_W = 447, PAGE_H = 596;
  RMD.PAGE = { w: PAGE_W, h: PAGE_H };

  /** 批注区版面。notes = {side: none|left|right|top|bottom|cornell, size: 占页宽/高的百分比, pattern: blank|lines|grid|dots}
   *  返回正文页边距 [左, 上, 右, 下]、批注区矩形和分隔线。康奈尔：左侧线索栏 + 底部总结栏。 */
  RMD.pageLayout = notes => {
    const base = [30, 30, 30, 34], gap = 18;
    const side = notes.side || "none";
    const frac = Math.min(50, Math.max(5, notes.size || 22)) / 100;
    const m = base.slice(), areas = [], seps = [];
    const W = PAGE_W, H = PAGE_H;
    const leftCol = () => {
      const w = Math.round(W * frac);
      m[0] = w + gap;
      return w;
    };
    if (side === "left") {
      const w = leftCol();
      areas.push({ x: 0, y: 0, w, h: H });
      seps.push([w + gap / 2, 24, w + gap / 2, H - 24]);
    } else if (side === "right") {
      const w = Math.round(W * frac);
      m[2] = w + gap;
      areas.push({ x: W - w, y: 0, w, h: H });
      seps.push([W - w - gap / 2, 24, W - w - gap / 2, H - 24]);
    } else if (side === "top") {
      const h = Math.round(H * frac);
      m[1] = h + gap;
      areas.push({ x: 0, y: 0, w: W, h });
      seps.push([24, h + gap / 2, W - 24, h + gap / 2]);
    } else if (side === "bottom") {
      const h = Math.round(H * frac);
      m[3] = h + gap;
      areas.push({ x: 0, y: H - h, w: W, h });
      seps.push([24, H - h - gap / 2, W - 24, H - h - gap / 2]);
    } else if (side === "cornell") {
      const w = leftCol();
      const h = Math.round(H * frac * 0.7);
      m[3] = h + gap;
      const yS = H - h - gap / 2;
      areas.push({ x: 0, y: 0, w, h: yS - gap / 2 }, { x: 0, y: H - h, w: W, h });
      seps.push([w + gap / 2, 24, w + gap / 2, yS], [24, yS, W - 24, yS]);
    }
    return { margins: m, areas, seps, pattern: notes.pattern || "blank" };
  };

  function patternCanvas(layout) {
    const out = [];
    const C = "#d5d5d5";
    for (const [x1, y1, x2, y2] of layout.seps) out.push({ type: "line", x1, y1, x2, y2, lineWidth: 0.6, lineColor: "#a8a8a8" });
    const pad = 14;
    for (const a of layout.areas) {
      const x0 = a.x + pad, x1 = a.x + a.w - pad, y0 = a.y + pad, y1 = a.y + a.h - pad;
      if (x1 - x0 < 10 || y1 - y0 < 10) continue;
      if (layout.pattern === "lines") {
        for (let y = y0 + 8; y <= y1; y += 22) out.push({ type: "line", x1: x0, y1: y, x2: x1, y2: y, lineWidth: 0.35, lineColor: C });
      } else if (layout.pattern === "grid") {
        const g = 14.17;   // 5 mm
        for (let y = y0; y <= y1 + 0.1; y += g) out.push({ type: "line", x1: x0, y1: y, x2: x0 + Math.floor((x1 - x0) / g) * g, y2: y, lineWidth: 0.3, lineColor: C });
        for (let x = x0; x <= x1 + 0.1; x += g) out.push({ type: "line", x1: x, y1: y0, x2: x, y2: y0 + Math.floor((y1 - y0) / g) * g, lineWidth: 0.3, lineColor: C });
      } else if (layout.pattern === "dots") {
        const g = 14.17;
        for (let y = y0; y <= y1; y += g) for (let x = x0; x <= x1; x += g) out.push({ type: "ellipse", x, y, r1: 0.7, r2: 0.7, color: "#b5b5b5" });
      }
    }
    return out;
  }

  // ---------------------------------------------------------------- 字体
  let fontsReady = null;
  const cover = {};
  function bitset(ranges) {
    const bits = new Uint8Array(0x30000 >> 3);
    for (const [a, b] of ranges) for (let c = a; c <= b && c < 0x30000; c++) bits[c >> 3] |= 1 << (c & 7);
    return cp => cp < 0x30000 && (bits[cp >> 3] >> (cp & 7)) & 1;
  }
  RMD.initPdf = () => fontsReady || (fontsReady = (async () => {
    await RMD.loadScriptAsset("pdfmake");
    const files = { NotoR: "NotoR.otf", NotoB: "NotoB.otf", Sans: "Sans.ttf", SansB: "SansB.ttf", SansI: "SansI.ttf",
      SansBI: "SansBI.ttf", Mono: "Mono.ttf", MonoB: "MonoB.ttf" };
    const vfs = {};
    for (const [k, f] of Object.entries(files)) vfs[f] = RMD.assetB64("font-" + k);
    window.pdfMake.vfs = vfs;
    window.pdfMake.fonts = {
      Noto: { normal: "NotoR.otf", bold: "NotoB.otf", italics: "NotoR.otf", bolditalics: "NotoB.otf" },
      NotoX: { normal: "NotoR.otf", bold: "NotoR.otf", italics: "NotoR.otf", bolditalics: "NotoR.otf" },
      Sans: { normal: "Sans.ttf", bold: "SansB.ttf", italics: "SansI.ttf", bolditalics: "SansBI.ttf" },
      Mono: { normal: "Mono.ttf", bold: "MonoB.ttf", italics: "Mono.ttf", bolditalics: "MonoB.ttf" },
    };
    const cov = JSON.parse(document.getElementById("font-coverage").textContent);
    for (const [k, ranges] of Object.entries(cov)) cover[k] = bitset(ranges);
  })());

  const isCJK = cp => (cp >= 0x2e80 && cp <= 0x9fff) || (cp >= 0xf900 && cp <= 0xfaff) || (cp >= 0xff00 && cp <= 0xffef) || cp >= 0x20000;
  function familyFor(cp, st) {
    if (st.mono && cover.Mono(cp) && !isCJK(cp)) return "Mono";
    if (st.italics && !isCJK(cp) && cover.SansI(cp)) return "Sans";
    if (cover.NotoR(cp)) return st.bold && !cover.NotoB(cp) ? "NotoX" : "Noto";
    if (cover.Sans(cp)) return "Sans";
    return "Noto";
  }
  /** 一段带样式的文字按字体覆盖拆成多段 */
  function splitByFont(text, st) {
    const out = [];
    let cur = "", fam = null;
    const chars = [...text];
    const latin = c => !!c && /[A-Za-z0-9.,;:!?)\]]/.test(c);
    chars.forEach((ch, k) => {
      const cp = ch.codePointAt(0);
      let f = cp === 0x20 || cp === 0xa0 ? (fam || "Noto") : familyFor(cp, st);
      // 弯引号：挨着西文时用西文字形，否则用中文全角字形
      if (/[‘’“”]/.test(ch) && (latin(chars[k - 1]) || latin(chars[k + 1]))) f = st.mono ? "Mono" : "Sans";
      if (f !== fam && cur) { out.push(make(cur, fam, st)); cur = ""; }
      fam = f;
      cur += ch;
    });
    if (cur) out.push(make(cur, fam, st));
    return out;
  }
  function make(text, font, st) {
    const t = { text, font };
    if (st.bold) t.bold = true;
    if (st.italics) t.italics = true;
    if (st.sup) t.sup = true;
    if (st.sub) t.sub = true;
    if (st.decoration) t.decoration = st.decoration;
    if (st.link) t.link = st.link;
    if (st.background) t.background = st.background;
    if (st.color) t.color = st.color;
    if (st.fontSize) t.fontSize = st.fontSize;
    return t;
  }

  // ---------------------------------------------------------------- DOM → pdfmake
  const BLOCK = new Set("P H1 H2 H3 H4 H5 H6 UL OL DL DT DD LI PRE BLOCKQUOTE TABLE THEAD TBODY TFOOT TR HR DIV SECTION ARTICLE FIGURE FIGCAPTION HEADER FOOTER NAV MAIN ASIDE DETAILS SUMMARY CENTER ADDRESS".split(" "));
  const isBlock = el => el.nodeType === 1 && (BLOCK.has(el.tagName) || el.classList.contains("math-display") ||
    (el.tagName === "IMG" && !el.closest("p,li,td,th")));

  class Builder {
    constructor(opts) {
      this.fs = opts.fontSize;
      const [l, , r] = RMD.pageLayout(opts.notes).margins;
      this.width = PAGE_W - l - r;
      this.headings = [];
      this.exPt = this.fs * 0.45;
    }

    // ---- 行内
    runs(node, st = {}, out = []) {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) {
          const t = st.pre ? n.data : n.data.replace(/\s+/g, " ");
          if (t) out.push({ text: t, st });
          continue;
        }
        if (n.nodeType !== 1) continue;
        const tag = n.tagName;
        if (n.classList.contains("rmd-math")) {
          for (const r of RMD.texToRuns(n.dataset.tex))
            out.push({ text: r.text, st: { ...st, italics: st.italics || r.italics, bold: st.bold || r.bold, sup: st.sup || r.sup, sub: st.sub || r.sub } });
          continue;
        }
        if (n.classList.contains("footnote-backref")) continue;
        if (tag === "BR") { out.push({ text: "\n", st }); continue; }
        if (tag === "INPUT") { out.push({ text: n.checked || n.hasAttribute("checked") ? "☑ " : "☐ ", st }); continue; }
        if (tag === "IMG") { out.push({ text: `[${n.alt || "image"}]`, st: { ...st, color: "#666" } }); continue; }
        if (tag === "SVG" || tag === "svg") continue;
        const s2 = { ...st };
        if (tag === "STRONG" || tag === "B" || tag === "TH") s2.bold = true;
        if (tag === "EM" || tag === "I" || tag === "CITE" || tag === "VAR") s2.italics = true;
        if (tag === "CODE" || tag === "KBD" || tag === "SAMP" || tag === "TT") { s2.mono = true; if (!st.pre) s2.background = "#e8e8e8"; }
        if (tag === "DEL" || tag === "S" || tag === "STRIKE") s2.decoration = "lineThrough";
        if (tag === "U" || tag === "INS") s2.decoration = "underline";
        if (tag === "SUP") s2.sup = true;
        if (tag === "SUB") s2.sub = true;
        if (tag === "MARK") s2.background = "#dddddd";
        if (tag === "Q") { out.push({ text: "“", st }); this.runs(n, s2, out); out.push({ text: "”", st }); continue; }
        if (tag === "A") {
          const h = n.getAttribute("href") || "";
          if (/^(https?|mailto):/i.test(h)) { s2.link = h; s2.decoration = "underline"; }
        }
        if (n.classList.contains("caption")) s2.fontSize = this.fs * 0.9;
        if (n.classList.contains("cite") || n.classList.contains("ref")) s2.color = "#333";
        this.runs(n, s2, out);
      }
      return out;
    }
    textNode(runs, extra = {}) {
      // 去掉首尾空白
      while (runs.length && !runs[0].text.trim() && runs[0].text !== "\n") runs.shift();
      while (runs.length && !runs[runs.length - 1].text.trim()) runs.pop();
      if (!runs.length) return null;
      runs[0] = { ...runs[0], text: runs[0].text.replace(/^\s+/, "") };
      const last = runs.length - 1;
      runs[last] = { ...runs[last], text: runs[last].text.replace(/\s+$/, "") };
      const text = [];
      for (const r of runs) text.push(...splitByFont(r.text, r.st));
      return { text, ...extra };
    }

    // ---- 块级
    blocks(el) {
      const out = [];
      let pending = null;
      const flush = () => {
        if (pending) { const t = this.textNode(pending, { margin: [0, 0, 0, this.fs * 0.5] }); if (t) out.push(t); pending = null; }
      };
      for (const n of el.childNodes) {
        if (n.nodeType === 3 || (n.nodeType === 1 && !isBlock(n))) {
          if (n.nodeType === 3 && !n.data.trim() && !pending) continue;
          pending = pending || [];
          if (n.nodeType === 3) pending.push({ text: n.data.replace(/\s+/g, " "), st: {} });
          else this.runs({ childNodes: [n] }, {}, pending);
          continue;
        }
        if (n.nodeType !== 1) continue;
        flush();
        out.push(...this.block(n));
      }
      flush();
      return out;
    }
    block(n) {
      const tag = n.tagName, fs = this.fs;
      if (n.classList.contains("math-display")) return this.displayMath(n);
      if (/^H[1-6]$/.test(tag)) return this.heading(n, +tag[1]);
      if (tag === "P") {
        const only = [...n.childNodes].filter(c => c.nodeType === 1 || c.data.trim());
        if (only.length === 1 && only[0].tagName === "IMG") return this.image(only[0]);
        const center = n.classList.contains("author") || n.classList.contains("date") || n.classList.contains("qed") ? (n.classList.contains("qed") ? "right" : "center") : undefined;
        const t = this.textNode(this.runs(n), { margin: [0, 0, 0, fs * 0.6], alignment: center || "justify" });
        return t ? [t] : [];
      }
      if (tag === "UL" || tag === "OL") return [this.list(n)];
      if (tag === "DL") return this.dl(n);
      if (tag === "PRE") return [this.pre(n)];
      if (tag === "BLOCKQUOTE") return [this.quote(n)];
      if (tag === "TABLE") return [this.table(n)];
      if (tag === "HR") return [this.rule(n.classList.contains("footnotes-sep") ? 0.5 : 0.8, "#555", [0, fs * 0.6, 0, fs * 0.6])];
      if (tag === "IMG") return this.image(n);
      if (tag === "SECTION" && n.classList.contains("slide")) return [{ stack: this.blocks(n), pageBreak: n.previousElementSibling ? "before" : undefined }];
      const inner = this.blocks(n);
      if (!inner.length) return [];
      if (n.classList.contains("figure") || n.classList.contains("center") || n.classList.contains("caption")) return [{ stack: inner, alignment: "center", margin: [0, 2, 0, fs * 0.5] }];
      if (n.classList.contains("abstract")) return [{ stack: inner, margin: [fs * 1.5, 0, fs * 1.5, fs * 0.8], fontSize: fs * 0.95 }];
      if (n.classList.contains("footnotes")) return [{ stack: inner, fontSize: fs * 0.88 }];
      return inner;
    }
    rule(w, color, margin) {
      return { canvas: [{ type: "line", x1: 0, y1: 0, x2: this.width, y2: 0, lineWidth: w, lineColor: color }], margin };
    }
    heading(n, lvl) {
      const fs = this.fs;
      const size = fs * ([1.75, 1.4, 1.2, 1.05, 1.05, 1.05][lvl - 1]);
      const isTitle = n.classList.contains("title");
      const top = lvl === 1 ? fs * 0.3 : lvl === 2 ? fs * 1.0 : fs * 0.8;
      const t = this.textNode(this.runs(n, { bold: true }), { fontSize: size, margin: [0, top, 0, fs * 0.3], lineHeight: 1.15,
        alignment: isTitle || n.closest(".abstract") ? "center" : undefined, headlineLevel: lvl });
      if (!t) return [];
      this.headings.push({ node: t, level: lvl, title: n.textContent.trim() });
      const parts = [t];
      if (lvl <= 2 && !isTitle) parts.push(this.rule(lvl === 1 ? 1.5 : 0.6, lvl === 1 ? "#000" : "#555", [0, 0, 0, fs * 0.45]));
      return [{ stack: parts, unbreakable: true, _keepWithNext: true }];
    }
    displayMath(n) {
      const svg = n.querySelector("svg");
      if (!svg) { const t = this.textNode(this.runs(n), { alignment: "center" }); return t ? [t] : []; }
      const info = RMD.svgInfo(svg);
      let w = info.w * this.exPt * 1.05;
      if (w > this.width) w = this.width;
      const xml = new XMLSerializer().serializeToString(svg).replace(/currentColor/g, "#000");
      return [{ svg: xml, width: w, alignment: "center", margin: [0, this.fs * 0.2, 0, this.fs * 0.6] }];
    }
    image(img) {
      const d = img._pdf;
      if (!d) { const t = this.textNode([{ text: `[${img.alt || img.getAttribute("src") || "image"}]`, st: { color: "#666" } }], { alignment: "center" }); return t ? [t] : []; }
      const w = Math.min(this.width, d.w * 0.75 || this.width);
      if (d.svg) return [{ svg: d.svg, width: w, alignment: "center", margin: [0, 4, 0, this.fs * 0.6] }];
      return [{ image: d.dataUrl, width: w, alignment: "center", margin: [0, 4, 0, this.fs * 0.6] }];
    }
    listItem(li) {
      const b = this.blocks(li);
      b.forEach(x => { if (x.margin && !x.table && !x.canvas) x.margin = [x.margin[0], x.margin[1], x.margin[2], this.fs * 0.15]; });
      if (b.length === 1) return b[0];
      return { stack: b };
    }
    list(n) {
      const items = [...n.children].filter(c => c.tagName === "LI").map(li => this.listItem(li));
      const node = { [n.tagName === "OL" ? "ol" : "ul"]: items.length ? items : [""], margin: [0, 0, 0, this.fs * 0.5] };
      if (n.tagName === "OL" && n.getAttribute("start")) node.start = +n.getAttribute("start");
      if ([...n.children].some(li => li.classList.contains("task-list-item"))) node.type = "none";
      return node;
    }
    dl(n) {
      const out = [];
      for (const c of n.children) {
        if (c.tagName === "DT") { const t = this.textNode(this.runs(c, { bold: true })); if (t) out.push(t); }
        else if (c.tagName === "DD") out.push({ stack: this.blocks(c), margin: [this.fs * 1.2, 0, 0, this.fs * 0.4] });
      }
      return out;
    }
    pre(n) {
      const fs = this.fs * 0.82;
      const maxUnits = Math.floor((this.width - 16) / (fs * 0.602));
      const lines = [];
      for (const line of n.textContent.replace(/\n$/, "").split("\n")) {
        let cur = "", units = 0;
        for (const ch of line.replace(/\t/g, "    ")) {
          const u = isCJK(ch.codePointAt(0)) ? 1.66 : 1;
          if (units + u > maxUnits) { lines.push(cur); cur = "  "; units = 2; }
          cur += ch; units += u;
        }
        lines.push(cur);
      }
      const text = splitByFont(lines.join("\n"), { mono: true });
      return {
        table: { widths: ["*"], body: [[{ text, fontSize: fs, lineHeight: 1.2, preserveLeadingSpaces: true, fillColor: "#eeeeee" }]] },
        layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 2 : 0), vLineColor: () => "#444",
          paddingLeft: () => 6, paddingRight: () => 6, paddingTop: () => 5, paddingBottom: () => 5 },
        margin: [0, 2, 0, this.fs * 0.7],
      };
    }
    quote(n) {
      return {
        table: { widths: ["*"], body: [[{ stack: this.blocks(n), color: "#333" }]] },
        layout: { hLineWidth: () => 0, vLineWidth: i => (i === 0 ? 3 : 0), vLineColor: () => "#666",
          paddingLeft: () => 10, paddingRight: () => 0, paddingTop: () => 2, paddingBottom: () => 0 },
        margin: [0, 2, 0, this.fs * 0.6],
      };
    }
    cell(c) {
      const hasBlock = [...c.children].some(isBlock);
      let node;
      if (hasBlock) node = { stack: this.blocks(c) };
      else node = this.textNode(this.runs(c, c.tagName === "TH" ? { bold: true } : {})) || { text: "" };
      if (c.tagName === "TH") node.fillColor = "#dddddd";
      const align = c.style.textAlign || c.getAttribute("align");
      if (align) node.alignment = align;
      const span = +c.getAttribute("colspan") || 1;
      if (span > 1) node.colSpan = span;
      return [node, span, c.textContent];
    }
    table(n) {
      const rows = [...n.querySelectorAll(":scope > tr, :scope > thead > tr, :scope > tbody > tr, :scope > tfoot > tr")];
      const body = [], texts = [];
      let header = 0, ncol = 0;
      rows.forEach((tr, ri) => {
        const row = [], trow = [];
        for (const c of tr.children) {
          if (c.tagName !== "TD" && c.tagName !== "TH") continue;
          const [node, span, text] = this.cell(c);
          row.push(node); trow.push(text);
          for (let k = 1; k < span; k++) { row.push({}); trow.push(""); }
        }
        ncol = Math.max(ncol, row.length);
        body.push(row); texts.push(trow);
        if (tr.parentElement.tagName === "THEAD" || (ri === header && [...tr.children].every(c => c.tagName === "TH"))) header = ri + 1;
      });
      if (!body.length) return { text: "" };
      body.forEach((r, i) => { while (r.length < ncol) { r.push({ text: "" }); texts[i].push(""); } });
      // 估计列宽：放得下就自动，否则按内容比例分配
      const cfs = this.fs * 0.92, pad = 10;
      const est = Array(ncol).fill(0);
      texts.forEach(r => r.forEach((t, k) => {
        let u = 0;
        for (const ch of t.trim()) u += isCJK(ch.codePointAt(0)) ? 1 : 0.55;
        est[k] = Math.max(est[k], u * cfs + pad);
      }));
      const avail = this.width - ncol * 0.6;
      let widths;
      if (est.reduce((a, b) => a + b, 0) <= avail) widths = Array(ncol).fill("auto");
      else {
        const capped = est.map(w => Math.min(Math.max(w, 28), avail * 0.55));
        const sum = capped.reduce((a, b) => a + b, 0);
        widths = capped.map(w => Math.max(18, (w / sum) * avail - pad));
      }
      return {
        table: { headerRows: header, widths, body, dontBreakRows: true },
        fontSize: cfs,
        layout: { hLineWidth: () => 0.6, vLineWidth: () => 0.6, hLineColor: () => "#444", vLineColor: () => "#444",
          paddingLeft: () => 4, paddingRight: () => 4, paddingTop: () => 2.5, paddingBottom: () => 2.5 },
        margin: [0, 2, 0, this.fs * 0.8],
      };
    }
  }

  /** 标题与紧随的一段小正文绑在一起，避免标题落在页底 */
  function keepWithNext(nodes) {
    const out = [];
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n._keepWithNext && i + 1 < nodes.length) {
        const next = nodes[i + 1];
        const small = next.text && JSON.stringify(next.text).length < 1500;
        if (small) { out.push({ stack: [...n.stack, next], unbreakable: true }); i++; continue; }
      }
      if (n.stack && !n.unbreakable) n.stack = keepWithNext(n.stack);
      out.push(n);
    }
    return out;
  }

  /** 预先把 <img> 读成 PDF 能用的数据（PNG/JPEG data URL，或 SVG 文本） */
  RMD.prepareImages = async (root, resolve) => {
    for (const img of root.querySelectorAll("img")) {
      if (img.closest(".rmd-math")) continue;
      try {
        const r = await resolve(img.getAttribute("src") || "");
        if (!r) continue;
        if (/svg/.test(r.type)) {
          const text = await r.blob.text();
          const tmp = new DOMParser().parseFromString(text, "image/svg+xml").documentElement;
          img._pdf = { svg: text, w: parseFloat(tmp.getAttribute("width")) || 400 };
          continue;
        }
        const url = URL.createObjectURL(r.blob);
        const im = await new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = bad; i.src = url; });
        const c = document.createElement("canvas");
        const scale = Math.min(1, 1800 / Math.max(im.naturalWidth, 1));
        c.width = Math.max(1, Math.round(im.naturalWidth * scale));
        c.height = Math.max(1, Math.round(im.naturalHeight * scale));
        const g = c.getContext("2d");
        g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        img._pdf = { dataUrl: c.toDataURL(/jpe?g/.test(r.type) ? "image/jpeg" : "image/png", 0.9), w: im.naturalWidth };
        URL.revokeObjectURL(url);
      } catch { /* 读不到就显示替代文字 */ }
    }
  };

  /** root：已渲染公式的预览 DOM；返回 PDF Blob */
  RMD.makePdf = async (root, meta, opts) => {
    await RMD.initPdf();
    const b = new Builder(opts);
    const content = keepWithNext(b.blocks(root));
    // 末尾元素的下边距放不下时 pdfmake 会多出一张空白页：去掉它
    (function trimTail(nodes) {
      const last = nodes && nodes[nodes.length - 1];
      if (!last || typeof last !== "object") return;
      if (Array.isArray(last.margin)) last.margin = [last.margin[0], last.margin[1], last.margin[2], 0];
      trimTail(last.stack || last.ul || last.ol);
    })(content);
    const layout = RMD.pageLayout(opts.notes);
    const bm = layout.margins[3];
    const bg = patternCanvas(layout);
    const dd = {
      pageSize: { width: PAGE_W, height: PAGE_H },
      pageMargins: layout.margins,
      info: { title: meta.title, creator: "rmd" },
      defaultStyle: { font: "Noto", fontSize: opts.fontSize, lineHeight: 1.3 },
      content,
      // 页码贴着页面下沿，不占批注区
      footer: (cur, total) => ({ text: `${cur}/${total}`, alignment: "center", fontSize: 7, color: "#888", margin: [0, Math.max(0, bm - 16), 0, 0] }),
      background: () => (bg.length ? { canvas: bg } : null),
    };
    return await new Promise((resolve, reject) => {
      try {
        window.pdfMake.createPdf(dd).getStream({ bufferPages: true }, kit => {
          try {
            // 目录书签：按标题层级嵌套
            const stack = [{ level: 0, item: kit.outline }];
            for (const h of b.headings) {
              const pos = h.node.positions && h.node.positions[0];
              if (!pos) continue;
              kit.switchToPage(pos.pageNumber - 1);
              while (stack.length > 1 && stack[stack.length - 1].level >= h.level) stack.pop();
              const item = stack[stack.length - 1].item.addItem(h.title.slice(0, 200));
              stack.push({ level: h.level, item });
            }
          } catch (e) { console.warn("outline", e); }
          const chunks = [];
          kit.on("data", c => chunks.push(c));
          kit.on("end", () => resolve(new Blob(chunks, { type: "application/pdf" })));
          kit.on("error", reject);
          kit.end();
        });
      } catch (e) { reject(e); }
    });
  };
})();
