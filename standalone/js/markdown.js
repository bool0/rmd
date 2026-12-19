/* rmd · Markdown → HTML（公式先留成占位符，交给 MathJax） */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;

  RMD.mathSpan = (tex, display) =>
    display
      ? `<div class="math-display"><span class="rmd-math" data-display="1" data-tex="${RMD.esc(tex)}"></span></div>`
      : `<span class="rmd-math" data-display="0" data-tex="${RMD.esc(tex)}"></span>`;

  function mathInline(state, silent) {
    const src = state.src, pos = state.pos;
    if (src[pos] !== "$") return false;
    const dbl = src[pos + 1] === "$";
    const open = dbl ? 2 : 1;
    if (!dbl) {
      const nx = src[pos + 1];
      if (!nx || /\s/.test(nx) || /\d/.test(nx)) return false;   // "$5" 这类价格不是公式
    }
    let i = pos + open;
    for (;;) {
      i = src.indexOf(dbl ? "$$" : "$", i);
      if (i === -1) return false;
      if (src[i - 1] === "\\") { i++; continue; }
      if (!dbl && /\s/.test(src[i - 1])) { i++; continue; }
      if (!dbl && /\d/.test(src[i + 1] || "")) { i++; continue; }
      break;
    }
    const content = src.slice(pos + open, i);
    if (!content.trim()) return false;
    if (!silent) {
      const t = state.push("math_inline", "math", 0);
      t.content = content;
      t.meta = { display: dbl };
    }
    state.pos = i + open;
    return true;
  }

  function mathBlock(state, startLine, endLine, silent) {
    const pos = state.bMarks[startLine] + state.tShift[startLine];
    const max = state.eMarks[startLine];
    if (state.sCount[startLine] - state.blkIndent >= 4) return false;
    if (state.src.slice(pos, pos + 2) !== "$$") return false;
    const first = state.src.slice(pos + 2, max);
    let content = null, next = startLine;
    if (first.trim().length >= 2 && first.trim().endsWith("$$")) {
      content = first.trim().slice(0, -2);
    } else {
      const lines = [first];
      for (next = startLine + 1; next < endLine; next++) {
        const line = state.src.slice(state.bMarks[next] + state.tShift[next], state.eMarks[next]);
        if (line.trim().endsWith("$$")) { lines.push(line.trim().slice(0, -2)); content = lines.join("\n"); break; }
        lines.push(line);
      }
    }
    if (content === null) return false;
    if (silent) return true;
    state.line = next + 1;
    const t = state.push("math_block", "math", 0);
    t.block = true;
    t.content = content;
    t.map = [startLine, state.line];
    return true;
  }

  let md = null;
  function getMd() {
    if (md) return md;
    md = window.markdownit({ html: true, linkify: false, typographer: true, xhtmlOut: true })
      .use(window.markdownitFootnote)
      .use(window.markdownitTaskLists, { enabled: false });
    md.inline.ruler.before("escape", "math_inline", mathInline);
    md.block.ruler.before("fence", "math_block", mathBlock, { alt: ["paragraph", "reference", "blockquote", "list"] });
    md.renderer.rules.math_inline = (tokens, idx) => RMD.mathSpan(tokens[idx].content, tokens[idx].meta.display);
    md.renderer.rules.math_block = (tokens, idx) => RMD.mathSpan(tokens[idx].content, true) + "\n";
    return md;
  }

  /** Markdown 中的 \( \) 与行首/行尾的 \[ \] 改写成 $ / $$（代码块内不动） */
  function latexDelims(text) {
    let fence = false;
    return text.split("\n").map(line => {
      if (/^\s*(```|~~~)/.test(line)) fence = !fence;
      if (fence) return line;
      return line.replace(/\\\((.+?)\\\)/g, (_, m) => "$" + m + "$")
        .replace(/^(\s*)\\\[/, "$1$$$$").replace(/\\\]\s*$/, "$$$$");
    }).join("\n");
  }

  RMD.parseMarkdown = (text, name) => {
    let slides = false;
    const fm = text.match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
    if (fm) {
      slides = /^marp:\s*true/m.test(fm[1]);
      text = text.slice(fm[0].length);
    }
    text = latexDelims(text);
    let title = RMD.stem(name);
    const m = text.match(/^#\s+(.+)$/m);
    if (m) title = m[1].replace(/[*_`]/g, "").trim();
    const r = getMd();
    let html;
    if (slides) {
      const parts = text.split(/^---\s*$/m).filter(p => p.trim());
      html = parts.map(p => `<section class="slide">${r.render(p)}</section>`).join("\n");
    } else {
      html = r.render(text);
    }
    return { title, slides, html, lang: RMD.detectLang(text), name: RMD.stem(name) };
  };

  RMD.parse = (text, kind, name) => kind === "tex" ? RMD.parseLatex(text, name) : RMD.parseMarkdown(text, name);
})();
