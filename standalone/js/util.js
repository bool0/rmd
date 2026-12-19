/* rmd · 通用工具：资源解包、ZIP 写入、下载、设备通信 */
// Copyright 2026 The rmd Authors · SPDX-License-Identifier: Apache-2.0
"use strict";
const RMD = window.RMD = window.RMD || {};

// ---------------------------------------------------------------- 内嵌资源
// 构建脚本把依赖嵌在 <script type="application/x-rmd" id="a-名称" data-enc="gzip|raw"> 里（base64）。
RMD.assetB64 = name => {
  const el = document.getElementById("a-" + name);
  if (!el) throw new Error("missing asset " + name);
  return el.textContent.trim();
};
RMD.assetBytes = async name => {
  const el = document.getElementById("a-" + name);
  const b64 = RMD.assetB64(name);
  const buf = await (await fetch("data:application/octet-stream;base64," + b64)).arrayBuffer();
  if (el.dataset.enc !== "gzip") return new Uint8Array(buf);
  const ds = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(ds).arrayBuffer());
};
RMD.loadScriptAsset = async name => {
  const code = new TextDecoder().decode(await RMD.assetBytes(name));
  const s = document.createElement("script");
  s.textContent = code;
  document.head.append(s);
};

// ---------------------------------------------------------------- 文本工具
RMD.esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
RMD.detectLang = text => {
  const cjk = (text.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk > 20 || cjk > text.length * 0.05 ? "zh" : "en";
};
RMD.stem = name => (name || "document").replace(/\.[^./]+$/, "") || "document";
RMD.safeName = name => (name || "document").replace(/[\\/:*?"<>|\u0000-\u001f]/g, "_").trim() || "document";
RMD.kindOf = name => /\.(tex|latex|ltx)$/i.test(name || "") ? "tex" : "md";

RMD.download = (blob, filename) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};

// ---------------------------------------------------------------- ZIP（EPUB 用）
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(bytes) {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
async function deflateRaw(bytes) {
  if (typeof CompressionStream === "undefined") return null;
  try {
    const cs = new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(cs).arrayBuffer());
  } catch { return null; }
}
/** entries: [{name, data: Uint8Array|string, store?: bool}] → Blob */
RMD.zip = async (entries, mime = "application/zip") => {
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  const now = new Date();
  const dosTime = (now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1);
  const dosDate = ((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate();
  for (const e of entries) {
    const data = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    const nameBytes = enc.encode(e.name);
    let method = 0, body = data;
    if (!e.store) {
      const d = await deflateRaw(data);
      if (d && d.length < data.length) { method = 8; body = d; }
    }
    const crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30));
    h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true);
    h.setUint16(8, method, true); h.setUint16(10, dosTime, true); h.setUint16(12, dosDate, true);
    h.setUint32(14, crc, true); h.setUint32(18, body.length, true); h.setUint32(22, data.length, true);
    h.setUint16(26, nameBytes.length, true); h.setUint16(28, 0, true);
    parts.push(new Uint8Array(h.buffer), nameBytes, body);
    const c = new DataView(new ArrayBuffer(46));
    c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true);
    c.setUint16(10, method, true); c.setUint16(12, dosTime, true); c.setUint16(14, dosDate, true);
    c.setUint32(16, crc, true); c.setUint32(20, body.length, true); c.setUint32(24, data.length, true);
    c.setUint16(28, nameBytes.length, true); c.setUint32(42, offset, true);
    central.push(new Uint8Array(c.buffer), nameBytes);
    offset += 30 + nameBytes.length + body.length;
  }
  const cdSize = central.reduce((n, p) => n + p.length, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true);
  end.setUint16(8, entries.length, true); end.setUint16(10, entries.length, true);
  end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
  return new Blob([...parts, ...central, new Uint8Array(end.buffer)], { type: mime });
};

// ---------------------------------------------------------------- reMarkable USB 网页接口
// 设备不返回 CORS 头：用 no-cors 请求，能发出去但读不到回应内容。
RMD.DEVICE = "http://10.11.99.1";
RMD.deviceReachable = async (timeout = 2500) => {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout);
  try {
    await fetch(RMD.DEVICE + "/documents/", { mode: "no-cors", cache: "no-store", signal: ctl.signal });
    return true;
  } catch { return false; }
  finally { clearTimeout(timer); }
};
RMD.uploadToDevice = async (blob, filename) => {
  // 上传落在网页界面的“当前文件夹”；先请求根目录把它切回根目录
  await fetch(RMD.DEVICE + "/documents/", { mode: "no-cors", cache: "no-store" }).catch(() => {});
  const type = /\.epub$/i.test(filename) ? "application/epub+zip" : "application/pdf";
  const file = new File([blob], filename, { type });
  const fd = new FormData();
  fd.append("file", file);
  try {
    await fetch(RMD.DEVICE + "/upload", { method: "POST", body: fd, mode: "no-cors" });
  } catch (e) {
    // 有的浏览器拦下脚本请求：改用普通表单提交到隐藏 iframe
    await new Promise((resolve, reject) => {
      const name = "rmd-up-" + Date.now();
      const frame = Object.assign(document.createElement("iframe"), { name, hidden: true });
      const form = Object.assign(document.createElement("form"), {
        action: RMD.DEVICE + "/upload", method: "post", enctype: "multipart/form-data", target: name, hidden: true });
      const input = Object.assign(document.createElement("input"), { type: "file", name: "file" });
      const dt = new DataTransfer();
      dt.items.add(file);
      input.files = dt.files;
      form.append(input);
      document.body.append(frame, form);
      const done = () => { setTimeout(() => { frame.remove(); form.remove(); }, 1000); resolve(); };
      frame.onload = done;
      setTimeout(() => { frame.remove(); form.remove(); reject(e); }, 60000);
      form.submit();
    });
  }
};
