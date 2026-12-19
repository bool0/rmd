# vendor/ — 第三方文件来源 / Third-party sources

这些文件原样（未修改）取自下列官方发布渠道，`build_html.py` 把它们嵌入 `rmd.html`；字体在构建时会被裁剪成子集。
These files are unmodified copies from the official releases below. `build_html.py` embeds them in `rmd.html`; fonts are subset at build time.

| File | Version | Source | License | SHA-256 |
|---|---|---|---|---|
| js/markdown-it.min.js | 14.1.0 | https://cdn.jsdelivr.net/npm/markdown-it@14.1.0/dist/markdown-it.min.js | MIT | `38c70a1e7ca91ab4…` |
| js/markdown-it-footnote.min.js | 3.0.3 | https://cdn.jsdelivr.net/npm/markdown-it-footnote@3.0.3/dist/markdown-it-footnote.min.js | MIT | `e80946f20fd80645…` |
| js/markdown-it-task-lists.min.js | 2.1.1 | https://cdn.jsdelivr.net/npm/markdown-it-task-lists@2.1.1/dist/markdown-it-task-lists.min.js | ISC | `4f3b23f41bb37879…` |
| js/tex-svg-full.js | MathJax 3.2.2 | https://cdn.jsdelivr.net/npm/mathjax@3.2.2/es5/tex-svg-full.js | Apache-2.0 | `a4354ff94fd868ae…` |
| js/pdfmake.min.js | 0.2.20 | https://cdn.jsdelivr.net/npm/pdfmake@0.2.20/build/pdfmake.min.js | MIT | `c2fd3a5e24db096c…` |
| fonts/NotoSansSC-Regular.otf | 2.004 | https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Regular.otf | OFL-1.1 | `faa6c9df652116dd…` |
| fonts/NotoSansSC-Bold.otf | 2.004 | https://github.com/notofonts/noto-cjk/raw/main/Sans/SubsetOTF/SC/NotoSansSC-Bold.otf | OFL-1.1 | `c6cb5a93abaa9edc…` |
| fonts/DejaVuSans*.ttf, DejaVuSansMono*.ttf | 2.35 | DejaVu fonts (https://dejavu-fonts.github.io), copies distributed with matplotlib | Bitstream Vera + public domain | see `shasum -a 256 vendor/fonts/*` |

## 许可证 / Licenses — `licenses/`

| File | Covers |
|---|---|
| LICENSE-markdown-it, LICENSE-markdown-it-footnote, LICENSE-markdown-it-task-lists | markdown-it and plugins |
| LICENSE-mathjax | MathJax (Apache-2.0) |
| THIRD-PARTY-mathjax-bundle.txt | code bundled inside MathJax: mhchemParser, mj-context-menu, speech-rule-engine, wicked-good-xpath |
| LICENSE-pdfmake | pdfmake |
| THIRD-PARTY-pdfmake-bundle.txt | about 70 npm packages bundled inside the pdfmake build (pdfkit and fontkit forks, linebreak, iconv-lite, xmldoc, sax, core-js, buffer, pako and others), plus svg-to-pdfkit |
| LICENSE-noto-cjk | Noto Sans SC (SIL OFL 1.1) |
| LICENSE-dejavu | DejaVu fonts |

所有许可证全文也嵌在 `rmd.html` 末尾的注释里，「关于」对话框列出了摘要。
All license texts are also embedded in a comment at the end of `rmd.html`; the About dialog shows a summary.
