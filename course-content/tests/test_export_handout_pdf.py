from __future__ import annotations

import importlib.util
from pathlib import Path
import re
from types import SimpleNamespace
import os


def load_module():
    module_path = Path(__file__).resolve().parents[2] / '.agents' / 'skills' / 'lesson' / 'scripts' / 'export_handout_pdf.py'
    spec = importlib.util.spec_from_file_location('export_handout_pdf', module_path)
    if spec is None or spec.loader is None:
        raise RuntimeError(f'Unable to load module from {module_path}')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


exporter = load_module()


def test_preprocess_markdown_applies_full_width_defaults_and_drops_duplicate_figure_titles():
    markdown = """![封面漫画：从真实对象到统一分析对象](../media/processed/2-1-cover-comic.png){fig-pos="H"}

图1. 单元 2-1 封面漫画：从真实对象到统一分析对象。

![串联连接的方框图与等效化简结果](../media/processed/2-1-md-02-series-equivalent.png){width=40%}

图2. 串联连接的方框图与等效化简结果。

![本讲信息图总结](../media/processed/2-1-info.png)

图9. 单元 2-1 信息图总结。
"""

    normalized = exporter.preprocess_markdown_for_pdf(markdown)

    assert '图1.' not in normalized
    assert '图2.' not in normalized
    assert '图9.' not in normalized
    assert '2-1-cover-comic.png){fig-pos="H" width=100%}' in normalized
    assert '2-1-md-02-series-equivalent.png){width=40%}' in normalized
    assert '2-1-info.png){width=100%}' in normalized


def test_preprocess_markdown_drops_duplicate_figure_titles_with_space_after_tu():
    markdown = """![方波谐波分解与系统滤波后重构效果示意图](../media/processed/2-3-fr-02-square-wave-harmonics.svg){width=100%}

图 3. 方波谐波分解与系统滤波后重构效果示意
"""

    normalized = exporter.preprocess_markdown_for_pdf(markdown)

    assert '图 3.' not in normalized
    assert '2-3-fr-02-square-wave-harmonics.svg){width=100%}' in normalized


def test_preprocess_markdown_converts_paired_ascii_quotes_to_cn_quotes_but_skips_protected_segments():
    markdown = """普通正文里的"对象构建课"应转成中文双引号。

行内代码 `print("hello")` 不应被改写。

行内公式 $H(s) = "quoted"$ 不应被改写。

```python
print("hello")
```

![封面漫画：从真实对象到统一分析对象](../media/processed/2-1-cover-comic.png){fig-pos="H"}
"""

    normalized = exporter.preprocess_markdown_for_pdf(markdown)

    assert '普通正文里的“对象构建课”应转成中文双引号。' in normalized
    assert '`print("hello")`' in normalized
    assert '$H(s) = "quoted"$' in normalized
    assert 'print("hello")' in normalized
    assert 'fig-pos="H" width=100%' in normalized


def test_preprocess_markdown_converts_inline_tex_code_spans_to_math():
    markdown = """若要求 `\\(M_p \\le 20\\%\\)`，则希望 `\\(t_s \\approx 40\\,\\text{s}\\)`。

表中读数包括 `1.96\\times10^{-4}`、`0.18\\ \\text{rad/s}` 和 `49^\\circ`。

普通代码 `print("hello")` 不应被改写。
"""

    normalized = exporter.preprocess_markdown_for_pdf(markdown)

    assert '`\\(M_p \\le 20\\%\\)`' not in normalized
    assert '`\\(t_s \\approx 40\\,\\text{s}\\)`' not in normalized
    assert '$M_p \\le 20\\%$' in normalized
    assert '$t_s \\approx 40\\,\\text{s}$' in normalized
    assert '$1.96\\times10^{-4}$' in normalized
    assert '$0.18\\ \\text{rad/s}$' in normalized
    assert '$49^\\circ$' in normalized
    assert '`print("hello")`' in normalized


