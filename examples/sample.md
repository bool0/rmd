# 示例笔记 · Sample Notes

这是 rmd 的示例文档，演示常见的 Markdown 写法。导出成 PDF 时，每页都会留出批注区：可以放在上、下、左、右，或者用 **康奈尔笔记** 版式（左侧线索栏 + 底部总结栏）。

This sample shows the Markdown features rmd supports. *Mixed Chinese and English*, `inline code`, ~~strikethrough~~ and [links](https://commonmark.org) all work.

## 1. 学习循环 The study loop

![学习循环 / study loop](images/cycle.svg)

1. **阅读**：先通读一遍，不急着记。
2. **批注**：在批注区写问题、关键词和自己的例子。
3. **复习**：隔天只看批注区，试着复述正文。

- [x] 读完第一章
- [ ] 整理批注
- [ ] 写一段总结

## 2. 公式 Math

行内公式 $a^2 + b^2 = c^2$，以及欧拉公式 $e^{i\pi} + 1 = 0$。

$$
\bar{x} = \frac{1}{n}\sum_{i=1}^{n} x_i, \qquad
s^2 = \frac{1}{n-1}\sum_{i=1}^{n} (x_i - \bar{x})^2
$$

$$
\int_{-\infty}^{\infty} e^{-x^2}\,dx = \sqrt{\pi}
$$

## 3. 表格 Table

| 方法 Method | 适合 Best for | 用时 Time |
|---|---|:---:|
| 通读 Skim | 了解结构 | 10 min |
| 精读 Close reading | 理解论证 | 40 min |
| 复述 Recall | 检验记忆 | 5 min |

## 4. 代码 Code

```python
def mean(xs):
    """算术平均 / arithmetic mean"""
    return sum(xs) / len(xs)

print(mean([3, 5, 7]))  # 5.0
```

## 5. 引用与脚注 Quotes and footnotes

> 不动笔墨不读书。
> — 徐特立

间隔复习能明显改善长期记忆[^1]。

[^1]: 这里只是示例文字，用来演示脚注的排版。
