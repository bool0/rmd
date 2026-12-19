# rmd — 在 reMarkable 上阅读并批注 Markdown / LaTeX

[中文](#中文) · [English](#english)

> 非官方项目，与 reMarkable AS 无关。Unofficial; not affiliated with reMarkable AS. 见 / see [DISCLAIMER.md](DISCLAIMER.md)。

## 中文

reMarkable 只能打开 PDF 和 EPUB。rmd 是**一个离线 HTML 文件**：把 `.md` / `.tex` 转成适合 reMarkable 的 PDF / EPUB，并通过 USB 直接发送到设备，然后用笔批注。

### 使用

1. 下载 [`rmd.html`](rmd.html)，存在任意位置，双击打开。不需要安装、联网或运行服务。
2. 新建、打开文件或文件夹，或把 `.md` / `.tex` 拖进窗口。中间编辑，右侧实时预览；「版式（PDF）」页签显示实际页面。
3. 左下角选择导出格式（PDF、EPUB 可多选）和 PDF 的**批注区**：
   - 位置：无 / 左 / 右 / 上 / 下 / **康奈尔**（左侧线索栏 + 底部总结栏）
   - 大小：占页宽或页高的 10%–45%
   - 底纹：空白 / 横线 / 方格 / 点阵
4. 「下载」，或「发送到 reMarkable」：用 USB 连上设备，并在设备上开启 设置 → 存储 → **USB 网页界面**。

在 Chrome / Edge 中可直接保存回原文件夹；Safari / Firefox 中文件夹只读，保存和导出会进入「下载」文件夹。未保存的内容会自动存成草稿。

### 支持的内容

- Markdown：标题、列表、任务列表、表格、代码块、引用、脚注、图片、中英文混排；Marp 幻灯片（front matter 写 `marp: true`）
- 公式：`$…$`、`$$…$$`、`\(…\)`、`\[…\]`，PDF 中为矢量图形
- LaTeX 常见子集：标题页、摘要、章节编号、列表、tabular、figure/caption、equation/align、定理/证明、脚注、引用、参考文献
- PDF：按 reMarkable 3:4 屏幕排版，带目录书签和页码；EPUB：文字可重排，适合调字号

示例见 [`examples/`](examples)。

### 从源码构建

```bash
pip install fonttools
python3 build_html.py        # 生成 rmd.html
```

源码在 `standalone/`（`app.html` 与 `js/`），第三方库和字体在 `vendor/`。字体会被裁剪：常规体保留 GBK 字符，粗体保留 GB2312 常用字。

### 限制

- 同名文件重复发送会在设备上多出一份；USB 网页界面不能删除设备上的文档，旧文档上的批注不会迁移。
- 浏览器无法读取设备的回应，发送后请在设备上确认。
- LaTeX 只支持常见子集，复杂宏包和自定义命令可能无法转换。

## English

The reMarkable only opens PDF and EPUB. rmd is **a single offline HTML file** that turns `.md` / `.tex` into reMarkable-friendly PDF / EPUB and sends it to the tablet over USB, ready for pen annotation.

### Usage

1. Download [`rmd.html`](rmd.html), save it anywhere and double-click it. No install, network or server needed.
2. Create, open a file or folder, or drop `.md` / `.tex` files onto the window. Edit in the middle, preview live on the right; the "Pages (PDF)" tab shows the real pages.
3. Bottom left: pick the export formats (PDF and/or EPUB) and the PDF **note area**:
   - Side: none / left / right / top / bottom / **Cornell** (cue column on the left plus a summary strip at the bottom)
   - Size: 10–45% of the page width or height
   - Background: blank / lines / grid / dots
4. Download, or "Send to reMarkable": connect the tablet by USB and enable Settings → Storage → **USB web interface** on it.

Chrome / Edge can save straight back to the opened folder; in Safari / Firefox folders are read-only and saves go to Downloads. Unsaved work is kept as a draft.

### Supported content

- Markdown: headings, lists, task lists, tables, code, quotes, footnotes, images, CJK text; Marp slides (`marp: true` in front matter)
- Math: `$…$`, `$$…$$`, `\(…\)`, `\[…\]`, rendered as vector graphics in the PDF
- A common LaTeX subset: title page, abstract, numbered sections, lists, tabular, figure/caption, equation/align, theorems/proofs, footnotes, citations, bibliography
- PDF laid out for the 3:4 reMarkable screen with bookmarks and page numbers; EPUB reflows and suits font-size changes

See [`examples/`](examples).

### Build from source

```bash
pip install fonttools
python3 build_html.py        # writes rmd.html
```

Sources are in `standalone/` (`app.html` and `js/`); third-party libraries and fonts are in `vendor/`. Fonts are subset: the regular weight keeps the GBK character set, bold keeps GB2312.

### Limitations

- Sending a file with the same name again creates another copy on the tablet; the USB web interface cannot delete documents, and annotations do not move to the new copy.
- The browser cannot read the tablet's reply, so check the device after sending.
- Only a common LaTeX subset is supported; complex packages and custom macros may not convert.

## License

[Apache License 2.0](LICENSE). Third-party components keep their own licenses: see [NOTICE](NOTICE) and `vendor/licenses/`. Not affiliated with reMarkable AS; provided without warranty — see [DISCLAIMER.md](DISCLAIMER.md).
