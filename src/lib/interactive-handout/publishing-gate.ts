import fs from 'node:fs/promises';
import path from 'node:path';
import katex from 'katex';
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import { RuntimeMarkdownContent } from '@/components/shared/runtime-markdown';
import { createGovernedKatexOptions } from '@/lib/governed-math/katex-config';
import {
  ensureWrappedLatex,
  normalizeDisplayMathBlocks,
  numberDisplayEquationsInMarkdown,
} from './math-normalization';
import {
  stripInteractiveDirectivesForPrint,
  tokenizeInteractiveInline,
} from './parser';
import type { InteractiveHandoutDocument } from './types';
import { HANDOUT_LESSON_META } from './volumes';

const LATEX_COMMAND_LEAK_RE =
  /\\(?:frac|sigma|omega|zeta|Phi|alpha|beta|gamma|delta|Delta|theta|tau|lambda|mu|xi|pm|cdot|times|le|ge|approx|neq|infty|sqrt|left|right|begin|end|tag|text|mathrm|operatorname|lim|int|sum|partial|nabla|dot|ddot|hat|bar|vec)(?![A-Za-z])/gu;

const RAW_DIRECTIVE_RE =
  /(:::(?:lab|compare-loop|derivation|deepdive|quickcheck|callout|symbols|diagram)|\{\{(?:tip|param)\|)/u;

const RAW_PIPE_TABLE_SEP_LINE_RE =
  /(?:^|\n)\s*\|?(?:\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?\s*(?:\n|$)/u;

const HTML_COMMENT_OR_PDF_COLS_RE =
  /(?:<!--|-->|pdf-table-cols|pdf-exclude|pdf-replace|pdf-only)/iu;

const FORBIDDEN_TEXTBOOK_COMPACT_PATTERNS: ReadonlyArray<{ label: string; re: RegExp }> = [
  { label: '考核编号', re: /考核[1-7]/u },
  { label: '考场', re: /考场/u },
  { label: '闭卷', re: /闭卷/u },
  { label: '卷面占比', re: /卷面占比/u },
  { label: '平时成绩', re: /平时成绩/u },
  { label: '总评', re: /总评/u },
  { label: '满分分值', re: /满分\d/u },
  { label: '处分标准', re: /处分标准/u },
  { label: '超星', re: /超星/u },
  { label: '学习通', re: /学习通/u },
  { label: '双平台', re: /双平台/u },
  { label: '未来学习中心', re: /未来学习中心/u },
  { label: '思维阶梯', re: /思维阶梯/u },
  { label: '元宇宙答辩', re: /元宇宙(?:总师)?答辩/u },
  { label: '思辨擂台', re: /思辨擂台/u },
  { label: '本课程平台宣传', re: /本课程配套开发|本课程平台|教学仿真平台|课程平台下发|平台后台|平台三大|平台作业区/u },
  { label: '教务学时/选修', re: /共同必修|选修高阶|自动化专业可选用|不占课堂学时|2学时|2h实测/iu },
  { label: '拍照/停笔/纸质核验', re: /拍照上传|拍照留痕|拍照锁定|到时停笔|统一停笔|纸质原卷|纸质核验/u },
  { label: '课堂防剧透与教师节拍', re: /防剧透|教师统一揭晓|教师揭晓|等待教师|按教师节拍|按教师控节奏|服务端强|提交全部题卡|课堂投放/u },
  { label: '空壳须知/核查要点', re: /先修基线测试|先修基线热身|随堂快检核查要点|后测综合验收作答须知|不含题解提示|不含题解数值/u },
  { label: '当堂留痕与纪律', re: /当堂规范|当堂轻量留痕|当堂留痕|当堂签署|教师安全裁决|实验纪律|工作纪律/u },
  { label: '教案/微课/统计残留', re: /289项核心知识点|图谱节点对齐|微课回流|微课检核|本微课|本讲(?!义)|下一讲|上一讲|随堂自测[：:]/u },
  { label: 'PDF双投影指令泄漏', re: /pdf-(?:exclude|replace|only|table-cols)/iu },
];

const FORBIDDEN_TEXTBOOK_SPACED_PATTERNS: ReadonlyArray<{ label: string; re: RegExp }> = [
  { label: '课程目标CO编号', re: /\bCO\s*[1-5]\b/u },
  { label: 'ACT平台', re: /\bACT\b/u },
];

function validateTextbookPurity(
  surface: string,
  spacedText: string,
  errors: string[],
) {
  const decoded = spacedText
    .replace(/&nbsp;/gu, ' ')
    .replace(/&amp;/gu, '&')
    .replace(/&lt;/gu, '<')
    .replace(/&gt;/gu, '>');
  const compact = decoded.replace(/\s+/gu, '');

  for (const { label, re } of FORBIDDEN_TEXTBOOK_COMPACT_PATTERNS) {
    const m = re.exec(compact);
    if (m) {
      errors.push(`${surface}: textbook purity violation (${label}: "${m[0]}")`);
    }
  }
  for (const { label, re } of FORBIDDEN_TEXTBOOK_SPACED_PATTERNS) {
    const m = re.exec(decoded);
    if (m) {
      errors.push(`${surface}: textbook purity violation (${label}: "${m[0]}")`);
    }
  }
}

export interface PublishingGateOptions {
  rootDir?: string;
  checkPdf?: boolean;
}

export interface PublishingGateResult {
  checkedLessons: number;
  errors: string[];
}

interface ExtractedMathSpan {
  expr: string;
  displayMode: boolean;
}

function scanMathAndProse(input: string): {
  proseWithoutMathOrCode: string;
  mathSpans: ExtractedMathSpan[];
} {
  const mathSpans: ExtractedMathSpan[] = [];
  const proseParts: string[] = [];
  let i = 0;
  const len = input.length;

  while (i < len) {
    // Escaped character
    if (input[i] === '\\' && i + 1 < len) {
      proseParts.push(input.slice(i, i + 2));
      i += 2;
      continue;
    }

    // Fenced code block ``` or ~~~
    if (
      (i === 0 || input[i - 1] === '\n') &&
      /^[ \t]*(```|~~~)/u.test(input.slice(i, i + 12))
    ) {
      const fenceMatch = /^[ \t]*(```|~~~)/u.exec(input.slice(i));
      const fence = fenceMatch?.[1];
      if (fence) {
        const afterOpen = i + fenceMatch[0].length;
        const newlineIdx = input.indexOf('\n', afterOpen);
        const searchFrom = newlineIdx === -1 ? afterOpen : newlineIdx + 1;
        const closeRe = new RegExp(`^\\s*${fence}\\s*$`, 'mu');
        const rest = input.slice(searchFrom);
        const closeMatch = closeRe.exec(rest);
        if (closeMatch) {
          i = searchFrom + closeMatch.index + closeMatch[0].length;
        } else {
          i = len;
        }
        proseParts.push(' ');
        continue;
      }
    }

    // Inline code `...`
    if (input[i] === '`') {
      let ticks = 1;
      while (input[i + ticks] === '`') ticks += 1;
      const closing = '`'.repeat(ticks);
      const end = input.indexOf(closing, i + ticks);
      if (end !== -1) {
        i = end + ticks;
        proseParts.push(' ');
        continue;
      }
    }

    // Display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      let j = i + 2;
      let closed = false;
      while (j < len) {
        if (input[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (input[j] === '$' && input[j + 1] === '$') {
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed) {
        const expr = input.slice(i + 2, j).trim();
        if (expr) {
          mathSpans.push({ expr, displayMode: true });
        }
        proseParts.push(' ');
        i = j + 2;
        continue;
      }
    }

    // Inline math $...$
    if (input[i] === '$') {
      let j = i + 1;
      let closed = false;
      while (j < len && input[j] !== '\n') {
        if (input[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (input[j] === '$') {
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed && j > i + 1) {
        const expr = input.slice(i + 1, j).trim();
        if (expr) {
          mathSpans.push({ expr, displayMode: false });
        }
        proseParts.push(' ');
        i = j + 1;
        continue;
      }
    }

    proseParts.push(input[i]);
    i += 1;
  }

  return {
    proseWithoutMathOrCode: proseParts.join(''),
    mathSpans,
  };
}

function collectDisplayTags(markdown: string): string[] {
  const normalized = normalizeDisplayMathBlocks(markdown);
  const { mathSpans } = scanMathAndProse(normalized);
  const tags: string[] = [];
  for (const span of mathSpans) {
    if (!span.displayMode) continue;
    const tagMatch = /\\tag\{([^}]+)\}/u.exec(span.expr);
    if (tagMatch) {
      tags.push(tagMatch[1].trim());
    }
  }
  return tags;
}

function validateKatexExpression(
  expr: string,
  displayMode: boolean,
  context: string,
  errors: string[],
) {
  try {
    katex.renderToString(expr, createGovernedKatexOptions({ displayMode }));
  } catch (err) {
    errors.push(`${context}: KaTeX failed for "${expr.slice(0, 80)}": ${String(err)}`);
  }
}

function validateInlineMarkdownField(
  rawText: string | undefined,
  context: string,
  errors: string[],
) {
  if (!rawText) return;
  const segments = tokenizeInteractiveInline(rawText);
  const fragments: Array<{ subCtx: string; value: string }> = [];

  for (const seg of segments) {
    if (seg.kind === 'text') {
      if (RAW_DIRECTIVE_RE.test(seg.value)) {
        errors.push(`${context}: contains unparsed directive token in text`);
      }
      fragments.push({ subCtx: context, value: seg.value });
    } else if (seg.kind === 'tip') {
      fragments.push({ subCtx: `${context} (tip.term)`, value: seg.term });
      fragments.push({ subCtx: `${context} (tip.body)`, value: seg.body });
    } else {
      fragments.push({ subCtx: `${context} (param.label)`, value: seg.label });
    }
  }

  for (const frag of fragments) {
    const { proseWithoutMathOrCode, mathSpans } = scanMathAndProse(frag.value);
    const leaks = Array.from(proseWithoutMathOrCode.matchAll(LATEX_COMMAND_LEAK_RE)).map(
      (m) => m[0],
    );
    if (leaks.length > 0) {
      errors.push(`${frag.subCtx}: raw LaTeX outside math delimiters (${leaks.slice(0, 4).join(', ')})`);
    }
    if (/\$\$/u.test(proseWithoutMathOrCode)) {
      errors.push(`${frag.subCtx}: unclosed or stray $$ delimiter`);
    }
    for (const span of mathSpans) {
      validateKatexExpression(span.expr, span.displayMode, frag.subCtx, errors);
    }
  }
}

function validateNoLeakedTableSyntax(
  rawText: string | undefined,
  context: string,
  errors: string[],
) {
  if (!rawText) return;
  const withoutCode = rawText.replace(/```[\s\S]*?```/gu, '');
  if (RAW_PIPE_TABLE_SEP_LINE_RE.test(withoutCode)) {
    errors.push(`${context}: contains unparsed Markdown pipe table separator`);
  }
  if (HTML_COMMENT_OR_PDF_COLS_RE.test(withoutCode)) {
    errors.push(`${context}: contains leaked HTML comment or pdf-table-cols directive`);
  }
}

function validateCompiledJson(
  lessonId: string,
  doc: InteractiveHandoutDocument,
  errors: string[],
): number {
  const foundTags: string[] = [];

  for (const sec of doc.sections) {
    if (HTML_COMMENT_OR_PDF_COLS_RE.test(sec.plainText) || /<br\b/iu.test(sec.plainText)) {
      errors.push(`[${lessonId}] JSON(${sec.anchorId}).plainText leaked HTML comment, pdf-table-cols, or <br>`);
    }
    for (const blk of sec.blocks) {
      const ctx = `[${lessonId}] JSON(${blk.id}/${blk.type})`;
      if (blk.type === 'paragraph' || blk.type === 'blockquote') {
        validateInlineMarkdownField(blk.markdown, ctx, errors);
        validateNoLeakedTableSyntax(blk.markdown, ctx, errors);
        foundTags.push(...collectDisplayTags(blk.markdown));
      } else if (blk.type === 'heading') {
        validateInlineMarkdownField(blk.title, ctx, errors);
      } else if (blk.type === 'list') {
        blk.items.forEach((item, idx) => {
          validateInlineMarkdownField(item, `${ctx}#${idx}`, errors);
          validateNoLeakedTableSyntax(item, `${ctx}#${idx}`, errors);
          foundTags.push(...collectDisplayTags(item));
        });
      } else if (blk.type === 'table') {
        if (blk.headers.length < 2) {
          errors.push(`${ctx}: table must have at least 2 header columns (got ${blk.headers.length})`);
        }
        if (blk.rows.length < 1) {
          errors.push(`${ctx}: table must have at least 1 body row`);
        }
        if (blk.colWidths && blk.colWidths.length !== blk.headers.length) {
          errors.push(
            `${ctx}: colWidths length (${blk.colWidths.length}) !== headers length (${blk.headers.length})`,
          );
        }
        blk.rows.forEach((row, rIdx) => {
          if (row.length !== blk.headers.length) {
            errors.push(
              `${ctx}: row #${rIdx} column count (${row.length}) !== headers length (${blk.headers.length})`,
            );
          }
        });
        blk.headers.forEach((cell, idx) => validateInlineMarkdownField(cell, `${ctx}.th#${idx}`, errors));
        blk.rows.forEach((row, rIdx) => {
          row.forEach((cell, cIdx) => validateInlineMarkdownField(cell, `${ctx}.td#${rIdx}:${cIdx}`, errors));
        });
        if (blk.caption) validateInlineMarkdownField(blk.caption, `${ctx}.caption`, errors);
      } else if (blk.type === 'symbols') {
        blk.items.forEach((item, idx) => {
          const symWrapped = ensureWrappedLatex(item.symbol);
          validateInlineMarkdownField(symWrapped, `${ctx}.sym#${idx}`, errors);
          validateInlineMarkdownField(item.meaning, `${ctx}.meaning#${idx}`, errors);
          if (item.unit && item.unit !== '-' && item.unit !== '—') {
            validateInlineMarkdownField(ensureWrappedLatex(item.unit), `${ctx}.unit#${idx}`, errors);
          }
        });
      } else if (blk.type === 'callout' || blk.type === 'deepdive') {
        validateInlineMarkdownField(blk.title, `${ctx}.title`, errors);
        validateInlineMarkdownField(blk.markdown, `${ctx}.markdown`, errors);
        if (blk.type === 'callout') {
          validateNoLeakedTableSyntax(blk.markdown, `${ctx}.markdown`, errors);
        }
        foundTags.push(...collectDisplayTags(blk.markdown));
      } else if (blk.type === 'quickcheck') {
        validateInlineMarkdownField(blk.prompt, `${ctx}.prompt`, errors);
        validateInlineMarkdownField(blk.explanation, `${ctx}.explanation`, errors);
        blk.options.forEach((opt) =>
          validateInlineMarkdownField(opt.label, `${ctx}.opt(${opt.value})`, errors),
        );
      } else if (blk.type === 'derivation') {
        blk.steps.forEach((step, idx) => {
          validateInlineMarkdownField(step.label, `${ctx}.step#${idx}.label`, errors);
          validateInlineMarkdownField(step.note, `${ctx}.step#${idx}.note`, errors);
          const formula =
            step.equationNumber && !/\\tag\{/u.test(step.formula)
              ? `${step.formula.trim()}\n\\tag{${step.equationNumber}}`
              : step.formula.trim();
          validateKatexExpression(formula, true, `${ctx}.step#${idx}.formula`, errors);
          if (step.equationNumber) {
            foundTags.push(step.equationNumber);
          } else {
            const m = /\\tag\{([^}]+)\}/u.exec(step.formula);
            if (m) foundTags.push(m[1].trim());
          }
        });
      } else if (blk.type === 'lab' || blk.type === 'compare-loop') {
        validateInlineMarkdownField(blk.title, `${ctx}.title`, errors);
        validateInlineMarkdownField(blk.caption, `${ctx}.caption`, errors);
        if (blk.type === 'lab') {
          blk.presets.forEach((p, idx) =>
            validateInlineMarkdownField(p.note, `${ctx}.preset#${idx}.note`, errors),
          );
        }
      }
    }
  }

  const declaredCount = doc.stats.displayEquationCount ?? foundTags.length;
  if (declaredCount !== foundTags.length) {
    errors.push(
      `[${lessonId}] stats.displayEquationCount (${declaredCount}) !== collected tagged equations (${foundTags.length})`,
    );
  }
  for (let idx = 0; idx < foundTags.length; idx += 1) {
    const expected = `${lessonId}-${idx + 1}`;
    if (foundTags[idx] !== expected) {
      errors.push(
        `[${lessonId}] HTML equation tag mismatch at #${idx + 1}: expected "${expected}", got "${foundTags[idx]}"`,
      );
      break;
    }
  }

  return foundTags.length;
}

function validateWebPrintHtml(
  lessonId: string,
  edition: 'interactive' | 'compat',
  sourceMarkdown: string,
  expectedEqCount: number,
  errors: string[],
) {
  const printMd = stripInteractiveDirectivesForPrint(sourceMarkdown, { lessonId });
  const numberedCheck = numberDisplayEquationsInMarkdown(printMd, lessonId);
  const html = renderToStaticMarkup(
    React.createElement(RuntimeMarkdownContent, {
      markdown: printMd,
      lessonId,
      mode: 'handout',
      resolveAssetHref: (src: string) => src,
    }),
  );

  const katexErrors = (html.match(/katex-error/gu) ?? []).length;
  if (katexErrors > 0) {
    errors.push(`[${lessonId}] Web-print HTML produced ${katexErrors} .katex-error nodes`);
  }

  const katexDisplayCount = (html.match(/class="katex-display"/gu) ?? []).length;
  if (expectedEqCount > 0 && katexDisplayCount === 0) {
    errors.push(`[${lessonId}] Web-print HTML rendered 0 .katex-display blocks (expected ${expectedEqCount})`);
  }
  if (edition === 'interactive' && katexDisplayCount !== expectedEqCount) {
    errors.push(
      `[${lessonId}] Web-print HTML .katex-display count (${katexDisplayCount}) !== ${expectedEqCount}`,
    );
  }

  if (/^[ \t]*```/mu.test(printMd) && !/<pre[\s>]/u.test(html)) {
    errors.push(`[${lessonId}] Web-print HTML lost <pre> wrapper for fenced code block`);
  }

  const withoutMathAndCode = html
    .replace(/<annotation[\s\S]*?<\/annotation>/gu, '')
    .replace(/<pre[\s\S]*?<\/pre>/gu, '')
    .replace(/<code[\s\S]*?<\/code>/gu, '');

  const spacedText = withoutMathAndCode.replace(/<[^>]+>/gu, ' ');
  const compactText = withoutMathAndCode.replace(/<[^>]+>/gu, '');

  const latexLeaks = Array.from(spacedText.matchAll(LATEX_COMMAND_LEAK_RE)).map((m) => m[0]);
  if (latexLeaks.length > 0) {
    errors.push(
      `[${lessonId}] Web-print HTML has raw LaTeX leaks: ${latexLeaks.slice(0, 4).join(', ')}`,
    );
  }

  const directiveLeakMatch = spacedText.match(RAW_DIRECTIVE_RE);
  if (directiveLeakMatch) {
    errors.push(`[${lessonId}] Web-print HTML leaked directive syntax: ${directiveLeakMatch[0]}`);
  }
  if (/\$\$/u.test(spacedText)) {
    errors.push(`[${lessonId}] Web-print HTML leaked raw $$ markers`);
  }
  if (/&lt;br\b|&lt;!--|pdf-table-cols|pdf-exclude|pdf-replace|pdf-only|\|\s*:?-{2,}:?\s*\|/iu.test(spacedText)) {
    errors.push(`[${lessonId}] Web-print HTML leaked <br>, HTML comment, pdf-* directive, or table separator`);
  }
  validateTextbookPurity(`[${lessonId}] Web-print HTML`, spacedText, errors);

  const targetCount = edition === 'interactive' ? expectedEqCount : numberedCheck.equationCount;
  if (targetCount > 0) {
    const escaped = lessonId.replace(/\./g, '\\.');
    if (!new RegExp(`\\(${escaped}-1\\)`, 'u').test(compactText)) {
      errors.push(`[${lessonId}] Web-print HTML missing equation number (${lessonId}-1)`);
    }
    if (edition === 'interactive') {
      for (let eq = 1; eq <= targetCount; eq += 1) {
        if (!new RegExp(`\\(${escaped}-${eq}\\)`, 'u').test(compactText)) {
          errors.push(`[${lessonId}] Web-print HTML missing equation number (${lessonId}-${eq})`);
          break;
        }
      }
    }
  }
}

async function validatePublicationPdf(
  lessonId: string,
  edition: 'interactive' | 'compat',
  pdfPath: string,
  expectedEqCount: number,
  errors: string[],
) {
  const stat = await fs.stat(pdfPath).catch(() => null);
  if (!stat) {
    errors.push(`[${lessonId}] Missing publication XeLaTeX PDF at ${pdfPath}`);
    return;
  }
  if (stat.size < 50 * 1024) {
    errors.push(`[${lessonId}] Publication PDF too small (${stat.size} bytes)`);
  }

  const buf = await fs.readFile(pdfPath);
  const pdfDoc = await getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
  if (pdfDoc.numPages < 2) {
    errors.push(`[${lessonId}] Publication PDF has only ${pdfDoc.numPages} page(s)`);
  }

  let fullText = '';
  for (let p = 1; p <= pdfDoc.numPages; p += 1) {
    const page = await pdfDoc.getPage(p);
    const tc = await page.getTextContent();
    fullText += `${tc.items.map((it) => ('str' in it && it.str ? it.str : '')).join(' ')}\n`;
  }

  const strippedStrings = fullText
    .replace(/'[^'\n]{1,120}'/gu, '')
    .replace(/"[^"\n]{1,120}"/gu, '');

  const latexLeaks = Array.from(strippedStrings.matchAll(LATEX_COMMAND_LEAK_RE)).map((m) => m[0]);
  if (latexLeaks.length > 0) {
    errors.push(
      `[${lessonId}] Publication PDF contains raw LaTeX commands: ${latexLeaks.slice(0, 4).join(', ')}`,
    );
  }

  const directiveLeakMatch = strippedStrings.match(RAW_DIRECTIVE_RE);
  if (directiveLeakMatch) {
    errors.push(`[${lessonId}] Publication PDF leaked directive syntax: ${directiveLeakMatch[0]}`);
  }
  validateTextbookPurity(`[${lessonId}] Publication PDF`, fullText, errors);

  if (expectedEqCount > 0) {
    const escaped = lessonId.replace(/\./g, '\\.');
    if (!new RegExp(`\\(${escaped}-1\\)`, 'u').test(fullText)) {
      errors.push(`[${lessonId}] Publication PDF missing equation number (${lessonId}-1)`);
    }
    if (edition === 'interactive') {
      for (let eq = 1; eq <= expectedEqCount; eq += 1) {
        if (!new RegExp(`\\(${escaped}-${eq}\\)`, 'u').test(fullText)) {
          errors.push(`[${lessonId}] Publication PDF missing equation number (${lessonId}-${eq})`);
          break;
        }
      }
    }
  }
}

export async function validateAllHandoutPublishingGates(
  options?: PublishingGateOptions,
): Promise<PublishingGateResult> {
  const rootDir = options?.rootDir ?? process.cwd();
  const checkPdf = options?.checkPdf !== false;
  const errors: string[] = [];

  for (const meta of HANDOUT_LESSON_META) {
    const { lessonId } = meta;
    const authoringMdPath = path.join(
      rootDir,
      'course-content',
      'authoring',
      'lessons',
      lessonId,
      'design',
      `${lessonId}-handout.md`,
    );
    const runtimeMdPath = path.join(
      rootDir,
      'course-content',
      'runtime',
      'lessons',
      lessonId,
      `${lessonId}-handout.md`,
    );
    const jsonPath = path.join(
      rootDir,
      'course-content',
      'runtime',
      'lessons',
      lessonId,
      'interactive-handout.json',
    );
    const pdfPath = path.join(
      rootDir,
      'course-content',
      'runtime',
      'lessons',
      lessonId,
      `${lessonId}-handout.pdf`,
    );

    const docRaw = await fs.readFile(jsonPath, 'utf8').catch(() => null);
    if (!docRaw) {
      errors.push(`[${lessonId}] Missing interactive-handout.json`);
      continue;
    }
    const doc = JSON.parse(docRaw) as InteractiveHandoutDocument;
    validateCompiledJson(lessonId, doc, errors);

    const authoringMd = await fs.readFile(authoringMdPath, 'utf8').catch(() => null);
    const runtimeMd = await fs.readFile(runtimeMdPath, 'utf8').catch(() => null);
    const sourceMd = authoringMd ?? runtimeMd;
    if (!sourceMd) {
      errors.push(`[${lessonId}] Missing handout source markdown`);
    } else {
      const printLatexMd = stripInteractiveDirectivesForPrint(sourceMd, {
        lessonId,
        forLatexPdf: true,
      });
      const printExpectedEqCount = numberDisplayEquationsInMarkdown(printLatexMd, lessonId).equationCount;
      validateWebPrintHtml(lessonId, doc.edition, sourceMd, printExpectedEqCount, errors);

      if (checkPdf) {
        await validatePublicationPdf(lessonId, doc.edition, pdfPath, printExpectedEqCount, errors);
      }
    }
  }

  return {
    checkedLessons: HANDOUT_LESSON_META.length,
    errors,
  };
}