def test_preprocess_markdown_applies_hidden_pdf_table_cols_comment_to_next_manual_caption():
    markdown = """<!-- pdf-table-cols: 0.14, 0.38, 0.28, 0.20 -->
表 2. 复合结构的常见写法与适用情形

| 形式 | 一般表达式 | 更适合解决的问题 | 结构分工 |
| --- | --- | --- | --- |
| A | B | C | D |
"""

    normalized = exporter.preprocess_markdown_for_pdf(markdown)

    assert '<!-- pdf-table-cols:' not in normalized
    assert '表 2. 复合结构的常见写法与适用情形 {cols=0.14, 0.38, 0.28, 0.20}' in normalized


def test_normalize_ascii_quotes_for_markdown_prose_reports_unmatched_quotes():
    markdown = '这一句有"未闭合引号。\n下一句有"一对"引号。\n'

    normalized, odd_lines = exporter.normalize_ascii_quotes_for_markdown_prose(markdown)

    assert '这一句有"未闭合引号。' in normalized
    assert '下一句有“一对”引号。' in normalized
    assert odd_lines == [1]


def test_rewrite_includegraphics_options_keeps_requested_width_without_textheight_distortion():
    tex = r"""
\setkeys{Gin}{width=\maxwidth,height=\maxheight,keepaspectratio}
\begin{figure}
\centering
\includegraphics[width=1\textwidth,height=\textheight]{../media/processed/2-1-cover-comic.png}
\caption{封面漫画：从真实对象到统一分析对象}
\end{figure}
\begin{figure}
\centering
\includegraphics[width=0.4\textwidth,height=\textheight]{../media/processed/2-1-md-02-series-equivalent.png}
\caption{串联连接的方框图与等效化简结果}
\end{figure}
"""

    rewritten = exporter.rewrite_latex_for_pdf_layout(tex)

    assert r'\setkeys{Gin}{width=\maxwidth,height=\maxheight,keepaspectratio}' not in rewritten
    assert r'\includegraphics[width=\textwidth]{../media/processed/2-1-cover-comic.png}' in rewritten
    assert r'\includegraphics[width=0.4\textwidth]{../media/processed/2-1-md-02-series-equivalent.png}' in rewritten
    assert r'height=\textheight' not in rewritten


def test_handout_style_template_redefines_blockquote_as_tinted_callout():
    template_path = Path(__file__).resolve().parents[2] / '.agents' / 'skills' / 'lesson' / 'templates' / 'handout-pdf-style.tex.tpl'
    template = template_path.read_text(encoding='utf-8')

    assert '\\usepackage[most]{tcolorbox}' in template
    assert '\\renewenvironment{quote}' in template
    assert 'colback=TitleBlue!6!white' in template


def test_handout_style_template_uses_unit_prefixed_numbering_and_body_sized_code():
    template_path = Path(__file__).resolve().parents[2] / '.agents' / 'skills' / 'lesson' / 'templates' / 'handout-pdf-style.tex.tpl'
    template = template_path.read_text(encoding='utf-8')

    assert r'\renewcommand{\thefigure}{__LESSON_ID__-\arabic{figure}}' in template
    assert r'\renewcommand{\thetable}{__LESSON_ID__-\arabic{table}}' in template
    assert r'\renewcommand{\theequation}{__LESSON_ID__-\arabic{equation}}' in template
    assert r'fontsize=\normalsize' in template
    assert r'fontsize=\small' not in template
    assert r'\setlist[itemize]' in template
    assert 'leftmargin=2.4em' in template


