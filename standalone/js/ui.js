/* rmd · 页面逻辑 */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;
  const $ = id => document.getElementById(id);

  // ---------------------------------------------------------------- 文案
  const I18N = {
    zh: {
      files: "文件", new: "新建", openFile: "打开文件", openFolder: "打开文件夹", export: "导出", format: "格式", both: "两者",
      notes: "批注区（PDF）", sNone: "无", sLeft: "左", sRight: "右", sTop: "上", sBottom: "下", sCornell: "康奈尔",
      pBlank: "空白", pLines: "横线", pGrid: "方格", pDots: "点阵", size: "字号", needFmt: "至少选一种格式",
      thumbTip: "页面示意：灰色是正文，浅绿是留给笔批注的区域。康奈尔笔记：左侧线索栏 + 底部总结栏。",
      download: "下载", beside: "存到源文件旁", push: "发送到 reMarkable", save: "保存", saveAs: "另存为",
      tabText: "预览", tabPages: "版式（PDF）", deviceOn: "设备已连接", deviceOff: "设备未连接",
      deviceTip: "用 USB 连上 reMarkable，并在设备上打开 设置 → 存储 → USB 网页界面",
      dropHere: "松开以打开文件", cancel: "取消", ok: "确定",
      noFolder: "还没打开文件夹。也可以直接把 .md / .tex 文件拖进窗口。",
      folderRO: "此浏览器只能读取文件夹：保存会下载到“下载”文件夹。用 Chrome 或 Edge 打开本页可以直接写回原文件。",
      folderRW: "可直接保存回此文件夹。", emptyDir: "这里没有 Markdown / LaTeX / PDF / EPUB 文件。",
      untitled: "未命名", saved: "已保存", downloaded: "已下载到“下载”文件夹：", savedTo: "已保存：",
      working: "正在生成…", building: "正在生成 {f}…", pushed: "已发送 {f} 到 reMarkable，请在设备上查看。",
      noDevice: "连不上设备。请用 USB 连接 reMarkable，并在设备上开启 设置 → 存储 → USB 网页界面。",
      failed: "失败：", unsaved: "有未保存的修改，确定放弃吗？", discard: "放弃修改",
      saveAsTitle: "另存为", saveAsText: "文件名（.md 或 .tex）：", overwrite: "“{f}” 已存在，要覆盖吗？",
      sendTitle: "发送到 reMarkable", sendText: "把 “{f}” 发送到设备？", needFolder: "源文件不在可写文件夹里：已改为下载。",
      restored: "已恢复上次未保存的草稿。", words: "{n} 字", pagesBtn: "重新生成", lines: "{n} 行",
      sampleName: "示例.md", noteLabel: "批注区", about: "关于", thirdParty: "第三方组件与许可证",
      aboutBody: ["在浏览器里把 Markdown / LaTeX 转成适合 reMarkable 的 PDF / EPUB，并通过 USB 发送到设备，用笔批注。",
        "按 Apache License 2.0 开源。本软件按“现状”提供，不附带任何担保；作者不对使用造成的任何损失负责。",
        "非官方项目，与 reMarkable AS 无任何关联。“reMarkable”是 reMarkable AS 的商标，这里只用来说明兼容的设备。",
        "隐私：全部处理都在本机浏览器里完成，不收集、不上传任何数据。只有点“发送到 reMarkable”时，文件才会经 USB 发往设备（10.11.99.1）。草稿保存在本浏览器的本地存储中。"], bigDoc: "文档较大，生成可能需要一些时间…",
    },
    en: {
      files: "Files", new: "New", openFile: "Open file", openFolder: "Open folder", export: "Export", format: "Format", both: "Both",
      notes: "Note area (PDF)", sNone: "None", sLeft: "Left", sRight: "Right", sTop: "Top", sBottom: "Bottom", sCornell: "Cornell",
      pBlank: "Blank", pLines: "Lines", pGrid: "Grid", pDots: "Dots", size: "Font", needFmt: "Pick at least one format",
      thumbTip: "Page sketch: grey is the text, green is the space left for pen notes. Cornell: cue column on the left plus a summary strip at the bottom.",
      download: "Download", beside: "Save by source", push: "Send to reMarkable", save: "Save", saveAs: "Save as",
      tabText: "Preview", tabPages: "Pages (PDF)", deviceOn: "Device connected", deviceOff: "No device",
      deviceTip: "Connect the reMarkable by USB and enable Settings → Storage → USB web interface",
      dropHere: "Drop to open", cancel: "Cancel", ok: "OK",
      noFolder: "No folder open. You can also drop .md / .tex files onto this window.",
      folderRO: "This browser can only read folders: saving downloads to your Downloads folder. Open this page in Chrome or Edge to save in place.",
      folderRW: "Saves go straight back to this folder.", emptyDir: "No Markdown / LaTeX / PDF / EPUB files here.",
      untitled: "Untitled", saved: "Saved", downloaded: "Downloaded to your Downloads folder: ", savedTo: "Saved: ",
      working: "Working…", building: "Building {f}…", pushed: "Sent {f} to the reMarkable. Check the device.",
      noDevice: "Can't reach the device. Connect it by USB and enable Settings → Storage → USB web interface.",
      failed: "Failed: ", unsaved: "You have unsaved changes. Discard them?", discard: "Discard",
      saveAsTitle: "Save as", saveAsText: "File name (.md or .tex):", overwrite: "“{f}” exists. Overwrite?",
      sendTitle: "Send to reMarkable", sendText: "Send “{f}” to the device?", needFolder: "The source isn't in a writable folder, so it was downloaded instead.",
      restored: "Restored your last unsaved draft.", words: "{n} chars", pagesBtn: "Rebuild", lines: "{n} lines",
      sampleName: "sample.md", noteLabel: "Notes", about: "About", thirdParty: "Third-party components and licenses",
      aboutBody: ["Turns Markdown / LaTeX into reMarkable-friendly PDF / EPUB in your browser and sends it to the tablet over USB for pen annotation.",
        "Open source under the Apache License 2.0. Provided \"as is\", without warranty of any kind; the authors are not liable for any damage arising from its use.",
        "Unofficial: not affiliated with reMarkable AS. \"reMarkable\" is a trademark of reMarkable AS, used here only to name the compatible device.",
        "Privacy: everything runs locally in your browser; nothing is collected or uploaded. Files leave the browser only when you click \"Send to reMarkable\", and then only to the device over USB (10.11.99.1). Drafts are kept in this browser's local storage."], bigDoc: "Large document; this may take a while…",
    },
  };
  let lang = localStorage.getItem("rmd.lang") || (navigator.language.startsWith("zh") ? "zh" : "en");
  const t = (k, vars = {}) => (I18N[lang][k] || k).replace(/\{(\w+)\}/g, (_, v) => vars[v] ?? "");
  function applyLang() {
    document.documentElement.lang = lang === "zh" ? "zh-CN" : "en";
    for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
    for (const el of document.querySelectorAll("[data-i18n-title]")) el.title = t(el.dataset.i18nTitle);
    $("lang").textContent = lang === "zh" ? "EN" : "中文";
    updateDevicePill();
    updateHeader();
    renderTree();
    if ($("sheet")) layoutSheet();
  }

  // ---------------------------------------------------------------- 状态
  const S = {
    folder: null, cwd: "",
    file: null,          // {name, path?, kind, origin: "folder"|"import"|"new"}
    text: "", saved: "", meta: null,
    opts: loadOpts(),
    tab: "text", device: false, pagesStale: true,
  };
  function loadOpts() {
    const o = { fmt: ["pdf"], fontSize: 11, notes: { side: "right", size: 22, pattern: "blank" } };
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem("rmd.opts") || "{}"); } catch { /* 忽略 */ }
    if (Array.isArray(saved.fmt) && saved.fmt.length) o.fmt = saved.fmt.filter(f => f === "pdf" || f === "epub");
    if (!o.fmt.length) o.fmt = ["pdf"];
    if (saved.fontSize) o.fontSize = saved.fontSize;
    if (saved.notes) Object.assign(o.notes, saved.notes);
    return o;
  }
  const dirty = () => S.text !== S.saved;
  const saveOpts = () => localStorage.setItem("rmd.opts", JSON.stringify(S.opts));

  function toast(msg, err = false, ms = 4200) {
    const d = document.createElement("div");
    d.className = "toast" + (err ? " err" : "");
    d.textContent = msg;
    $("toasts").append(d);
    setTimeout(() => d.remove(), err ? ms * 1.6 : ms);
  }
  function dialog({ title, text, input = null, ok = t("ok") }) {
    return new Promise(resolve => {
      const dlg = $("dlg");
      $("dlg-title").textContent = title;
      $("dlg-text").textContent = text || "";
      const inp = $("dlg-input");
      inp.classList.toggle("hidden", input === null);
      if (input !== null) inp.value = input;
      $("dlg-ok").textContent = ok;
      const done = v => { dlg.close(); $("dlg-ok").onclick = $("dlg-cancel").onclick = null; inp.onkeydown = null; resolve(v); };
      $("dlg-ok").onclick = () => done(input === null ? true : inp.value.trim());
      $("dlg-cancel").onclick = () => done(null);
      dlg.oncancel = e => { e.preventDefault(); done(null); };
      inp.onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); $("dlg-ok").click(); } };
      dlg.showModal();
      if (input !== null) { inp.focus(); const dot = inp.value.lastIndexOf("."); inp.setSelectionRange(0, dot > 0 ? dot : inp.value.length); }
    });
  }

  // ---------------------------------------------------------------- 头部
  function updateHeader() {
    const f = S.file;
    const name = f ? f.name : t("untitled");
    const where = f && f.origin === "folder" && S.folder ? `${S.folder.name}/${RMD.dirOf(f.path) ? RMD.dirOf(f.path) + "/" : ""}` : "";
    $("docname").innerHTML = `${RMD.esc(where)}<b>${RMD.esc(name)}</b>${dirty() ? ' <span class="dirty">●</span>' : ""}`;
    document.title = `${dirty() ? "● " : ""}${name} · rmd`;
    $("kind").textContent = (f && f.kind === "tex" ? "LaTeX" : "Markdown") + " · " + t("lines", { n: S.text.split("\n").length });
    $("beside").disabled = !(S.folder && S.folder.writable && f && f.origin === "folder");
  }
  function updateDevicePill() {
    const p = $("device");
    p.classList.toggle("on", S.device);
    p.querySelector("span").textContent = t(S.device ? "deviceOn" : "deviceOff");
  }
  async function pollDevice() {
    S.device = await RMD.deviceReachable();
    updateDevicePill();
  }

  // ---------------------------------------------------------------- 文件夹
  async function renderTree() {
    const tree = $("tree"), crumbs = $("crumbs");
    $("folder-note").textContent = S.folder ? t(S.folder.writable ? "folderRW" : "folderRO") : "";
    if (!S.folder) { crumbs.innerHTML = ""; tree.innerHTML = `<div class="empty">${RMD.esc(t("noFolder"))}</div>`; return; }
    const parts = S.cwd ? S.cwd.split("/") : [];
    crumbs.innerHTML = `<a data-p="">${RMD.esc(S.folder.name)}</a>` +
      parts.map((p, i) => ` / <a data-p="${RMD.esc(parts.slice(0, i + 1).join("/"))}">${RMD.esc(p)}</a>`).join("");
    for (const a of crumbs.querySelectorAll("a")) a.onclick = () => { S.cwd = a.dataset.p; renderTree(); };
    let items;
    try { items = await S.folder.list(S.cwd); }
    catch (e) { tree.innerHTML = `<div class="empty">${RMD.esc(String(e.message || e))}</div>`; return; }
    if (S.cwd) items.unshift({ name: "..", type: "up", path: RMD.dirOf(S.cwd) });
    if (!items.length) { tree.innerHTML = `<div class="empty">${RMD.esc(t("emptyDir"))}</div>`; return; }
    tree.innerHTML = "";
    for (const it of items) {
      const d = document.createElement("div");
      d.className = "item" + (S.file && S.file.origin === "folder" && S.file.path === it.path ? " active" : "");
      const icon = it.type === "dir" || it.type === "up" ? "📁" : it.type === "pdf" || it.type === "epub" ? "📄" : "📝";
      const tag = it.type === "dir" || it.type === "up" ? "" : `<span class="tag">${it.type === "md" ? it.name.split(".").pop() : it.type}</span>`;
      d.innerHTML = `<span>${icon}</span><span class="nm">${RMD.esc(it.name)}</span>${tag}`;
      d.onclick = () => openItem(it);
      tree.append(d);
    }
  }
  async function openItem(it) {
    if (it.type === "dir" || it.type === "up") { S.cwd = it.path; renderTree(); return; }
    const file = await S.folder.read(it.path);
    if (it.type === "pdf" || it.type === "epub") return sendExisting(file);
    if (!(await confirmDiscard())) return;
    loadText(await file.text(), { name: it.name, path: it.path, kind: RMD.fileKind(it.name), origin: "folder" });
  }
  async function openFolder() {
    if (RMD.canWriteFolders) {
      try {
        S.folder = await RMD.openFolderPicker();
        RMD.idbSet("folder", S.folder.root).catch(() => {});
      } catch (e) { if (e.name !== "AbortError") toast(t("failed") + e.message, true); return; }
      S.cwd = "";
      renderTree();
    } else {
      $("pick-dir").click();
    }
  }
  async function restoreFolder() {
    if (!RMD.canWriteFolders) return;
    try {
      const h = await RMD.idbGet("folder");
      if (!h) return;
      // 权限在新会话里需要用户点击才能重新授予；先试一下
      if ((await h.queryPermission({ mode: "readwrite" })) === "granted") { S.folder = RMD.folderFromHandle(h); renderTree(); return; }
      $("folder-note").innerHTML = "";
      const b = document.createElement("button");
      b.className = "btn small";
      b.textContent = (lang === "zh" ? "重新打开 " : "Reopen ") + h.name;
      b.onclick = async () => {
        if ((await h.requestPermission({ mode: "readwrite" })) === "granted") { S.folder = RMD.folderFromHandle(h); S.cwd = ""; renderTree(); }
      };
      $("tree").innerHTML = "";
      $("tree").append(b);
    } catch { /* 忽略 */ }
  }

  // ---------------------------------------------------------------- 打开 / 保存
  async function confirmDiscard() {
    if (!dirty()) return true;
    return !!(await dialog({ title: t("discard"), text: t("unsaved"), ok: t("discard") }));
  }
  function loadText(text, file) {
    S.file = file;
    S.text = S.saved = text;
    $("editor").value = text;
    $("editor").scrollTop = 0;
    $("view-text").scrollTop = 0;
    storeDraft();
    render();
    updateHeader();
    renderTree();
  }
  async function openFiles(files) {
    for (const f of files) {
      const kind = RMD.fileKind(f.name);
      if (kind === "pdf" || kind === "epub") { await sendExisting(f); continue; }
      if (!kind) { toast(`${t("failed")}${f.name}`, true); continue; }
      if (!(await confirmDiscard())) return;
      loadText(await f.text(), { name: f.name, kind, origin: "import" });
      return;
    }
  }
  async function newDoc() {
    if (!(await confirmDiscard())) return;
    loadText("", { name: t("untitled") + ".md", kind: "md", origin: "new" });
    $("editor").focus();
  }
  async function save(as = false) {
    const f = S.file;
    let name = f.name;
    const inFolder = S.folder && S.folder.writable;
    if (as || f.origin === "new") {
      name = await dialog({ title: t("saveAsTitle"), text: t("saveAsText"), input: name });
      if (!name) return;
      if (!/\.(md|markdown|mdown|mkd|tex|latex|ltx|txt)$/i.test(name)) name += ".md";
      name = RMD.safeName(name);
    }
    const blob = new Blob([S.text], { type: "text/plain;charset=utf-8" });
    if (inFolder && (f.origin === "folder" || as || f.origin === "new")) {
      const path = !as && f.origin === "folder" ? f.path : RMD.joinPath(f.origin === "folder" ? RMD.dirOf(f.path) : S.cwd, name);
      if ((as || f.origin !== "folder") && (await S.folder.exists(path)) &&
          !(await dialog({ title: t("saveAsTitle"), text: t("overwrite", { f: name }) }))) return;
      try { await S.folder.write(path, blob); }
      catch (e) { toast(t("failed") + e.message, true); return; }
      S.file = { name, path, kind: RMD.kindOf(name), origin: "folder" };
      toast(t("savedTo") + path);
    } else {
      RMD.download(blob, name);
      S.file = { ...f, name, kind: RMD.kindOf(name), origin: f.origin === "new" ? "import" : f.origin };
      toast(t("downloaded") + name);
    }
    S.saved = S.text;
    storeDraft();
    updateHeader();
    renderTree();
    if (as) render();
  }

  // 草稿：防止关掉页面丢内容
  function storeDraft() {
    try {
      localStorage.setItem("rmd.draft", JSON.stringify({ file: S.file, text: S.text, saved: S.text === S.saved ? null : S.saved }));
    } catch { /* 太大存不下就算了 */ }
  }

  // ---------------------------------------------------------------- 预览
  let renderTimer = 0, renderSeq = 0;
  function render() {
    const seq = ++renderSeq;
    const pv = $("preview");
    let meta;
    try { meta = RMD.parse(S.text, S.file.kind, S.file.name); }
    catch (e) { pv.innerHTML = `<pre>${RMD.esc(e.stack || e)}</pre>`; return; }
    S.meta = meta;
    pv.innerHTML = meta.html;
    pv.lang = meta.lang === "zh" ? "zh-CN" : "en";
    RMD.renderMath(pv);
    fixImages(pv, seq);
    S.pagesStale = true;
    if (S.tab === "pages") schedulePages();
    $("stat").textContent = t("words", { n: S.text.replace(/\s/g, "").length.toLocaleString() });
  }
  function scheduleRender() {
    clearTimeout(renderTimer);
    const n = S.text.length;
    renderTimer = setTimeout(render, n > 200000 ? 900 : n > 50000 ? 450 : 180);
  }
  const blobUrls = new Map();
  /** 相对路径图片：从打开的文件夹里找 */
  async function fixImages(root, seq) {
    for (const img of root.querySelectorAll("img")) {
      const src = img.getAttribute("src") || "";
      if (/^(data:|blob:|https?:)/i.test(src)) continue;
      img.dataset.orig = src;
      const r = await resolveImage(src);
      if (seq !== renderSeq) return;
      if (r) {
        const key = r.path;
        if (!blobUrls.has(key)) blobUrls.set(key, URL.createObjectURL(r.blob));
        img.src = blobUrls.get(key);
      }
    }
  }
  const IMG_TYPES = { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", svg: "image/svg+xml", webp: "image/webp" };
  async function resolveImage(src) {
    src = decodeURIComponent(src.trim());
    if (/^(data:|blob:)/i.test(src)) { const b = await (await fetch(src)).blob(); return { blob: b, type: b.type, path: src }; }
    if (/^https?:/i.test(src)) {
      try { const b = await (await fetch(src)).blob(); return { blob: b, type: b.type, path: src }; } catch { return null; }
    }
    if (!S.folder || !S.file || S.file.origin !== "folder") return null;
    const base = RMD.dirOf(S.file.path);
    const cands = [src];
    if (S.file.kind === "tex" && !/\.\w+$/.test(src)) cands.splice(0, 1, ...["pdf", "png", "jpg", "jpeg"].map(e => `${src}.${e}`));
    for (const c of cands) {
      const path = RMD.joinPath(base, c);
      try {
        const f = await S.folder.read(path);
        const ext = path.split(".").pop().toLowerCase();
        if (!IMG_TYPES[ext]) continue;
        return { blob: f, type: IMG_TYPES[ext], path };
      } catch { /* 下一个 */ }
    }
    return null;
  }
  // 导出时：已替换成 blob: 的图片按原地址找
  const resolveForExport = async src => {
    if (/^blob:/i.test(src)) { const b = await (await fetch(src)).blob(); return { blob: b, type: b.type }; }
    return resolveImage(src);
  };

  // ---------------------------------------------------------------- 版式预览
  let pagesTimer = 0, pagesUrl = null, pagesBusy = false;
  function schedulePages() { clearTimeout(pagesTimer); pagesTimer = setTimeout(buildPages, 900); }
  async function buildPages() {
    if (!S.pagesStale || S.tab !== "pages") return;
    if (pagesBusy) { schedulePages(); return; }
    pagesBusy = true;
    S.pagesStale = false;
    const view = $("view-pages");
    if (!pagesUrl) view.innerHTML = `<div class="busy"><div class="spin"></div>${RMD.esc(t("working"))}</div>`;
    try {
      const blob = await makePdf();
      if (pagesUrl) URL.revokeObjectURL(pagesUrl);
      pagesUrl = URL.createObjectURL(blob);
      view.innerHTML = "";
      const fr = document.createElement("iframe");
      fr.id = "pages";
      fr.src = pagesUrl + "#view=FitH";
      view.append(fr);
    } catch (e) {
      console.error(e);
      view.innerHTML = `<div class="busy">${RMD.esc(t("failed") + (e.message || e))}</div>`;
    } finally { pagesBusy = false; }
  }
  function setTab(tab) {
    S.tab = tab;
    for (const b of $("tabs").children) b.classList.toggle("on", b.dataset.v === tab);
    $("view-text").classList.toggle("hidden", tab !== "text");
    $("view-pages").classList.toggle("hidden", tab !== "pages");
    if (tab === "pages" && S.pagesStale) { clearTimeout(pagesTimer); buildPages(); }
  }

  // ---------------------------------------------------------------- 导出
  function flushRender() { if (renderTimer) { clearTimeout(renderTimer); renderTimer = 0; render(); } }
  async function makePdf() {
    flushRender();
    const pv = $("preview");
    await RMD.prepareImages(pv, resolveForExport);
    return RMD.makePdf(pv, S.meta, S.opts);
  }
  async function makeEpub() {
    flushRender();
    return RMD.makeEpub($("preview"), S.meta, resolveForExport);
  }
  const formats = () => ["pdf", "epub"].filter(f => S.opts.fmt.includes(f));
  async function build(fmt) {
    const name = `${RMD.safeName(S.meta.name || RMD.stem(S.file.name))}.${fmt}`;
    return { name, blob: fmt === "pdf" ? await makePdf() : await makeEpub() };
  }
  async function withBusy(btn, fn) {
    const all = ["dl", "beside", "push"].map($);
    const label = btn.textContent;
    all.forEach(b => (b.disabled = true));
    btn.innerHTML = `<span class="spin" style="width:12px;height:12px"></span> ${RMD.esc(t("working"))}`;
    if (S.text.length > 150000) toast(t("bigDoc"));
    try { await fn(); }
    catch (e) { console.error(e); toast(t("failed") + (e.message || e), true); }
    finally { btn.textContent = label; all.forEach(b => (b.disabled = false)); updateHeader(); }
  }
  const doDownload = () => withBusy($("dl"), async () => {
    for (const fmt of formats()) { const { name, blob } = await build(fmt); RMD.download(blob, name); toast(t("downloaded") + name); }
  });
  const doBeside = () => withBusy($("beside"), async () => {
    for (const fmt of formats()) {
      const { name, blob } = await build(fmt);
      if (S.folder && S.folder.writable && S.file.origin === "folder") {
        const path = RMD.joinPath(RMD.dirOf(S.file.path), name);
        await S.folder.write(path, blob);
        toast(t("savedTo") + path);
      } else { RMD.download(blob, name); toast(t("needFolder")); }
    }
    renderTree();
  });
  const doPush = () => withBusy($("push"), async () => {
    if (!(await RMD.deviceReachable(4000))) { S.device = false; updateDevicePill(); toast(t("noDevice"), true); return; }
    S.device = true; updateDevicePill();
    for (const fmt of formats()) {
      const { name, blob } = await build(fmt);
      await RMD.uploadToDevice(blob, name);
      toast(t("pushed", { f: name }));
    }
  });
  async function sendExisting(file) {
    if (!(await dialog({ title: t("sendTitle"), text: t("sendText", { f: file.name }), ok: t("push") }))) return;
    if (!(await RMD.deviceReachable(4000))) { toast(t("noDevice"), true); return; }
    try { await RMD.uploadToDevice(file, file.name); toast(t("pushed", { f: file.name })); }
    catch (e) { toast(t("failed") + e.message, true); }
  }

  // ---------------------------------------------------------------- 导出选项
  function renderOpts() {
    const o = S.opts, n = o.notes;
    for (const b of $("fmt").children) b.classList.toggle("on", o.fmt.includes(b.dataset.v));
    for (const b of $("side").children) b.classList.toggle("on", b.dataset.v === n.side);
    for (const b of $("pattern").children) b.classList.toggle("on", b.dataset.v === n.pattern);
    $("nsize").value = n.size;
    $("nsize-v").textContent = n.size + "%";
    const none = n.side === "none";
    $("nsize-row").classList.toggle("off", none);
    $("pattern").style.opacity = none ? ".4" : "";
    $("pattern").style.pointerEvents = none ? "none" : "";
    $("fs").value = o.fontSize;
    $("fs-v").textContent = o.fontSize + "pt";
    const pdf = o.fmt.includes("pdf");
    for (const el of document.querySelectorAll("[data-pdf]")) el.style.opacity = pdf ? "" : ".45";
    drawThumb();
    layoutSheet();
  }
  /** 右侧预览按 PDF 页面等比缩放：宽度、页边距、字号一致，批注区按位置、大小、底纹画出来。
   *  预览不分页，上/下批注区只在开头/结尾各画一条示意；准确分页看“版式”页签。 */
  function layoutSheet() {
    const view = $("view-text"), sheet = $("sheet"), layer = $("note-layer"), pv = $("preview");
    const W = RMD.PAGE.w, H = RMD.PAGE.h;
    const avail = Math.max(260, view.clientWidth - 36);
    const k = Math.min(avail, 820) / W;
    const notes = S.opts.fmt.includes("pdf") ? S.opts.notes : { side: "none" };
    const L = RMD.pageLayout(notes);
    const [ml, mt, mr, mb] = L.margins.map(v => v * k);
    sheet.style.width = W * k + "px";
    pv.style.padding = `${mt}px ${mr}px ${mb}px ${ml}px`;
    pv.style.fontSize = S.opts.fontSize * k + "px";
    // 底纹（与 PDF 相同的间距：横线 22pt，方格/点阵 5 mm）
    const g = 14.17 * k, ln = 22 * k, C = "#d5d5d5";
    const bg = {
      blank: "",
      lines: `repeating-linear-gradient(to bottom, transparent 0, transparent ${ln - 1}px, ${C} ${ln - 1}px, ${C} ${ln}px)`,
      grid: `linear-gradient(to right, ${C} 1px, transparent 1px), linear-gradient(to bottom, ${C} 1px, transparent 1px)`,
      dots: `radial-gradient(circle, #b5b5b5 ${Math.max(0.8, 0.9 * k)}px, transparent ${Math.max(1.2, 1.3 * k)}px)`,
    }[L.pattern];
    const pos = (a, el) => {
      // 竖条（占满页高或康奈尔线索栏）随内容拉伸；横条贴在开头或结尾
      el.style.left = a.x * k + "px";
      el.style.width = a.w * k + "px";
      if (a.h > H * 0.5) { el.style.top = a.y * k + "px"; el.style.bottom = (H - a.y - a.h) * k + "px"; }
      else if (a.y < H / 2) { el.style.top = a.y * k + "px"; el.style.height = a.h * k + "px"; }
      else { el.style.bottom = (H - a.y - a.h) * k + "px"; el.style.height = a.h * k + "px"; }
    };
    layer.innerHTML = "";
    const pad = 14 * k;
    for (const a of L.areas) {
      const el = document.createElement("div");
      el.className = "note-area";
      const p = pad / k;
      pos({ x: a.x + p, y: a.y + p, w: a.w - 2 * p, h: a.h - 2 * p }, el);
      if (bg) {
        el.style.backgroundImage = bg;
        el.style.backgroundSize = L.pattern === "lines" ? "auto" : `${g}px ${g}px`;
      }
      el.innerHTML = `<span>${RMD.esc(t("noteLabel"))}</span>`;
      layer.append(el);
    }
    for (const [x1, y1, x2, y2] of L.seps) {
      const el = document.createElement("div");
      el.className = "note-sep";
      if (x1 === x2) {
        el.style.left = x1 * k + "px"; el.style.width = "1px";
        el.style.top = y1 * k + "px"; el.style.bottom = (H - y2) * k + "px";
      } else {
        el.style.left = x1 * k + "px"; el.style.width = (x2 - x1) * k + "px"; el.style.height = "1px";
        if (y1 < H / 2) el.style.top = y1 * k + "px"; else el.style.bottom = (H - y1) * k + "px";
      }
      layer.append(el);
    }
  }
  /** 页面示意图：与 PDF 用同一套版面计算 */
  function drawThumb() {
    const L = RMD.pageLayout(S.opts.notes), W = RMD.PAGE.w, H = RMD.PAGE.h;
    const [l, t, r, b] = L.margins;
    let svg = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg"><rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="#fff" stroke="#9a988f" stroke-width="3" rx="6"/>`;
    for (const a of L.areas) svg += `<rect x="${a.x + 8}" y="${a.y + 8}" width="${Math.max(0, a.w - 16)}" height="${Math.max(0, a.h - 16)}" fill="#9fcbb9" rx="4"/>`;
    for (const [x1, y1, x2, y2] of L.seps) svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#7d9b90" stroke-width="3"/>`;
    for (let y = t + 10, k = 0; y < H - b - 10; y += 30, k++)
      svg += `<rect x="${l}" y="${y}" width="${(W - l - r) * (k % 4 === 3 ? 0.6 : 1)}" height="12" fill="#cfcdc6" rx="3"/>`;
    $("thumb").innerHTML = svg + "</svg>";
  }
  function optChanged() {
    saveOpts();
    renderOpts();
    S.pagesStale = true;
    if (S.tab === "pages") schedulePages();
  }

  // ---------------------------------------------------------------- 示例文档
  const SAMPLE = {
    zh: `# 欢迎使用 rmd

在左边写 **Markdown** 或 **LaTeX**，右边实时预览；导出成 PDF / EPUB，或者一键发送到 reMarkable，再用笔批注。

## 支持的内容

- 中英文混排、*斜体*、\`行内代码\`、~~删除线~~、[链接](https://remarkable.com)
- 行内公式 $E = mc^2$，以及行间公式：

$$
\\int_0^1 x^2\\,dx = \\frac{1}{3}, \\qquad \\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}
$$

- [x] 任务列表
- [ ] 表格、代码块、引用、脚注[^1]

| 格式 | 适合 | 笔批注 |
|---|---|---|
| PDF | 版式固定，留有批注区 | ✓ |
| EPUB | 文字可重排、可调字号 | ✓ |

\`\`\`python
def hello(name):
    return f"你好，{name}"
\`\`\`

> 提示：PDF 每页都留有批注区，位置（上下左右或康奈尔笔记）、大小和底纹在左下角“批注区”里调。

[^1]: 脚注会放在文末。
`,
    en: `# Welcome to rmd

Write **Markdown** or **LaTeX** on the left and see it rendered on the right. Export to PDF / EPUB, or send it straight to your reMarkable and annotate with the pen.

## What works

- *Italics*, \`inline code\`, ~~strikethrough~~, [links](https://remarkable.com), 中文
- Inline math $E = mc^2$ and display math:

$$
\\int_0^1 x^2\\,dx = \\frac{1}{3}, \\qquad \\sum_{k=1}^{n} k = \\frac{n(n+1)}{2}
$$

- [x] Task lists
- [ ] Tables, code, quotes, footnotes[^1]

| Format | Best for | Pen notes |
|---|---|---|
| PDF | Fixed layout with a note area | ✓ |
| EPUB | Reflowable text, adjustable size | ✓ |

\`\`\`python
def hello(name):
    return f"Hello, {name}"
\`\`\`

> Tip: every PDF page keeps a note area for the pen. Set its side (or a Cornell layout), size and background under "Note area".

[^1]: Footnotes go at the end.
`,
  };

  // ---------------------------------------------------------------- 启动
  async function boot() {
    const msg = $("boot-msg");
    try {
      await RMD.loadScriptAsset("markdown-it");
      await RMD.loadScriptAsset("markdown-it-footnote");
      await RMD.loadScriptAsset("markdown-it-task-lists");
      await RMD.initMath();
    } catch (e) {
      msg.textContent = "加载失败 / failed to load: " + (e.message || e) +
        (typeof DecompressionStream === "undefined" ? " — 浏览器太旧，请更新 / please update your browser" : "");
      console.error(e);
      return;
    }
    // 预览用的正文样式
    const st = document.createElement("style");
    st.textContent = RMD.scopeCss(RMD.BASE_CSS, "#preview");
    document.head.append(st);

    // 事件
    $("editor").addEventListener("input", () => {
      S.text = $("editor").value;
      scheduleRender();
      updateHeader();
      clearTimeout(S.draftTimer);
      S.draftTimer = setTimeout(storeDraft, 800);
    });
    $("editor").addEventListener("keydown", e => {
      if (e.key === "Tab" && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        document.execCommand("insertText", false, "    ");
      }
    });
    document.addEventListener("keydown", e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "s") { e.preventDefault(); save(e.shiftKey); }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "o") { e.preventDefault(); $("pick-file").click(); }
    });
    $("about-btn").onclick = () => {
      $("about-body").innerHTML = I18N[lang].aboutBody.map(x => `<p>${RMD.esc(x)}</p>`).join("");
      $("about-notice").textContent = JSON.parse($("notice").textContent);
      $("about").showModal();
    };
    $("about-close").onclick = () => $("about").close();
    $("lang").onclick = () => { lang = lang === "zh" ? "en" : "zh"; localStorage.setItem("rmd.lang", lang); applyLang(); };
    $("new").onclick = newDoc;
    $("open").onclick = () => $("pick-file").click();
    $("folder").onclick = openFolder;
    $("pick-file").onchange = e => { openFiles([...e.target.files]); e.target.value = ""; };
    $("pick-dir").onchange = e => {
      if (!e.target.files.length) return;
      S.folder = RMD.folderFromList(e.target.files);
      S.cwd = "";
      e.target.value = "";
      renderTree();
    };
    $("save").onclick = () => save(false);
    $("saveas").onclick = () => save(true);
    for (const b of $("tabs").children) b.onclick = () => setTab(b.dataset.v);
    for (const b of $("fmt").children) b.onclick = () => {
      const f = b.dataset.v, cur = S.opts.fmt;
      if (cur.includes(f)) { if (cur.length === 1) { toast(t("needFmt")); return; } S.opts.fmt = cur.filter(x => x !== f); }
      else S.opts.fmt = [...cur, f];
      optChanged();
    };
    for (const b of $("side").children) b.onclick = () => { S.opts.notes.side = b.dataset.v; optChanged(); };
    for (const b of $("pattern").children) b.onclick = () => { S.opts.notes.pattern = b.dataset.v; optChanged(); };
    $("nsize").oninput = () => { S.opts.notes.size = +$("nsize").value; optChanged(); };
    $("fs").oninput = () => { S.opts.fontSize = +$("fs").value; optChanged(); };
    $("dl").onclick = doDownload;
    $("beside").onclick = doBeside;
    $("push").onclick = doPush;
    $("device").onclick = pollDevice;
    window.addEventListener("beforeunload", e => { if (dirty()) { storeDraft(); e.preventDefault(); e.returnValue = ""; } });

    // 拖放打开
    let dragDepth = 0;
    window.addEventListener("dragenter", e => { if (e.dataTransfer.types.includes("Files")) { dragDepth++; document.body.classList.add("dragging"); e.preventDefault(); } });
    window.addEventListener("dragleave", () => { if (--dragDepth <= 0) { dragDepth = 0; document.body.classList.remove("dragging"); } });
    window.addEventListener("dragover", e => e.preventDefault());
    window.addEventListener("drop", e => {
      e.preventDefault();
      dragDepth = 0;
      document.body.classList.remove("dragging");
      openFiles([...e.dataTransfer.files]);
    });

    renderOpts();
    applyLang();

    // 恢复草稿，或显示示例
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem("rmd.draft") || "null"); } catch { /* 无 */ }
    if (draft && draft.file && (draft.text || draft.saved !== null)) {
      S.file = draft.file.origin === "folder" ? { ...draft.file, origin: "import" } : draft.file;
      S.text = draft.text;
      S.saved = draft.saved === null ? draft.text : draft.saved;
      $("editor").value = S.text;
      render();
      updateHeader();
      if (dirty()) toast(t("restored"));
    } else {
      loadText(SAMPLE[lang], { name: t("sampleName"), kind: "md", origin: "new" });
      S.saved = S.text;
      updateHeader();
    }
    restoreFolder();
    $("boot").remove();
    layoutSheet();
    new ResizeObserver(() => layoutSheet()).observe($("view-text"));
    pollDevice();
    setInterval(pollDevice, 15000);
  }
  boot();
})();
