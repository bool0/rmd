/* rmd · LaTeX → HTML（常见子集）。公式留成占位符交给 MathJax。
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
 * 支持：\title/\author/\maketitle，章节编号，itemize/enumerate/description，tabular（\multicolumn、booktabs），
 * figure/table + \caption + \includegraphics，行内/行间公式（equation/align/gather/$$/\[\]…），verbatim/lstlisting/minted，
 * quote、abstract、定理类环境、\footnote、\cite/\ref、thebibliography。不认识的命令保留参数文字。 */
"use strict";
(function () {
  const RMD = window.RMD;
  const esc = RMD.esc;

  const SECTION_LEVELS = { part: 1, chapter: 1, section: 2, subsection: 3, subsubsection: 4, paragraph: 5, subparagraph: 6 };
  const THEOREMS = {
    theorem: ["Theorem", "定理"], lemma: ["Lemma", "引理"], proposition: ["Proposition", "命题"], corollary: ["Corollary", "推论"],
    definition: ["Definition", "定义"], remark: ["Remark", "注"], example: ["Example", "例"], claim: ["Claim", "断言"],
    conjecture: ["Conjecture", "猜想"], assumption: ["Assumption", "假设"], note: ["Note", "注"],
  };
  const DISPLAY_ENVS = "equation\\*?|align\\*?|gather\\*?|multline\\*?|eqnarray\\*?|displaymath|flalign\\*?|alignat\\*?";
  const VERBATIM_ENVS = "verbatim\\*?|lstlisting|minted|Verbatim|BVerbatim|alltt|comment";
  const DROP = {
    label: 1, vspace: 1, hspace: 1, setlength: 2, addtolength: 2, setcounter: 2, addtocounter: 2, pagestyle: 1,
    thispagestyle: 1, bibliographystyle: 1, usepackage: 1, documentclass: 1, newcommand: 2, renewcommand: 2,
    providecommand: 2, DeclareMathOperator: 2, newtheorem: 2, geometry: 1, hypersetup: 1, graphicspath: 1, linespread: 1,
    definecolor: 3, color: 1, captionsetup: 1, lstset: 1, phantom: 1, addcontentsline: 3, pdfbookmark: 2, index: 1,
    nocite: 1, bibliography: 1, fontsize: 2, titleformat: 5, setmainfont: 1, setCJKmainfont: 1, setsansfont: 1,
  };
  const SYMBOLS = {
    LaTeX: "LaTeX", TeX: "TeX", ldots: "…", dots: "…", textellipsis: "…", textendash: "–", textemdash: "—",
    textbackslash: "\\", textasciitilde: "~", textasciicircum: "^", textbar: "|", textless: "&lt;", textgreater: "&gt;",
    copyright: "©", textregistered: "®", texttrademark: "™", S: "§", P: "¶", dag: "†", ddag: "‡", pounds: "£",
    euro: "€", textdegree: "°", quad: "\u2003", qquad: "\u2003\u2003", enspace: "\u2002", thinspace: "\u2009",
    ss: "ß", ae: "æ", AE: "Æ", o: "ø", O: "Ø", aa: "å", AA: "Å", checkmark: "✓", newline: "<br/>", linebreak: "<br/>",
    par: "\n\n",
  };
  const NOOP = new Set(("maketitle tableofcontents listoffigures listoftables newpage clearpage cleardoublepage pagebreak " +
    "noindent indent centering raggedright raggedleft small footnotesize scriptsize tiny large Large LARGE huge Huge " +
    "normalsize bfseries itshape ttfamily rmfamily sffamily mdseries upshape scshape normalfont hline toprule midrule " +
    "bottomrule appendix frontmatter mainmatter backmatter protect smallskip medskip bigskip vfill hfill null relax " +
    "selectfont and thanks nobreak allowbreak sloppy fussy bibitem item").split(" "));
  const WRAP = {
    textbf: "strong", textit: "em", emph: "em", textsl: "em", texttt: "code", underline: "u", uline: "u", sout: "del",
    st: "del", textsuperscript: "sup", textsubscript: "sub", textsc: "span", textrm: "span", textsf: "span",
    textup: "span", textnormal: "span", mbox: "span", hbox: "span", text: "span", textmd: "span", enquote: "q",
  };

  /** 在 i 处（跳过空白）读一个平衡的 {…} 或 […]，返回 [内容, 结束位置] 或 null */
  function readGroup(s, i, open = "{", close = "}") {
    let j = i;
    while (j < s.length && " \t\n".includes(s[j])) j++;
    if (j >= s.length || s[j] !== open) return null;
    let depth = 0;
    for (let k = j; k < s.length; k++) {
      const c = s[k];
      if (c === "\\") { k++; continue; }
      if (c === open) depth++;
      else if (c === close && --depth === 0) return [s.slice(j + 1, k), k + 1];
    }
    return [s.slice(j + 1), s.length];
  }
  const stripComments = s => s.replace(/(?<!\\)%.*/g, "");

  class Converter {
    constructor(lang) {
      this.lang = lang;
      this.store = [];
      this.footnotes = [];
      this.counters = [0, 0, 0, 0, 0, 0, 0];
      this.title = this.author = this.date = "";
    }
    lab(en, zh) { return this.lang === "zh" ? zh : en; }
    keep(html, block = false) {
      this.store.push(html);
      const tok = `\u0000${this.store.length - 1}\u0000`;
      return block ? `\n\n${tok}\n\n` : tok;
    }
    restore(s) {
      for (let n = 0; n < 8 && s.includes("\u0000"); n++)
        s = s.replace(/\u0000(\d+)\u0000/g, (_, k) => this.store[+k]);
      return s;
    }

    protectVerbatim(s) {
      s = s.replace(new RegExp(`\\\\begin\\{(${VERBATIM_ENVS})\\}((?:\\[[^\\]]*\\]|\\{[^}]*\\})*)([\\s\\S]*?)\\\\end\\{\\1\\}`, "g"),
        (_, env, _a, body) => env.startsWith("comment") ? "" :
          this.keep(`<pre><code>${esc(body.replace(/^\n+|\n+$/g, ""))}</code></pre>`, true));
      s = s.replace(/\\(?:verb|lstinline)\*?([^a-zA-Z\s{])(.*?)\1/g, (_, d, body) => this.keep(`<code>${esc(body)}</code>`));
      s = s.replace(/\\(?:lstinline|mintinline\{[^}]*\})\{([^}]*)\}/g, (_, body) => this.keep(`<code>${esc(body)}</code>`));
      return s;
    }
    protectMath(s) {
      const D = t => this.keep(RMD.mathSpan(t.trim(), true), true);
      const I = t => this.keep(RMD.mathSpan(t.trim(), false));
      s = s.replace(new RegExp(`\\\\begin\\{(${DISPLAY_ENVS})\\}(\\{\\d+\\})?([\\s\\S]*?)\\\\end\\{\\1\\}`, "g"),
        (_, env, _n, body) => {
          const multi = /^(align|gather|eqnarray|multline|flalign|alignat)/.test(env);
          const b = body.replace(/\\label\{[^}]*\}/g, "").replace(/\\(nonumber|notag)\b/g, "");
          return D(multi ? `\\begin{aligned}${b}\\end{aligned}` : b);
        });
      s = s.replace(/\$\$([\s\S]+?)\$\$/g, (_, t) => D(t));
      s = s.replace(/\\\[([\s\S]+?)\\\]/g, (_, t) => D(t));
      s = s.replace(/\\\(([\s\S]+?)\\\)/g, (_, t) => I(t));
      s = s.replace(/(?<!\\)\$([\s\S]+?)(?<!\\)\$/g, (_, t) => I(t));
      return s;
    }
    readMeta(pre) {
      for (const key of ["title", "author", "date"]) {
        const m = new RegExp(`\\\\${key}\\s*(\\[[^\\]]*\\])?\\s*\\{`).exec(pre);
        if (m) { const g = readGroup(pre, m.index + m[0].length - 1); if (g) this[key] = g[0]; }
      }
    }

    // ---------- 行内
    inline(s) {
      const out = [];
      let i = 0;
      const n = s.length;
      while (i < n) {
        const c = s[i];
        if (c === "\u0000") { const j = s.indexOf("\u0000", i + 1); out.push(s.slice(i, j + 1)); i = j + 1; }
        else if (c === "\\") i = this.command(s, i, out);
        else if (c === "{" || c === "}") i++;
        else if (c === "~") { out.push("\u00a0"); i++; }
        else if (s.startsWith("---", i)) { out.push("—"); i += 3; }
        else if (s.startsWith("--", i)) { out.push("–"); i += 2; }
        else if (s.startsWith("``", i)) { out.push("“"); i += 2; }
        else if (s.startsWith("''", i)) { out.push("”"); i += 2; }
        else if (c === "`") { out.push("‘"); i++; }
        else {
          let j = i;
          while (j < n && !"\u0000\\{}~-`'".includes(s[j])) j++;
          if (j === i) j = i + 1;
          out.push(esc(s.slice(i, j)));
          i = j;
        }
      }
      return out.join("");
    }
    arg(s, i, opt = false) {
      const g = opt ? readGroup(s, i, "[", "]") : readGroup(s, i);
      return g ? g : [null, i];
    }
    eatSpace(s, j) { while (j < s.length && (s[j] === " " || s[j] === "\t")) j++; return j; }
    command(s, i, out) {
      const m = /^\\([A-Za-z@]+\*?)/.exec(s.slice(i, i + 64));
      if (!m) {
        const ch = s[i + 1] || "";
        if (ch === "\\") {
          out.push("<br/>");
          const g = readGroup(s, i + 2, "[", "]");
          return g ? g[1] : i + 2;
        }
        out.push({ ",": "\u2009", ";": "\u2005", ":": "\u2005", "!": "", " ": " ", "\n": " ", "-": "", "/": "" }[ch] ?? esc(ch));
        return i + 2;
      }
      const name = m[1], base = name.replace(/\*$/, "");
      let j = i + m[0].length, g;
      if (DROP[name] || DROP[base]) {
        for (let k = 0; k < (DROP[name] || DROP[base]); k++) { [, j] = this.arg(s, j, true); [, j] = this.arg(s, j); }
        return j;
      }
      if (WRAP[base]) {
        [g, j] = this.arg(s, j);
        if (g !== null) { out.push(`<${WRAP[base]}>${this.inline(g)}</${WRAP[base]}>`); return j; }
      }
      if (base === "url" || base === "nolinkurl") { [g, j] = this.arg(s, j); out.push(`<a href="${esc(g || "")}">${esc(g || "")}</a>`); return j; }
      if (base === "href") {
        let u, t;
        [u, j] = this.arg(s, j); [t, j] = this.arg(s, j);
        out.push(`<a href="${esc(u || "")}">${this.inline(t || "")}</a>`);
        return j;
      }
      if (base === "footnote" || base === "footnotetext") {
        [, j] = this.arg(s, j, true); [g, j] = this.arg(s, j);
        this.footnotes.push(this.inline(g || ""));
        out.push(`<sup class="fn-ref">${this.footnotes.length}</sup>`);
        return j;
      }
      if (/^(cite|citep|citet|citealp|parencite|textcite|autocite)$/.test(base)) {
        [, j] = this.arg(s, j, true); [, j] = this.arg(s, j, true); [g, j] = this.arg(s, j);
        out.push(`<span class="cite">[${esc(g || "")}]</span>`);
        return j;
      }
      if (/^(ref|eqref|autoref|cref|Cref|pageref|nameref)$/.test(base)) {
        [g, j] = this.arg(s, j);
        out.push(`<span class="ref">${base === "eqref" ? "(" : ""}${esc(g || "")}${base === "eqref" ? ")" : ""}</span>`);
        return j;
      }
      if (base === "includegraphics") {
        [, j] = this.arg(s, j, true); [g, j] = this.arg(s, j);
        out.push(`<img src="${esc((g || "").trim())}" alt="${esc((g || "").trim())}" data-tex-image="1"/>`);
        return j;
      }
      if (base === "caption" || base === "subcaption") {
        [, j] = this.arg(s, j, true); [g, j] = this.arg(s, j);
        out.push(this.keep(`<span class="caption">${this.inline(g || "")}</span>`));
        return j;
      }
      if (base === "multicolumn") {
        [, j] = this.arg(s, j); [, j] = this.arg(s, j); [g, j] = this.arg(s, j);
        out.push(this.inline(g || ""));
        return j;
      }
      if (base === "today") { out.push(new Date().toLocaleDateString("sv-SE")); return j; }
      if (base in SYMBOLS) { out.push(SYMBOLS[base]); return this.eatSpace(s, j); }
      if (NOOP.has(base)) {
        if (base === "thanks") [, j] = this.arg(s, j);
        if (base === "and") out.push(" · ");
        return this.eatSpace(s, j);
      }
      // 未知命令：丢掉命令名，保留参数文字
      for (;;) {
        let gg = readGroup(s, j, "[", "]");
        if (gg) { j = gg[1]; continue; }
        gg = readGroup(s, j);
        if (gg) { out.push(this.inline(gg[0])); j = gg[1]; continue; }
        break;
      }
      return j;
    }

    // ---------- 块级
    blocks(s) {
      const out = [];
      const pat = /\\begin\{([^}]+)\}|\\(part|chapter|section|subsection|subsubsection|paragraph|subparagraph)(\*?)\s*(?=[\[{])|\\maketitle/g;
      let i = 0, m;
      for (;;) {
        pat.lastIndex = i;
        m = pat.exec(s);
        if (!m) { out.push(this.paragraphs(s.slice(i))); break; }
        out.push(this.paragraphs(s.slice(i, m.index)));
        if (m[0] === "\\maketitle") { out.push(this.titleBlock()); i = m.index + m[0].length; }
        else if (m[1]) {
          const [body, end] = this.envBody(s, m[1], m.index + m[0].length);
          out.push(this.environment(m[1], body));
          i = end;
        } else {
          let j = m.index + m[0].length;
          let g = readGroup(s, j, "[", "]");
          if (g) j = g[1];
          g = readGroup(s, j);
          const title = g ? g[0] : "";
          i = g ? g[1] : j;
          out.push(this.heading(m[2], m[3] === "*", title));
        }
      }
      return out.join("");
    }
    envBody(s, env, start) {
      const b = `\\begin{${env}}`, e = `\\end{${env}}`;
      let depth = 1, i = start;
      for (;;) {
        const nb = s.indexOf(b, i), ne = s.indexOf(e, i);
        if (ne === -1) return [s.slice(start), s.length];
        if (nb !== -1 && nb < ne) { depth++; i = nb + b.length; }
        else { depth--; if (depth === 0) return [s.slice(start, ne), ne + e.length]; i = ne + e.length; }
      }
    }
    heading(kind, star, title) {
      const lvl = SECTION_LEVELS[kind];
      let num = "";
      if (!star && ["chapter", "section", "subsection", "subsubsection"].includes(kind)) {
        const k = { chapter: 1, section: 2, subsection: 3, subsubsection: 4 }[kind];
        this.counters[k]++;
        for (let q = k + 1; q < 7; q++) this.counters[q] = 0;
        const first = this.counters[1] ? 1 : 2;
        num = this.counters.slice(first, k + 1).join(".") + " ";
      }
      const h = Math.min(lvl, 6);
      return `\n<h${h}>${num}${this.inline(title).trim()}</h${h}>\n`;
    }
    titleBlock() {
      const p = [];
      if (this.title) p.push(`<h1 class="title">${this.inline(this.title).trim()}</h1>`);
      if (this.author) p.push(`<p class="author">${this.inline(this.author).trim()}</p>`);
      if (this.date) p.push(`<p class="date">${this.inline(this.date).trim()}</p>`);
      return p.join("\n");
    }
    paragraphs(s) {
      const out = [];
      for (const para of s.split(/\n\s*\n/)) {
        if (!para.trim()) continue;
        if (/^\s*\u0000\d+\u0000\s*$/.test(para)) { out.push(para.trim()); continue; }
        const html = this.inline(para).trim();
        if (html) out.push(`<p>${html}</p>`);
      }
      return out.join("\n");
    }
    environment(env, body) {
      const base = env.replace(/\*$/, "");
      if (/^(itemize|enumerate|description|compactitem|compactenum|inparaenum|asparaenum)$/.test(base)) return this.list(base, body);
      if (/^(quote|quotation|verse)$/.test(base)) return `<blockquote>${this.blocks(body)}</blockquote>`;
      if (base === "abstract") return `<div class="abstract"><h4>${this.lab("Abstract", "摘要")}</h4>${this.blocks(body)}</div>`;
      if (/^(figure|table|wrapfigure|subfigure|SCfigure|sidewaystable|sidewaysfigure)$/.test(base)) {
        body = /^(wrapfigure|subfigure)$/.test(base) ? body.replace(/^\s*(\[[^\]]*\]|\{[^}]*\})+/, "") : body.replace(/^\s*\[[^\]]*\]/, "");
        return `<div class="figure">${this.blocks(body)}</div>`;
      }
      if (/^(tabular|tabularx|tabulary|longtable|tabu|array|supertabular)$/.test(base)) return this.table(base, body);
      if (/^(center|flushleft|flushright|minipage|document|small|footnotesize|landscape|multicols|frame|adjustbox|resizebox|spacing|singlespace)$/.test(base)) {
        if (/^(minipage|multicols|adjustbox|spacing)$/.test(base)) body = body.replace(/^\s*(\[[^\]]*\])?\s*(\{[^}]*\})?/, "");
        return `<div class="${base}">${this.blocks(body)}</div>`;
      }
      if (base === "proof") {
        body = body.replace(/^\s*\[[^\]]*\]/, "");
        return `<div class="proof"><p><em>${this.lab("Proof.", "证明.")}</em></p>${this.blocks(body)}<p class="qed">∎</p></div>`;
      }
      if (THEOREMS[base]) {
        const g = readGroup(body, 0, "[", "]");
        let note = "";
        if (g) { note = ` (${this.inline(g[0])})`; body = body.slice(g[1]); }
        return `<div class="theorem"><p><strong>${this.lab(...THEOREMS[base])}${note}.</strong></p>${this.blocks(body)}</div>`;
      }
      if (base === "thebibliography") {
        body = body.replace(/^\s*\{[^}]*\}/, "");
        const items = body.split(/\\bibitem\s*(?:\[[^\]]*\])?\s*\{([^}]*)\}/);
        const lis = [];
        for (let k = 1; k < items.length - 1; k += 2)
          lis.push(`<li><span class="cite">[${esc(items[k])}]</span> ${this.inline(items[k + 1]).trim()}</li>`);
        return `<h2>${this.lab("References", "参考文献")}</h2><ul class="bib">${lis.join("")}</ul>`;
      }
      return this.blocks(body);
    }
    /** 不在嵌套环境/花括号内的位置按 rx 切分 */
    splitTop(body, rx) {
      const parts = [];
      let depth = 0, envDepth = 0, last = 0, i = 0;
      const sticky = new RegExp(rx.source, "y");
      while (i < body.length) {
        if (body.startsWith("\\begin{", i)) { envDepth++; i += 7; continue; }
        if (body.startsWith("\\end{", i)) { envDepth--; i += 5; continue; }
        sticky.lastIndex = i;
        const isSep = depth === 0 && envDepth === 0 && sticky.test(body);
        if (isSep) { parts.push(body.slice(last, i)); last = i = sticky.lastIndex; continue; }
        const c = body[i];
        if (c === "\\") { i += 2; continue; }
        if (c === "{") depth++;
        else if (c === "}") depth--;
        i++;
      }
      parts.push(body.slice(last));
      return parts;
    }
    list(base, body) {
      body = body.replace(/^\s*\[[^\]]*\]/, "");
      const items = this.splitTop(body, /\\item\b/).slice(1);
      let tag = /^(enumerate|compactenum|inparaenum|asparaenum)$/.test(base) ? "ol" : "ul";
      if (base === "description") tag = "dl";
      const lis = items.map(it => {
        let label = "";
        const g = readGroup(it, 0, "[", "]");
        if (g) { label = this.inline(g[0]); it = it.slice(g[1]); }
        let content = this.blocks(it).trim();
        if ((content.match(/<p>/g) || []).length === 1) content = content.replace(/^<p>([\s\S]*?)<\/p>$/, "$1");
        if (tag === "dl") return `<dt>${label}</dt><dd>${content}</dd>`;
        return label ? `<li><strong>${label}</strong> ${content}</li>` : `<li>${content}</li>`;
      });
      return `<${tag}>${lis.join("")}</${tag}>`;
    }
    table(base, body) {
      const nargs = /^(tabularx|tabulary|tabu)$/.test(base) ? 2 : 1;
      body = body.replace(/^\s*\[[^\]]*\]/, "");
      for (let k = 0; k < nargs; k++) { const g = readGroup(body, 0); if (g) body = body.slice(g[1]); }
      const rule = /\\(hline|toprule|midrule|bottomrule|cline\{[^}]*\}|cmidrule(\([^)]*\))?\{[^}]*\}|endhead|endfirsthead|endfoot|endlastfoot)/g;
      const raw = this.splitTop(body, /\\\\(\[[^\]]*\])?|\\tabularnewline/);
      const rows = [];
      let header = 0;
      raw.forEach((r, k) => {
        const nextStartsRule = k + 1 < raw.length && /^\s*\\(hline|midrule|toprule|cline|cmidrule)/.test(raw[k + 1]);
        r = r.replace(rule, "").trim();
        if (!r) return;
        rows.push(this.splitTop(r, /(?<!\\)&/));
        if (rows.length === 1 && nextStartsRule) header = 1;
      });
      const html = rows.map((cells, ri) => {
        const tag = ri < header ? "th" : "td";
        return "<tr>" + cells.map(c => {
          let span = "";
          const m = /^\s*\\multicolumn\s*\{(\d+)\}/.exec(c);
          if (m) {
            span = ` colspan="${m[1]}"`;
            let j = m[0].length;
            let g = readGroup(c, j);
            if (g) j = g[1];
            g = readGroup(c, j);
            c = g ? g[0] : c.slice(j);
          }
          c = c.replace(/\\multirow\s*\{[^}]*\}\s*\{[^}]*\}\s*\{([\s\S]*)\}/, "$1");
          return `<${tag}${span}>${this.inline(c).trim()}</${tag}>`;
        }).join("") + "</tr>";
      }).join("");
      return `<table>${html}</table>`;
    }
  }

  RMD.parseLatex = (text, name) => {
    const lang = RMD.detectLang(text);
    const conv = new Converter(lang);
    text = conv.protectVerbatim(text);
    text = stripComments(text);
    const m = /\\begin\{document\}([\s\S]*?)(\\end\{document\}|$)/.exec(text);
    const pre = m ? text.slice(0, m.index) : "";
    let body = m ? m[1] : text;
    conv.readMeta(pre + body.slice(0, 2000));
    body = conv.protectMath(body);
    let html = conv.blocks(body);
    if (conv.footnotes.length) {
      html += `<hr/><div class="footnotes"><h4>${conv.lab("Notes", "脚注")}</h4><ol>` +
        conv.footnotes.map(f => `<li>${f}</li>`).join("") + "</ol></div>";
    }
    html = conv.restore(html);
    let title = RMD.stem(name);
    if (conv.title) title = conv.restore(conv.inline(conv.title)).replace(/<[^>]+>/g, "").trim() || title;
    return { title, slides: false, html, lang, name: RMD.stem(name) };
  };
})();
