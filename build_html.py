#!/usr/bin/env python3
# Copyright 2026 The rmd Authors
# SPDX-License-Identifier: Apache-2.0
"""把 standalone/ 打包成一个离线可用的 rmd.html。 Build the single-file rmd.html.

用法 / usage:  python3 build_html.py [-o rmd.html]      （需要 / requires: pip install fonttools）

依赖在 vendor/：markdown-it、MathJax 3 tex-svg-full、pdfmake、Noto Sans SC、DejaVu Sans。
字体会被裁剪：常规体保留 GBK 字符（约 2.1 万汉字），粗体保留 GB2312（6763 个常用字，缺的字用常规体代替），
DejaVu 补斜体、等宽与数学符号。裁剪结果缓存在 standalone/.fonts/。
"""
import argparse
import base64
import gzip
import json
import re
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
SRC = ROOT / "standalone"
VENDOR = ROOT / "vendor"
FONTS = VENDOR / "fonts"
CACHE = SRC / ".fonts"

SCRIPTS = ["util.js", "files.js", "markdown.js", "texconv.js", "math.js", "pdf.js", "epub.js", "ui.js"]
LIBS = {
    "markdown-it": "markdown-it.min.js",
    "markdown-it-footnote": "markdown-it-footnote.min.js",
    "markdown-it-task-lists": "markdown-it-task-lists.min.js",
    "mathjax": "tex-svg-full.js",
    "pdfmake": "pdfmake.min.js",
}

BASE_RANGES = [
    (0x20, 0x7E), (0xA0, 0x24F), (0x2B0, 0x2FF), (0x370, 0x3FF), (0x400, 0x45F),
    (0x2000, 0x206F), (0x2070, 0x209F), (0x20A0, 0x20BF), (0x2100, 0x214F), (0x2150, 0x218F),
    (0x2190, 0x21FF), (0x2200, 0x22FF), (0x2300, 0x23FF), (0x2460, 0x24FF), (0x2500, 0x257F),
    (0x25A0, 0x25FF), (0x2600, 0x26FF), (0x2700, 0x27BF), (0x27C0, 0x27FF), (0x2980, 0x29FF),
    (0x2A00, 0x2AFF), (0x3000, 0x303F), (0x3040, 0x30FF), (0xFE30, 0xFE4F), (0xFF00, 0xFFEF),
]
SYMBOL_EXTRA = [(0x300, 0x36F), (0x20D0, 0x20FF), (0x1D400, 0x1D7FF), (0xFB00, 0xFB06)]


def charset(encoding):
    """某个中文编码能表示的全部字符。"""
    chars = set()
    for hi in range(0x81, 0xFF):
        for lo in range(0x40, 0xFF):
            try:
                chars.add(ord(bytes([hi, lo]).decode(encoding)))
            except UnicodeDecodeError:
                pass
    return chars


def expand(ranges):
    return {c for a, b in ranges for c in range(a, b + 1)}


def make_subset(src, dst, unicodes):
    if dst.exists() and dst.stat().st_mtime > src.stat().st_mtime:
        return
    dst.parent.mkdir(parents=True, exist_ok=True)
    opts = subset.Options()
    opts.layout_features = ["kern", "liga", "vert", "ccmp", "locl", "mark", "mkmk"]
    opts.name_IDs = ["*"]
    opts.notdef_outline = True
    opts.glyph_names = False
    opts.hinting = False
    opts.desubroutinize = False
    font = TTFont(src)
    s = subset.Subsetter(opts)
    s.populate(unicodes=sorted(unicodes))
    s.subset(font)
    font.save(dst)
    print(f"  {dst.name}: {dst.stat().st_size / 1e6:.2f} MB")


def ranges_of(path):
    cps = sorted(TTFont(path).getBestCmap())
    out = []
    for c in cps:
        if out and c == out[-1][1] + 1:
            out[-1][1] = c
        else:
            out.append([c, c])
    return out


