/* rmd · 公式：MathJax 渲染（预览/PDF 行间公式为矢量 SVG），行内公式转成 PDF 文字，EPUB 用 PNG */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;
  const cache = new Map();

  RMD.initMath = async () => {
    window.MathJax = {
      tex: { packages: { "[+]": ["noerrors"] } },
      svg: { fontCache: "none" },
      startup: { typeset: false },
      options: { enableMenu: false, enableAssistiveMml: false },
    };
    await RMD.loadScriptAsset("mathjax");
    await window.MathJax.startup.promise;
    document.head.append(window.MathJax.svgStylesheet());
  };

  function texSvg(tex, display) {
    const key = (display ? "D" : "I") + tex;
    let node = cache.get(key);
    if (!node) {
      try {
        node = window.MathJax.tex2svg(tex, { display });
      } catch (e) {
        node = document.createElement("code");
        node.textContent = tex;
      }
      cache.set(key, node);
      if (cache.size > 4000) cache.delete(cache.keys().next().value);
    }
    return node.cloneNode(true);
  }

  /** 把容器里的公式占位符渲染成 SVG */
  RMD.renderMath = root => {
    for (const el of root.querySelectorAll("span.rmd-math")) {
      if (el.firstChild) continue;
      el.append(texSvg(el.dataset.tex, el.dataset.display === "1"));
    }
  };

  // ---------------------------------------------------------------- 行内公式 → PDF 文字
  const SYM = {
    alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ϵ", varepsilon: "ε", zeta: "ζ", eta: "η", theta: "θ",
    vartheta: "ϑ", iota: "ι", kappa: "κ", lambda: "λ", mu: "μ", nu: "ν", xi: "ξ", pi: "π", varpi: "ϖ", rho: "ρ",
    varrho: "ϱ", sigma: "σ", varsigma: "ς", tau: "τ", upsilon: "υ", phi: "ϕ", varphi: "φ", chi: "χ", psi: "ψ", omega: "ω",
    Gamma: "Γ", Delta: "Δ", Theta: "Θ", Lambda: "Λ", Xi: "Ξ", Pi: "Π", Sigma: "Σ", Upsilon: "Υ", Phi: "Φ", Psi: "Ψ", Omega: "Ω",
    leftarrow: "←", rightarrow: "→", to: "→", gets: "←", leftrightarrow: "↔", Leftarrow: "⇐", Rightarrow: "⇒",
    Leftrightarrow: "⇔", implies: "⇒", iff: "⇔", mapsto: "↦", uparrow: "↑", downarrow: "↓", longrightarrow: "⟶",
    in: "∈", notin: "∉", ni: "∋", le: "≤", leq: "≤", ge: "≥", geq: "≥", neq: "≠", ne: "≠", approx: "≈", sim: "∼",
    simeq: "≃", cong: "≅", equiv: "≡", propto: "∝", ll: "≪", gg: "≫", times: "×", cdot: "·", div: "÷", pm: "±", mp: "∓",
    ast: "∗", star: "⋆", circ: "∘", bullet: "•", oplus: "⊕", otimes: "⊗", odot: "⊙", infty: "∞", partial: "∂",
    nabla: "∇", forall: "∀", exists: "∃", nexists: "∄", emptyset: "∅", varnothing: "∅", neg: "¬", lnot: "¬",
    wedge: "∧", land: "∧", vee: "∨", lor: "∨", cap: "∩", cup: "∪", subset: "⊂", supset: "⊃", subseteq: "⊆",
    supseteq: "⊇", setminus: "∖", top: "⊤", bot: "⊥", perp: "⊥", parallel: "∥", mid: "∣", ldots: "…", cdots: "⋯",
    dots: "…", vdots: "⋮", ddots: "⋱", sum: "∑", prod: "∏", int: "∫", oint: "∮", sqrt: "√", ell: "ℓ", hbar: "ℏ",
    Re: "ℜ", Im: "ℑ", aleph: "ℵ", prime: "′", langle: "⟨", rangle: "⟩", lceil: "⌈", rceil: "⌉", lfloor: "⌊",
    rfloor: "⌋", lvert: "|", rvert: "|", vert: "|", Vert: "‖", lVert: "‖", rVert: "‖", "|": "‖", intercal: "⊤",
    triangle: "△", angle: "∠", degree: "°", quad: "\u2003", qquad: "\u2003\u2003", ",": "\u2009", ";": "\u2005",
    ":": "\u2005", "!": "", " ": " ", colon: ":", lbrace: "{", rbrace: "}", "{": "{", "}": "}", "%": "%", "_": "_",
    "#": "#", "&": "&", "$": "$", backslash: "\\", dagger: "†", checkmark: "✓", coloneqq: "≔",
  };
  const REL = new Set("leftarrow rightarrow to gets leftrightarrow Leftarrow Rightarrow Leftrightarrow implies iff mapsto longrightarrow in notin ni le leq ge geq neq ne approx sim simeq cong equiv propto ll gg subset supset subseteq supseteq coloneqq".split(" "));
  const BB = { C: "ℂ", N: "ℕ", P: "ℙ", Q: "ℚ", R: "ℝ", Z: "ℤ", E: "𝔼", "1": "𝟙" };
  const CAL = { L: "ℒ", H: "ℋ", F: "ℱ", B: "ℬ", E: "ℰ", M: "ℳ", R: "ℛ", I: "ℐ", O: "𝒪", N: "𝒩", D: "𝒟", A: "𝒜", S: "𝒮", X: "𝒳", Y: "𝒴" };
  const ACCENT = { hat: "\u0302", widehat: "\u0302", tilde: "\u0303", widetilde: "\u0303", bar: "\u0304", overline: "\u0305",
    vec: "\u20d7", dot: "\u0307", ddot: "\u0308", check: "\u030c", breve: "\u0306", acute: "\u0301", grave: "\u0300" };
  const FUNCS = new Set("sin cos tan cot sec csc arcsin arccos arctan sinh cosh tanh log ln lg exp lim limsup liminf max min sup inf arg det dim ker deg gcd Pr mod bmod hom tr rank sgn diag softmax argmax argmin".split(" "));

  /** TeX → [{text, italics, bold, sup, sub}]：近似成带上下标的文字（PDF 行内公式用） */
  RMD.texToRuns = tex => {
    const runs = [];
    let i = 0;
    const s = tex;
    const push = (text, st = {}) => { if (text) runs.push({ text, ...st }); };
    function group(j) {
      while (j < s.length && s[j] === " ") j++;
      if (s[j] === "{") {
        let depth = 0;
        for (let k = j; k < s.length; k++) {
          if (s[k] === "\\") { k++; continue; }
          if (s[k] === "{") depth++;
          else if (s[k] === "}" && --depth === 0) return [s.slice(j + 1, k), k + 1];
        }
        return [s.slice(j + 1), s.length];
      }
      if (s[j] === "\\") {
        const m = /^\\([A-Za-z]+|.)/.exec(s.slice(j));
        return [m[0], j + m[0].length];
      }
      return [s[j] || "", j + 1];
    }
    const flat = t => RMD.texToRuns(t).map(r => r.text).join("");
    const plain = t => t.replace(/\\[,;:! ]/g, " ").replace(/[{}]/g, "");
    while (i < s.length) {
      const c = s[i];
      if (c === "\\") {
        const m = /^\\([A-Za-z]+|.)/.exec(s.slice(i));
        const name = m[1];
        i += m[0].length;
        if (name === "label" || name === "tag") { i = group(i)[1]; continue; }
        if (name === "left" || name === "right" || /^[Bb]igg?[lr]?$/.test(name) || /^(displaystyle|textstyle|limits|nolimits|nonumber|notag)$/.test(name)) {
          if (s[i] === ".") i++;
          continue;
        }
        if (name === "frac" || name === "dfrac" || name === "tfrac") {
          let a, b;
          [a, i] = group(i); [b, i] = group(i);
          const fa = flat(a), fb = flat(b);
          const wrap = x => x.length > 1 && /[^\w.]/.test(x) ? `(${x})` : x;
          push(`${wrap(fa)}/${wrap(fb)}`, { italics: true });
          continue;
        }
        if (name === "sqrt") {
          let a;
          if (s[i] === "[") { const e = s.indexOf("]", i); i = e + 1; }
          [a, i] = group(i);
          const fa = flat(a);
          push("√" + (fa.length > 1 ? `(${fa})` : fa));
          continue;
        }
        if (name === "mathbb" || name === "mathds") { let a; [a, i] = group(i); push([...a].map(ch => BB[ch] || ch).join("")); continue; }
        if (name === "mathcal" || name === "mathscr") { let a; [a, i] = group(i); push([...a].map(ch => CAL[ch] || ch).join("")); continue; }
        if (/^(mathrm|text|textrm|mathup|operatorname|mbox|textnormal|mathsf|texttt|mathtt)$/.test(name)) {
          let a; [a, i] = group(i); push(plain(a)); continue;
        }
        if (/^(mathbf|boldsymbol|bm|textbf)$/.test(name)) {
          let a; [a, i] = group(i);
          for (const r of RMD.texToRuns(a)) runs.push({ ...r, bold: true });
          continue;
        }
        if (/^(mathit|textit|emph)$/.test(name)) { let a; [a, i] = group(i); push(plain(a), { italics: true }); continue; }
        if (ACCENT[name]) {
          let a; [a, i] = group(i);
          const fa = flat(a);
          push(fa + ACCENT[name], { italics: /^[A-Za-z]$/.test(fa) });
          continue;
        }
        if (FUNCS.has(name)) { push(name); continue; }
        if (REL.has(name)) { push(` ${SYM[name]} `); continue; }
        if (SYM[name] !== undefined) { push(SYM[name], { italics: /^[α-ωϵϑϕϖϱς]$/.test(SYM[name]) }); continue; }
        push(name);   // 不认识的命令：输出名字
        continue;
      }
      if (c === "^" || c === "_") {
        let a;
        [a, i] = group(i + 1);
        const key = c === "^" ? "sup" : "sub";
        const inner = a === "\\prime" ? [{ text: "′" }] : RMD.texToRuns(a);
        for (const r of inner) runs.push({ ...r, text: r.text.replace(/ +/g, ""), [key]: true });
        continue;
      }
      if (c === "{" || c === "}") { i++; continue; }
      if (c === "&") { push(" "); i++; continue; }
      if (c === "~") { push(" "); i++; continue; }
      if (c === "'") { push("′"); i++; continue; }
      if (/[A-Za-z]/.test(c)) { push(c, { italics: true }); i++; continue; }
      if (c === "-") { push("−"); i++; continue; }
      if (c === " " || c === "\n" || c === "\t") { i++; continue; }
      if (/[=<>+]/.test(c)) { push(` ${c} `); i++; continue; }
      push(c);
      i++;
    }
    // 合并相邻同样式
    const out = [];
    for (const r of runs) {
      const p = out[out.length - 1];
      if (p && !!p.italics === !!r.italics && !!p.bold === !!r.bold && !!p.sup === !!r.sup && !!p.sub === !!r.sub) p.text += r.text;
      else out.push({ ...r });
    }
    for (const r of out) r.text = r.text.replace(/ {2,}/g, " ");
    if (out.length) out[0].text = out[0].text.replace(/^ /, "");
    if (out.length) out[out.length - 1].text = out[out.length - 1].text.replace(/ $/, "");
    return out;
  };

  // ---------------------------------------------------------------- SVG → PNG（EPUB 用）
  RMD.svgInfo = svg => ({
    w: parseFloat(svg.getAttribute("width")) || 1,
    h: parseFloat(svg.getAttribute("height")) || 1,
    va: parseFloat((svg.getAttribute("style") || "").match(/vertical-align:\s*(-?[\d.]+)ex/)?.[1] || "0"),
  });
  RMD.svgToPng = (svg, pxPerEx = 22) => new Promise((resolve, reject) => {
    const info = RMD.svgInfo(svg);
    const clone = svg.cloneNode(true);
    const W = Math.max(1, Math.round(info.w * pxPerEx)), H = Math.max(1, Math.round(info.h * pxPerEx));
    clone.setAttribute("width", W);
    clone.setAttribute("height", H);
    clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
    clone.removeAttribute("style");
    const xml = new XMLSerializer().serializeToString(clone).replace(/currentColor/g, "#000");
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const g = c.getContext("2d");
      g.drawImage(img, 0, 0, W, H);
      c.toBlob(async b => b ? resolve({ bytes: new Uint8Array(await b.arrayBuffer()), ...info }) : reject(new Error("toBlob")), "image/png");
    };
    img.onerror = () => reject(new Error("svg image"));
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(xml);
  });
})();
