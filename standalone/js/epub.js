/* rmd · 渲染后的预览 DOM → EPUB 3（附 toc.ncx）。公式转为 PNG 图片，字号交给阅读器。 */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;
  const XHTML_NS = "http://www.w3.org/1999/xhtml";
  const MEDIA = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp" };

  const EPUB_CSS = () => RMD.BASE_CSS.replace(/body \{ font-size: [^;]+;/, "body {") + `
.math-display { text-align: center; }
img.math { max-width: 100%; }`;

  function page(title, body, lang) {
    return `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="${XHTML_NS}" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}" xml:lang="${lang}">\n` +
      `<head><meta charset="utf-8"/><title>${RMD.esc(title)}</title><link rel="stylesheet" type="text/css" href="../style.css"/></head>\n<body>\n${body}\n</body></html>\n`;
  }
  const serialize = nodes => {
    const ser = new XMLSerializer();
    return nodes.map(n => ser.serializeToString(n)).join("\n").replace(/ xmlns="http:\/\/www\.w3\.org\/1999\/xhtml"/g, "");
  };

  /** root：已渲染公式的预览 DOM；resolve(src) → {blob,type}；返回 EPUB Blob */
  RMD.makeEpub = async (root, meta, resolve) => {
    const lang = meta.lang === "zh" ? "zh-CN" : "en";
    const work = root.cloneNode(true);
    const files = new Map();     // epub 内路径 → Uint8Array
    let nImg = 0;

    // 公式 → PNG
    for (const span of work.querySelectorAll("span.rmd-math")) {
      const svg = span.querySelector("svg");
      if (!svg) { span.replaceWith(document.createTextNode(span.dataset.tex)); continue; }
      try {
        const display = span.dataset.display === "1";
        const png = await RMD.svgToPng(svg);
        const name = `images/m${++nImg}.png`;
        files.set(name, png.bytes);
        const img = document.createElement("img");
        img.className = "math";
        img.setAttribute("alt", span.dataset.tex.slice(0, 300));
        img.setAttribute("src", "../" + name);
        img.setAttribute("style", `width:${png.w.toFixed(3)}ex;height:${png.h.toFixed(3)}ex;vertical-align:${display ? 0 : png.va.toFixed(3)}ex`);
        span.replaceWith(img);
      } catch {
        span.replaceWith(document.createTextNode(span.dataset.tex));
      }
    }
    // 普通图片
    for (const img of work.querySelectorAll("img:not(.math)")) {
      const r = await resolve(img.getAttribute("src") || "").catch(() => null);
      const ext = r && (r.type.split("/")[1] || "").replace("jpeg", "jpg").replace("svg+xml", "svg");
      if (!r || !MEDIA[ext]) {
        const s = document.createElement("span");
        s.className = "missing-img";
        s.textContent = `[${img.alt || "image"}]`;
        img.replaceWith(s);
        continue;
      }
      const name = `images/i${++nImg}.${ext}`;
      files.set(name, new Uint8Array(await r.blob.arrayBuffer()));
      img.setAttribute("src", "../" + name);
    }
    // 复选框 → 符号；去掉脚注回链
    for (const inp of work.querySelectorAll("input")) inp.replaceWith(document.createTextNode(inp.hasAttribute("checked") ? "☑ " : "☐ "));
    for (const a of work.querySelectorAll("a.footnote-backref")) a.remove();

    // 分章：幻灯片一页一章；其余在 h1/h2 处
    const chapters = [];
    const top = meta.slides ? [...work.children] : [...work.childNodes];
    for (const n of top) {
      const isH = n.nodeType === 1 && /^H[12]$/.test(n.tagName);
      if (meta.slides || !chapters.length || isH) chapters.push([]);
      chapters[chapters.length - 1].push(n);
    }
    const toc = [];
    const chapterFiles = chapters.map((nodes, k) => {
      const fname = `text/ch${String(k + 1).padStart(4, "0")}.xhtml`;
      let hid = 0, any = false;
      for (const n of nodes) {
        if (n.nodeType !== 1) continue;
        const hs = /^H[1-3]$/.test(n.tagName) ? [n] : [...n.querySelectorAll("h1,h2,h3")];
        for (const h of hs) {
          h.id = `h${k + 1}-${++hid}`;
          const text = h.textContent.trim();
          if (text) { toc.push([+h.tagName[1], text, `${fname}#${h.id}`]); any = true; }
        }
      }
      if (!any) toc.push([1, chapters.length > 1 ? `${meta.title} (${k + 1})` : meta.title, fname]);
      return [fname, page(meta.title, serialize(nodes), lang)];
    });

    // nav.xhtml（嵌套 ol）与 toc.ncx
    const base = Math.min(...toc.map(t => t[0]));
    let nav = "", prev = 0;
    for (const [lvl0, text, href] of toc) {
      const lvl = Math.min(lvl0 - base + 1, prev + 1);
      nav += lvl > prev ? "<ol>" : "</li>" + "</ol></li>".repeat(prev - lvl);
      nav += `<li><a href="${href}">${RMD.esc(text)}</a>`;
      prev = lvl;
    }
    nav += "</li>" + "</ol></li>".repeat(Math.max(0, prev - 1)) + "</ol>";
    const navDoc = `<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="${XHTML_NS}" xmlns:epub="http://www.idpf.org/2007/ops" lang="${lang}">` +
      `<head><meta charset="utf-8"/><title>${RMD.esc(meta.title)}</title></head><body><nav epub:type="toc" id="toc">` +
      `<h1>${meta.lang === "zh" ? "目录" : "Contents"}</h1>${nav}</nav></body></html>`;
    const uid = "urn:uuid:" + (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()));
    const ncx = `<?xml version="1.0" encoding="utf-8"?>\n<ncx xmlns="http://www.daisy.org/z3986/2005/ncx/" version="2005-1">` +
      `<head><meta name="dtb:uid" content="${uid}"/></head><docTitle><text>${RMD.esc(meta.title)}</text></docTitle><navMap>` +
      toc.map(([, t, h], i) => `<navPoint id="np${i + 1}" playOrder="${i + 1}"><navLabel><text>${RMD.esc(t)}</text></navLabel><content src="${h}"/></navPoint>`).join("") +
      `</navMap></ncx>`;

    const manifest = ['<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>',
      '<item id="ncx" href="toc.ncx" media-type="application/x-dtbncx+xml"/>',
      '<item id="css" href="style.css" media-type="text/css"/>'];
    const spine = [];
    chapterFiles.forEach(([f], k) => {
      manifest.push(`<item id="c${k + 1}" href="${f}" media-type="application/xhtml+xml"/>`);
      spine.push(`<itemref idref="c${k + 1}"/>`);
    });
    let k = 0;
    for (const name of files.keys()) manifest.push(`<item id="i${++k}" href="${name}" media-type="${MEDIA[name.split(".").pop()]}"/>`);
    const now = new Date().toISOString().replace(/\.\d+Z$/, "Z");
    // 设备按 dc:title 显示 EPUB：用文件名，和 PDF 一致
    const shown = meta.name || meta.title;
    const opf = `<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="uid" xml:lang="${lang}">` +
      `<metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="uid">${uid}</dc:identifier><dc:title>${RMD.esc(shown)}</dc:title>` +
      `<dc:language>${lang}</dc:language><dc:creator>rmd</dc:creator><meta property="dcterms:modified">${now}</meta></metadata>` +
      `<manifest>${manifest.join("")}</manifest><spine toc="ncx">${spine.join("")}</spine></package>`;
    const container = '<?xml version="1.0" encoding="utf-8"?>\n<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">' +
      '<rootfiles><rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>';

    const entries = [
      { name: "mimetype", data: "application/epub+zip", store: true },
      { name: "META-INF/container.xml", data: container },
      { name: "OEBPS/content.opf", data: opf },
      { name: "OEBPS/nav.xhtml", data: navDoc },
      { name: "OEBPS/toc.ncx", data: ncx },
      { name: "OEBPS/style.css", data: EPUB_CSS() },
      ...chapterFiles.map(([f, c]) => ({ name: "OEBPS/" + f, data: c })),
      ...[...files].map(([n, d]) => ({ name: "OEBPS/" + n, data: d, store: true })),
    ];
    return RMD.zip(entries, "application/epub+zip");
  };
})();