def fonts():
    common = expand(BASE_RANGES)
    gbk, gb2312 = charset("gbk"), charset("gb2312")
    specs = {
        "NotoR": (FONTS / "NotoSansSC-Regular.otf", "NotoR.otf", common | gbk),
        "NotoB": (FONTS / "NotoSansSC-Bold.otf", "NotoB.otf", common | gb2312),
        "Sans": (FONTS / "DejaVuSans.ttf", "Sans.ttf", common | expand(SYMBOL_EXTRA)),
        "SansB": (FONTS / "DejaVuSans-Bold.ttf", "SansB.ttf", common | expand(SYMBOL_EXTRA)),
        "SansI": (FONTS / "DejaVuSans-Oblique.ttf", "SansI.ttf", common | expand(SYMBOL_EXTRA)),
        "SansBI": (FONTS / "DejaVuSans-BoldOblique.ttf", "SansBI.ttf", common | expand(SYMBOL_EXTRA)),
        "Mono": (FONTS / "DejaVuSansMono.ttf", "Mono.ttf", common),
        "MonoB": (FONTS / "DejaVuSansMono-Bold.ttf", "MonoB.ttf", common),
    }
    out, coverage = {}, {}
    for key, (src, name, uni) in specs.items():
        dst = CACHE / name
        make_subset(src, dst, uni)
        out[key] = dst.read_bytes()
        if key in ("NotoR", "NotoB", "Sans", "SansI", "Mono"):
            coverage[key] = ranges_of(dst)
    return out, coverage


def asset(name, data, enc):
    payload = gzip.compress(data, 9) if enc == "gzip" else data
    b64 = base64.b64encode(payload).decode("ascii")
    lines = "\n".join(b64[i:i + 4096] for i in range(0, len(b64), 4096))
    return f'<script type="application/x-rmd" id="a-{name}" data-enc="{enc}">\n{lines}\n</script>'


def inline_js(code):
    return code.replace("</script", "<\\/script")


def build(out):
    print("字体 / fonts")
    font_data, coverage = fonts()
    parts = []
    for key, data in LIBS.items():
        parts.append(asset(key, (VENDOR / "js" / data).read_bytes(), "gzip"))
    for key, data in font_data.items():
        parts.append(asset("font-" + key, data, "raw"))
    parts.append(f'<script type="application/json" id="font-coverage">{json.dumps(coverage, separators=(",", ":"))}</script>')

    # 单独分发 rmd.html 时也要带上许可证与声明
    notices = [("LICENSE (rmd, Apache-2.0)", ROOT / "LICENSE"), ("NOTICE", ROOT / "NOTICE"), ("DISCLAIMER", ROOT / "DISCLAIMER.md")]
    notices += [(p.name, p) for p in sorted((VENDOR / "licenses").iterdir()) if p.is_file()]
    text = "\n".join(f"===== {title} =====\n{p.read_text(encoding='utf-8')}" for title, p in notices)
    while "--" in text:          # HTML 注释里不能出现 "--"
        text = text.replace("--", "- -")
    parts.append("<!--\n" + text + "\n-->")
    notice = json.dumps((ROOT / "NOTICE").read_text(encoding="utf-8")).replace("</", "<\\/")
    parts.append(f'<script type="application/json" id="notice">{notice}</script>')

    scripts = "\n".join(
        f"<script>\n/* {name} */\n{inline_js((SRC / 'js' / name).read_text(encoding='utf-8'))}\n</script>"
        for name in SCRIPTS)
    html = (SRC / "app.html").read_text(encoding="utf-8")
    html = html.replace("<!--__ASSETS__-->", "\n".join(parts)).replace("<!--__SCRIPTS__-->", scripts)
    html = html.replace("/*__DOC_CSS__*/", "")
    out.write_text(html, encoding="utf-8")
    print(f"→ {out}  {out.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("-o", "--output", default=str(ROOT / "rmd.html"))
    build(Path(ap.parse_args().output))
