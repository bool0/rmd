/* rmd · 正文样式与本地文件夹访问 */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
(function () {
  const RMD = window.RMD;

  // 预览与 EPUB 共用的正文样式；{fs} 为字号
  RMD.BASE_CSS = `
body { font-size: 11pt; line-height: 1.55; color: #000; }
p { margin: 0 0 0.6em 0; text-align: justify; }
h1 { font-size: 1.75em; margin: 0.2em 0 0.5em 0; border-bottom: 1.5px solid #000; padding-bottom: 0.15em; }
h2 { font-size: 1.4em; margin: 1.0em 0 0.4em 0; border-bottom: 0.6px solid #555; }
h3 { font-size: 1.2em; margin: 0.9em 0 0.35em 0; }
h4, h5, h6 { font-size: 1.05em; margin: 0.8em 0 0.3em 0; }
h1, h2, h3, h4, h5, h6 { font-weight: bold; line-height: 1.25; }
a { color: #000; text-decoration: underline; }
code { font-size: 0.9em; background-color: #e8e8e8; font-family: monospace; }
pre { font-size: 0.82em; line-height: 1.35; background-color: #eeeeee; padding: 6px; margin: 0.3em 0 0.8em 0; white-space: pre-wrap; border-left: 2px solid #444; }
pre code { background-color: transparent; font-size: 1em; }
blockquote { margin: 0.4em 0 0.8em 0; padding-left: 10px; border-left: 3px solid #666; color: #333; }
ul, ol { margin: 0.2em 0 0.7em 0; padding-left: 1.4em; }
li { margin: 0.1em 0; }
li.task-list-item { list-style: none; }
dt { font-weight: bold; }
dd { margin: 0 0 0.4em 1.2em; }
table { border-collapse: collapse; margin: 0.4em 0 0.9em 0; font-size: 0.92em; }
th, td { border: 0.6px solid #444; padding: 3px 5px; }
th { background-color: #dddddd; font-weight: bold; }
hr { border: none; border-top: 0.8px solid #555; margin: 1em 0; }
img { max-width: 100%; }
.math-display { text-align: center; margin: 0.5em 0 0.8em 0; overflow-x: auto; }
.caption { display: block; text-align: center; font-size: 0.9em; margin: 0.3em 0 0.8em 0; }
.figure, .center { text-align: center; margin: 0.5em 0; }
.abstract { margin: 0.5em 1.5em 1em 1.5em; font-size: 0.95em; }
.abstract h4 { text-align: center; }
.theorem, .proof { margin: 0.5em 0 0.8em 0; }
.qed { text-align: right; }
.author, .date { text-align: center; margin: 0 0 0.4em 0; }
h1.title { text-align: center; border-bottom: none; }
.cite, .ref { color: #333; }
.footnotes { font-size: 0.88em; }
.missing-img { color: #a4532b; }
`;
  /** 给每条规则的选择器加前缀，用于页面内预览 */
  RMD.scopeCss = (css, scope) => css.replace(/(^|\})\s*([^{}@]+)\{/g, (_, b, sel) =>
    `${b}\n${sel.split(",").map(s => s.trim() === "body" ? scope : `${scope} ${s.trim()}`).join(", ")} {`);

  const TEXT_RE = /\.(md|markdown|mdown|mkd|tex|latex|ltx|txt)$/i;
  const SEND_RE = /\.(pdf|epub)$/i;
  RMD.fileKind = name => /\.(tex|latex|ltx)$/i.test(name) ? "tex" : TEXT_RE.test(name) ? "md" : SEND_RE.test(name) ? name.split(".").pop().toLowerCase() : null;

  const join = (...parts) => {
    const out = [];
    for (const p of parts.join("/").split("/")) {
      if (!p || p === ".") continue;
      if (p === "..") out.pop(); else out.push(p);
    }
    return out.join("/");
  };
  RMD.joinPath = join;
  RMD.dirOf = p => p.split("/").slice(0, -1).join("/");

  // ---------------- File System Access API（Chrome / Edge）：可读写
  class HandleFolder {
    constructor(handle) { this.root = handle; this.name = handle.name; this.writable = true; }
    async dirHandle(path, create = false) {
      let h = this.root;
      for (const part of path.split("/").filter(Boolean)) h = await h.getDirectoryHandle(part, { create });
      return h;
    }
    async list(path) {
      const h = await this.dirHandle(path);
      const out = [];
      for await (const [name, e] of h.entries()) {
        if (name.startsWith(".")) continue;
        if (e.kind === "directory") out.push({ name, type: "dir", path: join(path, name) });
        else {
          const kind = RMD.fileKind(name);
          if (kind) out.push({ name, type: kind, path: join(path, name), size: (await e.getFile()).size });
        }
      }
      return out.sort((a, b) => (a.type === "dir") === (b.type === "dir") ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1);
    }
    async read(path) {
      const dir = await this.dirHandle(RMD.dirOf(path));
      return (await dir.getFileHandle(path.split("/").pop())).getFile();
    }
    async write(path, blob) {
      const dir = await this.dirHandle(RMD.dirOf(path), true);
      const fh = await dir.getFileHandle(path.split("/").pop(), { create: true });
      const w = await fh.createWritable();
      await w.write(blob);
      await w.close();
    }
    async exists(path) { try { await this.read(path); return true; } catch { return false; } }
  }

  // ---------------- <input webkitdirectory>（Safari / Firefox）：只读
  class ListFolder {
    constructor(fileList) {
      this.files = new Map();
      this.dirs = new Set([""]);
      this.writable = false;
      let rootName = "";
      for (const f of fileList) {
        const parts = f.webkitRelativePath.split("/");
        rootName = parts[0];
        const rel = parts.slice(1).join("/");
        if (parts.some(p => p.startsWith("."))) continue;
        this.files.set(rel, f);
        // 只把含有可用文件的目录列出来
        if (RMD.fileKind(f.name) || /\.(png|jpe?g|gif|svg|webp)$/i.test(f.name)) {
          const segs = rel.split("/");
          for (let i = 1; i < segs.length; i++) if (RMD.fileKind(f.name)) this.dirs.add(segs.slice(0, i).join("/"));
        }
      }
      this.name = rootName;
    }
    async list(path) {
      const out = [], seenDirs = new Set();
      const prefix = path ? path + "/" : "";
      for (const d of this.dirs) {
        if (!d || !d.startsWith(prefix)) continue;
        const rest = d.slice(prefix.length);
        if (rest && !rest.includes("/") && !seenDirs.has(rest)) { seenDirs.add(rest); out.push({ name: rest, type: "dir", path: d }); }
      }
      for (const [p, f] of this.files) {
        if (!p.startsWith(prefix) || p.slice(prefix.length).includes("/")) continue;
        const kind = RMD.fileKind(f.name);
        if (kind) out.push({ name: f.name, type: kind, path: p, size: f.size });
      }
      return out.sort((a, b) => (a.type === "dir") === (b.type === "dir") ? a.name.localeCompare(b.name) : a.type === "dir" ? -1 : 1);
    }
    async read(path) {
      const f = this.files.get(path);
      if (!f) throw new Error("not found: " + path);
      return f;
    }
  }

  RMD.canWriteFolders = typeof window.showDirectoryPicker === "function";
  RMD.openFolderPicker = async () => new HandleFolder(await window.showDirectoryPicker({ mode: "readwrite", id: "rmd" }));
  RMD.folderFromList = list => new ListFolder(list);
  RMD.folderFromHandle = h => new HandleFolder(h);

  // ---------------- 记住上次的文件夹（仅 Chrome / Edge）
  const idb = () => new Promise((ok, bad) => {
    const r = indexedDB.open("rmd", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("kv");
    r.onsuccess = () => ok(r.result);
    r.onerror = () => bad(r.error);
  });
  RMD.idbSet = async (k, v) => { const db = await idb(); await new Promise((ok, bad) => { const t = db.transaction("kv", "readwrite"); t.objectStore("kv").put(v, k); t.oncomplete = ok; t.onerror = () => bad(t.error); }); };
  RMD.idbGet = async k => { const db = await idb(); return new Promise((ok, bad) => { const r = db.transaction("kv").objectStore("kv").get(k); r.onsuccess = () => ok(r.result); r.onerror = () => bad(r.error); }); };
})();