def test_build_latex_disables_pandoc_smart_quotes(monkeypatch, tmp_path):
    markdown_path = tmp_path / 'sample.md'
    style_path = tmp_path / 'style.tex'
    output_tex = tmp_path / 'sample.tex'
    markdown_path.write_text('微分方程擅长描述"系统如何运动"。\n', encoding='utf-8')
    style_path.write_text('% style\n', encoding='utf-8')

    captured = {}

    def fake_run(cmd, cwd, check):
        captured['cmd'] = cmd
        captured['cwd'] = cwd
        captured['check'] = check
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr(exporter, 'require_binary', lambda name: f'/usr/bin/{name}')
    monkeypatch.setattr(exporter.subprocess, 'run', fake_run)

    exporter.build_latex(markdown_path, style_path, output_tex)

    from_index = captured['cmd'].index('--from') + 1
    assert captured['cmd'][from_index] == 'markdown-smart+raw_tex+tex_math_dollars+pipe_tables'


def test_normalize_ascii_quotes_for_latex_rewrites_prose_but_skips_verbatim():
    tex = r"""
正文里的"对象构建课"需要保留普通双引号。
\begin{Verbatim}
print("hello")
\end{Verbatim}
\caption{微分方程擅长描述"系统如何运动"}
"""

    normalized = exporter.normalize_ascii_quotes_for_latex(tex)

    assert '正文里的\\textquotedbl{}对象构建课\\textquotedbl{}需要保留普通双引号。' in normalized
    assert '\\caption{微分方程擅长描述\\textquotedbl{}系统如何运动\\textquotedbl{}}' in normalized
    assert 'print("hello")' in normalized


def test_rewrite_svg_includes_to_pdf_regenerates_stale_pdf(monkeypatch, tmp_path):
    tex_path = tmp_path / 'sample.tex'
    svg_path = tmp_path / 'figure.svg'
    pdf_path = tmp_path / 'figure.pdf'
    tex_path.write_text(r'\includesvg{figure.svg}', encoding='utf-8')
    svg_path.write_text('<svg xmlns="http://www.w3.org/2000/svg"></svg>', encoding='utf-8')
    pdf_path.write_text('stale', encoding='utf-8')

    stale_time = 1_700_000_000
    fresh_time = stale_time + 60
    os.utime(pdf_path, (stale_time, stale_time))
    os.utime(svg_path, (fresh_time, fresh_time))

    calls = []

    def fake_run(cmd, check, cwd):
        calls.append((cmd, cwd))
        pdf_path.write_text('fresh', encoding='utf-8')
        return SimpleNamespace(returncode=0)

    monkeypatch.setattr(exporter, 'require_binary', lambda name: f'/usr/bin/{name}')
    monkeypatch.setattr(exporter.subprocess, 'run', fake_run)

    exporter.rewrite_svg_includes_to_pdf(tex_path)

    assert len(calls) == 1
    assert calls[0][0][:4] == ['/usr/bin/rsvg-convert', '-f', 'pdf', '-o']
    assert pdf_path.read_text(encoding='utf-8') == 'fresh'
    assert tex_path.read_text(encoding='utf-8') == r'\includegraphics{figure.pdf}'


def test_collect_markdown_width_overrides_maps_percent_widths_to_textwidth():
    markdown = """![图A](../media/processed/fig-a.svg){width=100%}
![图B](../media/processed/fig-b.png){width=40%}
![图C](../media/processed/fig-c.pdf){width=1.5in}
"""

    overrides = exporter.collect_markdown_width_overrides(markdown)

    assert overrides['../media/processed/fig-a.svg'] == r'width=\textwidth'
    assert overrides['../media/processed/fig-b.png'] == r'width=0.4\textwidth'
    assert overrides['../media/processed/fig-c.pdf'] == 'width=1.5in'


def test_rewrite_latex_for_pdf_layout_applies_markdown_width_override_when_pandoc_drops_it():
    tex = r"""
\begin{figure}
\centering
\includegraphics{../media/processed/fig-a.pdf}
\caption{示意图}
\end{figure}
"""

    rewritten = exporter.rewrite_latex_for_pdf_layout(
        tex,
        width_overrides={'../media/processed/fig-a.pdf': r'width=\textwidth'},
    )

    assert r'\includegraphics[width=\textwidth]{../media/processed/fig-a.pdf}' in rewritten


