import fs from 'node:fs';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { RuntimeMarkdownContent } from '@/components/shared/runtime-markdown';
import { HandoutBlockHydrator } from '@/features/interactive/handout-reader/handout-block-hydrator';
import {
  cleanCompatHandoutMarkdown,
  parseInteractiveHandoutMarkdown,
  stripInteractiveDirectivesForPrint,
  tokenizeInteractiveInline,
} from '../parser';
import type { InteractiveHandoutDocument } from '../types';
import { HANDOUT_LESSON_META } from '../volumes';
import { handoutHeadingIdByLine } from '@/lib/handout-heading-anchors';

describe('interactive-handout parser & print degradation', () => {
  it('handles nested LaTeX braces and absolute-value bars inside {{tip|...}} without breaking', () => {
    const sample =
      '观察 {{tip|$3/|\\sigma|$ 包络估算|在 $t=T$ 时 $e^{-2t}$ 与 $|\\sigma|$ 共同决定调节时间。|1-2}} 以及 {{param|ship-rl-lab|K=4|K = 4 临界会合点}}。';
    const tokens = tokenizeInteractiveInline(sample);
    const tip = tokens.find((t) => t.kind === 'tip');
    const param = tokens.find((t) => t.kind === 'param');

    expect(tip).toBeDefined();
    expect(tip?.kind === 'tip' && tip.term).toBe('$3/|\\sigma|$ 包络估算');
    expect(tip?.kind === 'tip' && tip.body).toContain('$e^{-2t}$');
    expect(tip?.kind === 'tip' && tip.refLessonId).toBe('1-2');

    expect(param).toBeDefined();
    expect(param?.kind === 'param' && param.widgetId).toBe('ship-rl-lab');
    expect(param?.kind === 'param' && param.params).toEqual({ K: 4 });
  });

  it('strips Pandoc image attributes and raw center html cleanly for compat handouts', () => {
    const raw =
      '![系统图](../media/processed/foo.png){width=60%}\n<p align="center"><strong>图1-1 演示</strong></p>';
    const cleaned = cleanCompatHandoutMarkdown(raw);
    expect(cleaned).not.toContain('{width=60%}');
    expect(cleaned).not.toContain('<p align="center">');
    expect(cleaned).toContain('*图1-1 演示*');
  });

  it('compiles interactive directives, step anchors, display equations, and print degradation deterministically', () => {
    const sample = [
      '<!-- handout-edition: interactive -->',
      '',
      '## 一、问题引入',
      '',
      '<!-- step-sync: step-04 -->',
      '### 1.1 状态反馈直觉',
      '',
      '观察 {{tip|主导极点|决定瞬态包络衰减速率的闭环极点。|1-2}} 与 {{tip|阻尼比|刻画振荡衰减快慢的无量纲参数。|1-2}}，点击 {{param|ship-rl-lab|K=4|K = 4 参数点}}。',
      '',
      '$$G(s) = \\frac{K}{s(s+2)}$$',
      '',
      ':::lab{id="lab-demo-1" scene="root_locus_lab" title="根轨迹仿真实验"}',
      'caption: 调节增益观察极点轨迹',
      'params: K=4',
      ':::',
      '',
      ':::deepdive{id="dd-demo-1" title="选读深潜：特征方程推导" summary="展开二次特征方程化简步骤"}',
      '特征方程为 $s^2 + 2s + K = 0$。',
      ':::',
      '',
      '## 二、结构辨析',
      '',
      '<!-- step-sync: step-11 -->',
      '### 2.1 闭环约束',
      '',
      '$$s^2 + 2\\zeta\\omega_n s + \\omega_n^2 = 0$$',
      '',
      ':::quickcheck{id="qc-demo-1" title="随堂快检 1：增益界"}',
      'prompt: 增益增大时自然频率如何变化？',
      'option: A | 增大',
      'option: B | 减小',
      'answer: A',
      'explanation: 因 $\\omega_n = \\sqrt{K}$。',
      ':::',
      '',
      '### 2.2 总结对照',
      '',
      '核对设计边界与安全约束。',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({
      lessonId: '1-3',
      markdown: sample,
    });

    expect(doc.edition).toBe('interactive');
    expect(doc.stats.tipCount).toBe(2);
    expect(doc.stats.labCount).toBe(1);
    expect(doc.stats.quickCheckCount).toBe(1);
    expect(doc.stats.deepDiveCount).toBe(1);
    expect(doc.stats.displayEquationCount).toBe(2);
    expect(Object.keys(doc.stepMap)).toContain('step-04');
    expect(Object.keys(doc.stepMap)).toContain('step-11');

    const printMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '1-3' });
    expect(printMd).not.toContain('{{tip|');
    expect(printMd).not.toContain('{{param|');
    expect(printMd).not.toContain(':::lab');
    expect(printMd).not.toContain(':::quickcheck');
    expect(printMd).not.toContain(':::deepdive');
    expect(printMd).toContain('#### 细节注释');
    expect(printMd).toContain('\\tag{1-3-1}');
    expect(printMd).toContain('\\tag{1-3-2}');

    const printAnchors = handoutHeadingIdByLine(printMd);
    expect(printAnchors.size).toBeGreaterThanOrEqual(5);
  });

  it('parses the 2026 authoring 1-3 handout as interactive edition and strips directives cleanly for print', () => {
    const md = fs.readFileSync(
      path.join(process.cwd(), 'course-content/authoring/lessons/1-3/design/1-3-handout.md'),
      'utf8',
    );
    const doc = parseInteractiveHandoutMarkdown({
      lessonId: '1-3',
      markdown: md,
    });

    expect(doc.edition).toBe('interactive');
    expect(doc.stats.quickCheckCount).toBeGreaterThanOrEqual(4);
    expect(doc.stats.deepDiveCount).toBeGreaterThanOrEqual(1);

    const printMd = stripInteractiveDirectivesForPrint(md, { lessonId: '1-3' });
    expect(printMd).not.toContain('{{tip|');
    expect(printMd).not.toContain('{{param|');
    expect(printMd).not.toContain(':::lab');
    expect(printMd).not.toContain(':::quickcheck');
    expect(printMd).not.toContain(':::deepdive');

    const printAnchors = handoutHeadingIdByLine(printMd);
    expect(printAnchors.size).toBeGreaterThanOrEqual(5);
  });

  it('parses deepdive attributes with braces in summary and symbols rows containing absolute-value math pipes', () => {
    const sample = [
      '## 测试',
      '',
      ':::deepdive{id="dd-braces" title="例题骨架" summary="对比 {0, -6} 与 {0, -4} 的对称性"}',
      '设特征方程：',
      '$$s^2 + 6s + K = 0$$',
      ':::',
      '',
      ':::symbols{title="符号速查"}',
      '$\\sigma$ | 衰减率（$\\vert\\sigma\\vert$ 决定 $e^{\\sigma t}$） | $\\text{s}^{-1}$',
      '$\\tau$（或 $T$） | 时间常数 | $\\text{s}$',
      ':::',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({ lessonId: '9-9', markdown: sample });
    const blocks = doc.sections.flatMap((s) => s.blocks);
    const dd = blocks.find((b) => b.type === 'deepdive');
    const syms = blocks.find((b) => b.type === 'symbols');

    expect(dd).toBeDefined();
    expect(dd?.type === 'deepdive' && dd.summary).toBe('对比 {0, -6} 与 {0, -4} 的对称性');
    expect(syms).toBeDefined();
    expect(syms?.type === 'symbols' && syms.items).toHaveLength(2);
    expect(syms?.type === 'symbols' && syms.items[0].unit).toBe('$\\text{s}^{-1}$');

    const printMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '9-9' });
    expect(printMd).not.toContain(':::deepdive');
    expect(printMd).toContain('### 符号速查');
    expect(printMd).not.toContain('$$\\tau$');
    expect(printMd).toContain('| $\\tau$（或 $T$） | 时间常数 | $\\text{s}$ |');
    expect(printMd).toContain('\\tag{9-9-1}');
  });

  it('parses :::diagram blocks and degrades cleanly for web print and XeLaTeX vector PDF', () => {
    const sample = [
      '## 一、测试方框图',
      '',
      ':::diagram{id="diag-test" ref="2-1-block-vs-sfg-mason" caption="方框图与信号流图对照"}',
      ':::',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({ lessonId: '2-1', markdown: sample });
    const diagBlock = doc.sections.flatMap((s) => s.blocks).find((b) => b.type === 'diagram');
    expect(diagBlock).toBeDefined();
    expect(diagBlock?.type === 'diagram' && diagBlock.diagramRef).toBe('2-1-block-vs-sfg-mason');
    expect(diagBlock?.type === 'diagram' && diagBlock.caption).toBe('方框图与信号流图对照');

    const webPrintMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '2-1' });
    expect(webPrintMd).toContain('<!-- LIVE_DIAGRAM:2-1-block-vs-sfg-mason||方框图与信号流图对照 -->');

    const latexMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '2-1', forLatexPdf: true });
    expect(latexMd).toContain('![方框图与信号流图对照](../../../../runtime/lessons/2-1/media/rendered/2-1-block-vs-sfg-mason.pdf)');
  });

  it('omits empty unit column in symbols table when all items lack units and keeps it when any unit exists', () => {
    const noUnitMd = [
      ':::symbols{title="无单位符号表"}',
      '$r(t)$ | 参考输入（期望航速，单位：节）',
      '$K$ | 反馈增益 | —',
      ':::',
    ].join('\n');
    const withUnitMd = [
      ':::symbols{title="带单位符号表"}',
      '$t$ | 时间 | $\\text{s}$',
      '$K$ | 反馈增益 | —',
      ':::',
    ].join('\n');

    const noUnitPrint = stripInteractiveDirectivesForPrint(noUnitMd, { lessonId: '1-1', forLatexPdf: true });
    expect(noUnitPrint).toContain('| 符号 | 含义 |');
    expect(noUnitPrint).not.toContain('| 单位 |');
    expect(noUnitPrint).toContain('| $r(t)$ | 参考输入（期望航速，单位：节） |');
    expect(noUnitPrint).toContain('| $K$ | 反馈增益 |');

    const withUnitPrint = stripInteractiveDirectivesForPrint(withUnitMd, { lessonId: '1-1', forLatexPdf: true });
    expect(withUnitPrint).toContain('| 符号 | 含义 | 单位 |');
    expect(withUnitPrint).toContain('| $t$ | 时间 | $\\text{s}$ |');
    expect(withUnitPrint).toContain('| $K$ | 反馈增益 | — |');
  });

  it('strips answer-bearing deepdives and quickcheck reference answers from print markdown when stripAnswers is true', () => {
    const sample = [
      '## 随堂练习与检验',
      '',
      ':::quickcheck{id="qc-print" title="自测"}',
      'prompt: 哪种接法是负反馈？',
      'option: A | A',
      'option: B | B',
      'answer: B',
      'explanation: 按偏差反向调节',
      ':::',
      '',
      ':::deepdive{id="dd-1-1-exercises" title="习题参考解答" summary="完整步骤"}',
      '机密参考答案：必须满足 $K \\ge 9.5$。',
      ':::',
    ].join('\n');

    const unlocked = stripInteractiveDirectivesForPrint(sample, { lessonId: '1-1', stripAnswers: false });
    expect(unlocked).toContain('参考答案：B');
    expect(unlocked).toContain('机密参考答案：必须满足');

    const locked = stripInteractiveDirectivesForPrint(sample, { lessonId: '1-1', stripAnswers: true });
    expect(locked).toContain('哪种接法是负反馈？');
    expect(locked).not.toContain('参考答案：B');
    expect(locked).not.toContain('按偏差反向调节');
    expect(locked).not.toContain('机密参考答案：必须满足');
    expect(locked).toContain('课堂防剧透保护中');
  });

  it('preserves mathematical minus signs in plainText while stripping markdown rules, table separators, and list bullets', () => {
    const sample = [
      '## 灵敏度测试',
      '',
      '前向公式 $E = R - HY$，反馈灵敏度 $S_H^F = -T(s)$，扰动 $d_i = -0.2$，变化 $-2.439\\%$。',
      '',
      '---',
      '',
      '| 项目 | 数值 |',
      '| --- | :---: |',
      '| 跌落 | -0.04 |',
      '',
      '- 条目一：偏差 -1/9',
      '- 条目二：模块 unit-3-5',
      '',
      '$- 0.2$',
      '',
      '$- T(s)$',
      '',
      '> 引用段落：要求 $L(\\omega) > 0\\,\\text{dB}$、$\\gamma > 0$、$A(\\omega) > 1$、$\\tau > 0$。',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({ lessonId: '3-5', markdown: sample });
    const plain = doc.sections.map((s) => s.plainText).join(' ');

    expect(plain).toContain('E = R - HY');
    expect(plain).toContain('-T(s)');
    expect(plain).toContain('-0.2');
    expect(plain).toContain('- 0.2');
    expect(plain).toContain('- T(s)');
    expect(plain).toContain('-2.439%');
    expect(plain).toContain('-1/9');
    expect(plain).toContain('unit-3-5');
    expect(plain).toContain('L(ω) > 0 dB');
    expect(plain).toContain('γ > 0');
    expect(plain).toContain('A(ω) > 1');
    expect(plain).toContain('τ > 0');
    expect(plain).not.toMatch(/(^|\s)>\s+引用/u);
    expect(plain).not.toContain('---');
    expect(plain).not.toContain(':---:');
    expect(plain).not.toMatch(/(^|\s)-\s+条目/u);
  });

  it('parses pdf-table-cols comments and adjacent pipe tables in 1-3 cleanly without plainText or print leaks', () => {
    const md = fs.readFileSync(
      path.join(process.cwd(), 'course-content/authoring/lessons/1-3/design/1-3-handout.md'),
      'utf8',
    );
    const doc = parseInteractiveHandoutMarkdown({ lessonId: '1-3', markdown: md });
    const tables = doc.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'table');

    expect(tables).toHaveLength(2);
    expect(tables[0]?.caption).toBe('表 1-3-1 五大职能元件与被控对象分工对照');
    expect(tables[0]?.colWidths).toEqual([0.21, 0.31, 0.23, 0.25]);
    expect(tables[1]?.caption).toBe('表 1-3-2 第一单元考核 1 与课外必修任务安排');
    expect(tables[1]?.colWidths).toEqual([0.21, 0.48, 0.31]);

    const allParagraphs = doc.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'paragraph');
    for (const p of allParagraphs) {
      expect(p.markdown).not.toContain('pdf-table-cols');
      expect(p.markdown).not.toMatch(/\|\s*:?-{2,}:?\s*\|/u);
    }

    const allPlain = doc.sections.map((s) => s.plainText).join(' ');
    expect(allPlain).toContain('给定元件');
    expect(allPlain).toContain('考核 1（随堂限时测验）');
    expect(allPlain).not.toContain('pdf-table-cols');
    expect(allPlain).not.toContain('<!');

    const webPrintMd = stripInteractiveDirectivesForPrint(md, { lessonId: '1-3' });
    expect(webPrintMd).not.toContain('pdf-table-cols');
    expect(webPrintMd).not.toContain('<!--');
    expect(webPrintMd).not.toContain('考核 1');
    expect(webPrintMd).not.toContain('表 1-3-2');

    const latexPrintMd = stripInteractiveDirectivesForPrint(md, { lessonId: '1-3', forLatexPdf: true });
    expect(latexPrintMd).toContain(
      '<!-- pdf-table-cols: 0.21, 0.31, 0.23, 0.25 -->\n**表 1-3-1 五大职能元件与被控对象分工对照**',
    );
    expect(latexPrintMd).not.toContain('表 1-3-2');
    expect(latexPrintMd).not.toContain('考核 1');
    expect(latexPrintMd).not.toContain('pdf-exclude');
    expect(latexPrintMd).not.toContain('pdf-replace');
  });

  it('supports dual-projection pdf-exclude, pdf-replace, and pdf-only annotations transparently for Web HTML and cleanly for PDF/print', () => {
    const sample = [
      '<!-- pdf-replace: # 9-9 教科书纯净标题 -->',
      '# 9-9 互动课标题（含考核 9）',
      '',
      '正文介绍。',
      '',
      '<!-- pdf-exclude-start -->',
      '## 考核流程节',
      '包含 {{tip|隐藏词条|不应出现在打印脚注中}} 与考核说明。',
      '<!-- pdf-exclude-end -->',
      '',
      '<!-- pdf-exclude-line -->',
      '本行仅在 Web 显示。',
      '',
      '<!-- pdf-only: 仅在 PDF 显示的过渡句。 -->',
      '<!-- pdf-only-start -->',
      '仅在 PDF 显示的补充段落。',
      '<!-- pdf-only-end -->',
      '',
      ':::quickcheck {id="qc-9-9" title="随堂快检 1：基础概念"}',
      'prompt: （课后选做巩固，不占课堂学时）本讲的稳定判据是什么？',
      'option: A | 左半平面',
      'option: B | 右半平面',
      'answer: A',
      'explanation: 全部极点位于开左半平面。',
      ':::',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({ lessonId: '9-9', markdown: sample });
    expect(doc.title).toBe('9-9 互动课标题（含考核 9）');
    expect(doc.stats.tipCount).toBe(1);
    const allPlain = doc.sections.map((s) => s.plainText).join(' ');
    expect(allPlain).toContain('考核流程节');
    expect(allPlain).toContain('本行仅在 Web 显示');
    expect(allPlain).not.toContain('仅在 PDF 显示');
    expect(allPlain).not.toContain('pdf-exclude');
    expect(allPlain).not.toContain('pdf-replace');
    expect(allPlain).not.toContain('pdf-only');

    const printMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '9-9', forLatexPdf: true });
    expect(printMd).toContain('# 9-9 教科书纯净标题');
    expect(printMd).not.toContain('含考核 9');
    expect(printMd).not.toContain('考核流程节');
    expect(printMd).not.toContain('隐藏词条');
    expect(printMd).not.toContain('细节注释');
    expect(printMd).not.toContain('本行仅在 Web 显示');
    expect(printMd).toContain('仅在 PDF 显示的过渡句。');
    expect(printMd).toContain('仅在 PDF 显示的补充段落。');
    expect(printMd).toContain('**概念自测：本节的稳定判据是什么？**');
    expect(printMd).not.toContain('课后选做巩固，不占课堂学时');
    expect(printMd).not.toContain('随堂自测：');
    expect(printMd).not.toContain('pdf-exclude');
    expect(printMd).not.toContain('pdf-replace');
    expect(printMd).not.toContain('pdf-only');
  });

  it('handles below/italic captions, adjacent tables, alignments, inline directives, <br>, escaped pipes, and math inside bold', () => {
    const sample = [
      '## 表格综合',
      '',
      '| 项目 | 数值 | 状态 |',
      '| :--- | :---: | ---: |',
      '| **首一增益 $K^*$** | 1. 稳定；<br>2. 无静差 | {{tip|绝对值|\\|$x$\\| 与 $|y|$|1-2}} |',
      '| 字面竖线 | a \\| b | 正常 |',
      '',
      '**表 9-1-1** 第一张表题',
      '',
      '| 维度 | 说明 |',
      '| --- | --- |',
      '| A | 见右 |',
      '',
      '*表 9-1-2 第二张表（含 $y_0=1.65$）*',
    ].join('\n');

    const doc = parseInteractiveHandoutMarkdown({ lessonId: '9-1', markdown: sample });
    const tables = doc.sections.flatMap((s) => s.blocks).filter((b) => b.type === 'table');

    expect(tables).toHaveLength(2);
    expect(tables[0]?.caption).toBe('表 9-1-1 第一张表题');
    expect(tables[0]?.alignments).toEqual(['left', 'center', 'right']);
    expect(tables[0]?.rows[0]).toHaveLength(3);
    expect(tables[0]?.rows[1]?.[1]).toBe('a | b');
    expect(tables[1]?.caption).toBe('表 9-1-2 第二张表（含 $y_0=1.65$）');

    const tableHtml = renderToStaticMarkup(
      React.createElement(HandoutBlockHydrator, {
        block: tables[0]!,
        widgetOverrides: {},
      }),
    );
    expect(tableHtml).toContain('<table');
    expect(tableHtml).toContain('data-testid="handout-table-caption"');
    expect(tableHtml).toContain('<br/>');
    expect(tableHtml).toContain('<strong');
    expect(tableHtml).not.toContain('&lt;br');
    expect(tableHtml).not.toContain('**');

    const printMd = stripInteractiveDirectivesForPrint(sample, { lessonId: '9-1' });
    const printHtml = renderToStaticMarkup(
      React.createElement(RuntimeMarkdownContent, {
        markdown: printMd,
        lessonId: '9-1',
        mode: 'handout',
        resolveAssetHref: (src: string) => src,
      }),
    );
    expect(printHtml).toContain('<table');
    expect(printHtml).toContain('<br/>');
    expect(printHtml).toContain('overflow-x-auto');
    expect(printHtml).not.toContain('&lt;br');
    expect(printHtml).not.toContain('&lt;!--');
  });

  it('renders all table, symbols, deepdive, and callout blocks across all 38 compiled runtime handouts without raw HTML or separator leaks', () => {
    for (const meta of HANDOUT_LESSON_META) {
      const jsonPath = path.join(
        process.cwd(),
        'course-content/runtime/lessons',
        meta.lessonId,
        'interactive-handout.json',
      );
      const doc = JSON.parse(fs.readFileSync(jsonPath, 'utf8')) as InteractiveHandoutDocument;
      for (const sec of doc.sections) {
        for (const blk of sec.blocks) {
          if (
            blk.type === 'table' ||
            blk.type === 'symbols' ||
            blk.type === 'deepdive' ||
            blk.type === 'callout'
          ) {
            const html = renderToStaticMarkup(
              React.createElement(HandoutBlockHydrator, {
                block: blk,
                widgetOverrides: {},
              }),
            );
            expect(html, `${meta.lessonId}/${blk.id}`).not.toMatch(
              /&lt;br\b|&lt;!--|pdf-table-cols|\|\s*:?-{2,}:?\s*\|/iu,
            );
          }
        }
      }
    }
  });
});
