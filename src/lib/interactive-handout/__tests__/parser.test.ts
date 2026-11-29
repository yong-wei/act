import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  cleanCompatHandoutMarkdown,
  parseInteractiveHandoutMarkdown,
  stripInteractiveDirectivesForPrint,
  tokenizeInteractiveInline,
} from '../parser';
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

  it('compiles 1-3 authoring handout into interactive edition with all tips, labs, quickchecks, and stable heading anchors', () => {
    const md = fs.readFileSync(
      path.join(process.cwd(), 'course-content/authoring/lessons/1-3/design/1-3-handout.md'),
      'utf8',
    );
    const doc = parseInteractiveHandoutMarkdown({
      lessonId: '1-3',
      markdown: md,
    });

    expect(doc.edition).toBe('interactive');
    expect(doc.stats.tipCount).toBe(5);
    expect(doc.stats.labCount).toBe(3);
    expect(doc.stats.quickCheckCount).toBe(2);
    expect(doc.stats.deepDiveCount).toBeGreaterThanOrEqual(6);
    expect(doc.stats.displayEquationCount).toBe(16);
    expect(Object.keys(doc.stepMap)).toContain('step-04');
    expect(Object.keys(doc.stepMap)).toContain('step-11');

    const printMd = stripInteractiveDirectivesForPrint(md, { lessonId: '1-3' });
    expect(printMd).not.toContain('{{tip|');
    expect(printMd).not.toContain('{{param|');
    expect(printMd).not.toContain(':::lab');
    expect(printMd).not.toContain(':::quickcheck');
    expect(printMd).not.toContain(':::deepdive');
    expect(printMd).toContain('#### 细节注释');
    expect(printMd).toContain('\\tag{1-3-1}');
    expect(printMd).toContain('\\tag{1-3-16}');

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
});