def test_rewrite_latex_for_pdf_layout_forces_figures_to_use_H_placement():
    tex = r"""
\begin{figure}
\centering
\includegraphics{../media/processed/fig-a.pdf}
\caption{示意图A}
\end{figure}
\begin{figure}[htbp]
\centering
\includegraphics{../media/processed/fig-b.pdf}
\caption{示意图B}
\end{figure}
"""

    rewritten = exporter.rewrite_latex_for_pdf_layout(tex)

    assert r'\begin{figure}[H]' in rewritten
    assert r'\begin{figure}[htbp]' not in rewritten


def test_number_display_equations_converts_pandoc_display_math_but_skips_code():
    tex = r"""
\[
G(s)=\frac{1}{s+1}
\]
\begin{Verbatim}
\[
not math
\]
\end{Verbatim}
"""

    rewritten = exporter.number_display_equations(tex)

    assert r'\begin{equation}' in rewritten
    assert r'\end{equation}' in rewritten
    assert r'\begin{Verbatim}' in rewritten
    assert 'not math' in rewritten


def test_tikz_rewrite_embeds_source_without_resizebox_and_normalizes_font_size(tmp_path):
    design_dir = tmp_path / 'lessons' / '1-1' / 'design'
    processed_dir = tmp_path / 'lessons' / '1-1' / 'media' / 'processed'
    raw_tikz_dir = tmp_path / 'lessons' / '1-1' / 'media' / 'raw' / 'tikz'
    design_dir.mkdir(parents=True)
    processed_dir.mkdir(parents=True)
    raw_tikz_dir.mkdir(parents=True)
    (processed_dir / '1-1-block.png').write_bytes(b'placeholder')
    (raw_tikz_dir / '1-1-block.tex').write_text(
        r"""
\documentclass{standalone}
\begin{document}
\begin{tikzpicture}[auto]
\tikzset{
  block/.style={rectangle, draw, font=\footnotesize\bfseries},
  label/.style={font=\scriptsize, fill=none}
}
\node[block] {控制器};
\end{tikzpicture}
\end{document}
""",
        encoding='utf-8',
    )
    tex_path = design_dir / 'sample.tex'
    tex_path.write_text(
        r'\includegraphics[width=0.75\linewidth]{../media/processed/1-1-block.png}',
        encoding='utf-8',
    )

    fragment_dir = exporter.rewrite_tikz_png_includes(tex_path)
    rewritten = tex_path.read_text(encoding='utf-8')
    fragment = (fragment_dir / '1-1-block.tikz').read_text(encoding='utf-8')

    assert r'\resizebox' not in rewritten
    assert r'\input{.sample-tikz-fragments/1-1-block.tikz}' in rewritten
    assert r'font=\footnotesize' not in fragment
    assert r'font=\scriptsize' not in fragment
    assert r'font=\bfseries' in fragment
    assert (
        exporter.normalize_tikzpicture_for_pdf(r'\tikzset{block/.style={inner sep=5pt, font=\normalsize\bfseries}}')
        == r'\tikzset{block/.style={inner sep=5pt, font=\bfseries}}'
    )


def test_rewrite_image_includes_prefers_same_stem_vector_pdf(tmp_path):
    tex_path = tmp_path / 'sample.tex'
    image_path = tmp_path / 'media' / 'processed' / 'figure.png'
    vector_path = tmp_path / 'media' / 'processed' / 'figure.pdf'
    image_path.parent.mkdir(parents=True)
    image_path.write_bytes(b'png')
    vector_path.write_bytes(b'%PDF')
    tex_path.write_text(
        r'\includegraphics[width=0.8\linewidth]{media/processed/figure.png}',
        encoding='utf-8',
    )

    exporter.rewrite_image_includes_to_vector_pdf_when_available(tex_path)

    assert tex_path.read_text(encoding='utf-8') == (
        r'\includegraphics[width=0.8\linewidth]{media/processed/figure.pdf}'
    )


def test_handout_style_template_uses_publication_font_stack():
    template_path = Path(__file__).resolve().parents[2] / '.agents' / 'skills' / 'lesson' / 'templates' / 'handout-pdf-style.tex.tpl'
    template = template_path.read_text(encoding='utf-8')

    assert r'\usepackage{unicode-math}' in template
    assert 'texgyretermes-regular.otf' in template
    assert r'\setmathfont{texgyretermes-math.otf}' in template
    assert r'\setCJKmainfont{Songti SC}' in template
    assert r'\setCJKmonofont{Noto Sans CJK SC}[Scale=0.88]' in template


def test_align_matlab_comment_columns_in_fenced_blocks():
    markdown = """```matlab
G = tf(1, [1 2 0]); % 建立对象
step(G); % 观察响应
% section comment stays
```
"""

    normalized = exporter.align_matlab_comment_columns(markdown)
    lines = normalized.splitlines()

    assert lines[1].find('%') == lines[2].find('%')
    assert lines[3].startswith('% section')


def test_align_matlab_comment_columns_ignores_percent_inside_strings():
    markdown = """```octave
fprintf("value %.2f%%", ratio);
G = tf(1, [1 2 0]); % 建立对象
step(G);             % 观察响应
```
"""

    normalized = exporter.align_matlab_comment_columns(markdown)
    lines = normalized.splitlines()

    assert '%.2f%%' in lines[1]
    assert lines[2].find('%') == lines[3].find('%')


def test_single_panel_analysis_figures_are_capped_to_sixty_percent_width():
    tex = r'\includegraphics[width=0.8\linewidth,keepaspectratio]{../media/processed/1-1-example-openloop-step.pdf}'

    rewritten = exporter.rewrite_latex_for_pdf_layout(tex)

    assert r'width=0.6\textwidth' in rewritten


def test_bode_analysis_figures_keep_full_width_as_two_panel_figures():
    tex = r'\includegraphics[width=0.8\linewidth,keepaspectratio]{../media/processed/1-1-bode-example.pdf}'

    rewritten = exporter.rewrite_latex_for_pdf_layout(tex)

    assert r'width=0.6\textwidth' not in rewritten
    assert r'width=0.8\linewidth' in rewritten


def test_rewrite_longtable_preambles_handles_wrapped_caption_and_ltcaptype_wrapper():
    tex = r"""表 1. 远洋船舶定速巡航方案对照 \{cols=0.16, 0.09, 0.10, 0.10, 0.10,
0.13, 0.32\}

{\def\LTcaptype{none} % do not increment counter
\begin{longtable}[]{@{}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}
  >{\raggedright\arraybackslash}p{(\linewidth - 12\tabcolsep) * \real{0.1429}}@{}}
\toprule\noalign{}
A & B & C & D & E & F & G \\
\endhead
1 & 2 & 3 & 4 & 5 & 6 & 7 \\
\end{longtable}
}
"""

    rewritten = exporter.rewrite_longtable_preambles(tex)

    assert r'{\def\LTcaptype{none}' not in rewritten
    assert '\n}\n' not in rewritten
    assert r'\caption{远洋船舶定速巡航方案对照}\label{tbl:auto-1}\\' in rewritten
    assert r'\real{0.1600}' in rewritten
    assert r'\real{0.3200}' in rewritten


def _estimate_tex_table_height(tex_spec_and_body: str, column_count: int) -> int:
    ratios = [float(m) for m in re.findall(r'\\real\{([0-9.]+)\}', tex_spec_and_body)[:column_count]]
    W_total = max(40.0, 84.0 - 2.6 * (column_count - 1))
    rows = exporter.extract_longtable_rows(tex_spec_and_body.splitlines(), column_count)
    total = 0
    for row in rows:
        rh = 1
        for c, cell in enumerate(row):
            w, _ = exporter.estimate_latex_cell_visual_width(cell)
            cap = max(1.0, W_total * ratios[c])
            lines_c = 1 if w <= cap else -(-int(w * 1.08) // int(cap) if cap >= 1 else int(w))
            if lines_c > rh:
                rh = lines_c
        total += rh
    return total


def test_optimize_longtable_ratios_minimizes_height_for_2col_symbols():
    tex = r"""{\def\LTcaptype{none}
\begin{longtable}[]{@{}
  >{\raggedright\arraybackslash}p{(\linewidth - 2\tabcolsep) * \real{0.5000}}
  >{\raggedright\arraybackslash}p{(\linewidth - 2\tabcolsep) * \real{0.5000}}@{}}
\toprule\noalign{}
\begin{minipage}[b]{\linewidth}\raggedright
符号
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
含义
\end{minipage} \\
\midrule\noalign{}
\endhead
\(r(t),\ y(t),\ y_m(t)\) & 过程信号：参考输入（期望航速，单位：节）、实际输出（实际航速，单位：节）、测量输出（仪表读数，单位：节） \\
\(e(t),\ u(t)\) & 过程信号：偏差信号 \(e(t)=r(t)-y_m(t)\)（单位：节）、控制量（推进指令，单位：指令单位） \\
\(d(t),\ n(t)\) & 干扰信号：推进侧等效扰动（单位：指令单位）、测量噪声（单位：节） \\
\(a,\ K\) & 算式参数：静态推进效果系数（单位：节/指令单位）、反馈增益（比例调节力度，单位：指令单位/节） \\
\end{longtable}
}
"""
    rewritten = exporter.rewrite_longtable_preambles(tex)
    ratios = [float(x) for x in re.findall(r'\\real\{([0-9.]+)\}', rewritten)]
    assert len(ratios) == 2
    assert ratios[0] <= 0.25 and ratios[1] >= 0.75
    assert _estimate_tex_table_height(rewritten, 2) < _estimate_tex_table_height(tex, 2)


def test_optimize_longtable_ratios_minimizes_height_for_6col_comparison():
    tex = r"""表 1. 远洋船舶定速巡航方案对照

{\def\LTcaptype{none}
\begin{longtable}[]{@{}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}
  >{\raggedright\arraybackslash}p{(\linewidth - 10\tabcolsep) * \real{0.1667}}@{}}
\toprule\noalign{}
\begin{minipage}[b]{\linewidth}\raggedright
控制方案
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
静水 (\(a=2\))
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
逆风 (\(d=-1\))
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
满载 (\(a=1.8\))
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
噪声 \(\vert\Delta u\vert\)
\end{minipage} & \begin{minipage}[b]{\linewidth}\raggedright
核心特点与适用边界
\end{minipage} \\
\midrule\noalign{}
\endhead
\textbf{固定开环}（\(u=5\)） & \(10.000\) & \(8.000\)（掉 \(2.0\)） & \(9.000\)（掉 \(1.0\)） & \(0.0\) & 无输出回传，不放大噪声；对未知扰动与系数变化无抵抗力 \\
\textbf{纯比例负反馈}（\(u=9.5e\)） & \(9.500\) & \(9.400\)（掉 \(0.1\)） & \(9.448\) & \(1.9\)（减推） & 利用输出回传，显著抗扰与抗系数变化；有限增益留残差且放大噪声 \\
\textbf{目标前馈＋负反馈}（\(u=5+9.5e\)） & \(10.000\) & \(9.900\)（掉 \(0.1\)） & \(9.945\) & \(1.9\)（减推） & 静水无残差，负反馈兜底抗未知扰动与系数变化；仍须权衡噪声与延迟 \\
\end{longtable}
}
"""
    rewritten = exporter.rewrite_longtable_preambles(tex)
    ratios = [float(x) for x in re.findall(r'\\real\{([0-9.]+)\}', rewritten)]
    assert len(ratios) == 6
    assert ratios[5] >= 0.30
    assert _estimate_tex_table_height(rewritten, 6) < _estimate_tex_table_height(tex, 6)
