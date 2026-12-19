import { slugifyHandoutHeading } from '../handout-heading-anchors';
import {
  ensureWrappedLatex,
  escapeTableMathPipesForGfm,
  normalizeDisplayMathBlocks,
  normalizeRawLatexCompatForHtml,
  numberDisplayEquationsInMarkdown,
  parsePipeTableAlignments,
  parsePipeTableRow,
  splitPipeOutsideMath,
} from './math-normalization';
import { isAnswerBearingDeepDiveBlock } from './sanitize-student-handout';
import type {
  HandoutStepSyncRef,
  HandoutSymbolItem,
  InteractiveHandoutBlock,
  InteractiveHandoutDocument,
  InteractiveHandoutEdition,
  InteractiveHandoutSection,
} from './types';
import { getHandoutLessonMeta, getHandoutVolumeMeta } from './volumes';

export interface ParseInteractiveHandoutInput {
  lessonId: string;
  markdown: string;
  stepMetadata?: ReadonlyMap<string, { title?: string; bopppsStage?: string }>;
  normalizeMediaHref?: (href: string, lessonId: string) => string;
}

const STEP_SYNC_COMMENT_RE = /<!--\s*step-sync:\s*([^>]+?)\s*-->/gu;
const EDITION_COMMENT_RE = /<!--\s*handout-edition:\s*(interactive|compat)\s*-->/u;
const SUBTITLE_COMMENT_RE = /<!--\s*handout-subtitle:\s*([^>]+?)\s*-->/u;
const PDF_TABLE_COLS_COMMENT_RE = /^\s*<!--\s*pdf-table-cols:\s*([0-9.,\s]+)\s*-->\s*$/iu;
const PDF_EXCLUDE_START_RE = /^\s*<!--\s*pdf-exclude-start\s*-->\s*$/iu;
const PDF_EXCLUDE_END_RE = /^\s*<!--\s*pdf-exclude-end\s*-->\s*$/iu;
const PDF_EXCLUDE_LINE_RE = /^\s*<!--\s*pdf-exclude-line\s*-->\s*$/iu;
const PDF_REPLACE_LINE_RE = /^\s*<!--\s*pdf-replace:\s*(.*?)\s*-->\s*$/iu;
const PDF_ONLY_START_RE = /^\s*<!--\s*pdf-only-start\s*-->\s*$/iu;
const PDF_ONLY_END_RE = /^\s*<!--\s*pdf-only-end\s*-->\s*$/iu;
const PDF_ONLY_LINE_RE = /^\s*<!--\s*pdf-only:\s*(.*?)\s*-->\s*$/iu;
const LIVE_DIAGRAM_COMMENT_RE = /^\s*<!--\s*LIVE_DIAGRAM:/u;

export function formatTextbookSectionHeader(lessonId: string): string {
  if (lessonId.startsWith('ext-')) {
    return `拓展专题 ${lessonId}`;
  }
  const [chapter] = lessonId.split('-');
  return `第 ${chapter} 章 · 第 ${lessonId} 节`;
}

/**
 * Prepare dual-projection authoring Markdown for interactive Web HTML parsing:
 * strips pdf-* control comments while preserving original content lines, and drops pdf-only blocks.
 */
export function preprocessHandoutForWeb(markdown: string): string {
  const lines = markdown.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;
  let activeFence = '';
  let inPdfOnly = false;

  for (const line of lines) {
    const trimmed = line.trim();
    const fenceMatch = /^(`{3,}|~{3,})/u.exec(trimmed);
    if (fenceMatch && !inPdfOnly) {
      if (!inCode) {
        inCode = true;
        activeFence = fenceMatch[1]![0]!;
      } else if (fenceMatch[1]![0] === activeFence) {
        inCode = false;
        activeFence = '';
      }
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    if (PDF_ONLY_START_RE.test(line)) {
      inPdfOnly = true;
      continue;
    }
    if (PDF_ONLY_END_RE.test(line)) {
      inPdfOnly = false;
      continue;
    }
    if (inPdfOnly) {
      continue;
    }
    if (
      PDF_EXCLUDE_START_RE.test(line) ||
      PDF_EXCLUDE_END_RE.test(line) ||
      PDF_EXCLUDE_LINE_RE.test(line) ||
      PDF_REPLACE_LINE_RE.test(line) ||
      PDF_ONLY_LINE_RE.test(line)
    ) {
      continue;
    }
    out.push(line);
  }

  return out.join('\n');
}

/**
 * Prepare dual-projection authoring Markdown for static print / XeLaTeX PDF export:
 * drops pdf-exclude blocks/lines, applies pdf-replace overrides, and expands pdf-only blocks.
 */
export function preprocessHandoutForPdf(markdown: string): string {
  const lines = markdown.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;
  let activeFence = '';
  let inPdfExclude = false;
  let inPdfOnly = false;
  let pendingExcludeLine = false;
  let pendingReplaceLine: string | null = null;

  for (const line of lines) {
    const trimmed = line.trim();

    if (!inPdfExclude) {
      const fenceMatch = /^(`{3,}|~{3,})/u.exec(trimmed);
      if (fenceMatch) {
        if (!inCode) {
          inCode = true;
          activeFence = fenceMatch[1]![0]!;
        } else if (fenceMatch[1]![0] === activeFence) {
          inCode = false;
          activeFence = '';
        }
        out.push(line);
        continue;
      }
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    if (PDF_EXCLUDE_START_RE.test(line)) {
      inPdfExclude = true;
      pendingExcludeLine = false;
      pendingReplaceLine = null;
      continue;
    }
    if (PDF_EXCLUDE_END_RE.test(line)) {
      inPdfExclude = false;
      continue;
    }
    if (inPdfExclude) {
      continue;
    }

    if (PDF_ONLY_START_RE.test(line)) {
      inPdfOnly = true;
      continue;
    }
    if (PDF_ONLY_END_RE.test(line)) {
      inPdfOnly = false;
      continue;
    }

    const pdfOnlyMatch = PDF_ONLY_LINE_RE.exec(line);
    if (pdfOnlyMatch) {
      out.push(pdfOnlyMatch[1]!);
      continue;
    }
    if (PDF_EXCLUDE_LINE_RE.test(line)) {
      pendingExcludeLine = true;
      pendingReplaceLine = null;
      continue;
    }
    const replaceMatch = PDF_REPLACE_LINE_RE.exec(line);
    if (replaceMatch) {
      pendingReplaceLine = replaceMatch[1]!;
      pendingExcludeLine = false;
      continue;
    }

    if (!inPdfOnly && (pendingExcludeLine || pendingReplaceLine !== null)) {
      if (!trimmed || trimmed.startsWith('<!--')) {
        out.push(line);
        continue;
      }
      if (pendingExcludeLine) {
        pendingExcludeLine = false;
        continue;
      }
      const replacement = pendingReplaceLine!;
      pendingReplaceLine = null;
      out.push(replacement);
      continue;
    }

    out.push(line);
  }

  return out.join('\n');
}

function normalizeTextbookProseSegment(text: string): string {
  return text
    .replace(/本微课/gu, '本专题')
    .replace(/(?:高阶线上|课外|线上|高阶|拓展)微课/gu, '延伸专题')
    .replace(/本课题/gu, '本节')
    .replace(/本课(?!程|题)/gu, '本节')
    .replace(/本讲(?!义)/gu, '本节')
    .replace(/下一讲/gu, '下一节')
    .replace(/上一讲/gu, '上一节')
    .replace(/前([两三四五六])讲/gu, '前$1节')
    .replace(/下一课题/gu, '下一节')
    .replace(/上一课题/gu, '上一节')
    .replace(/下一课(?!程)/gu, '下一节')
    .replace(/上一课(?!程)/gu, '上一节')
    .replace(/一体化课堂/gu, '综合节')
    .replace(/课堂四频段/gu, '四频段')
    .replace(/课堂复算验证/gu, '数值复算验证')
    .replace(/课堂标称模型/gu, '理论标称模型')
    .replace(/课堂采用/gu, '本节采用')
    .replace(/课堂思辨/gu, '综合思辨')
    .replace(/课堂检查/gu, '要点自检')
    .replace(/课堂辨析/gu, '工程辨析')
    .replace(/课堂三阶/gu, '三阶');
}

function normalizeTextbookProseForPrint(markdown: string): string {
  const out: string[] = [];
  let i = 0;
  const len = markdown.length;
  let proseStart = 0;

  const flushProse = (end: number) => {
    if (end > proseStart) {
      out.push(normalizeTextbookProseSegment(markdown.slice(proseStart, end)));
    }
  };

  while (i < len) {
    // Fenced code blocks ``` or ~~~
    if (i === 0 || markdown[i - 1] === '\n') {
      const fenceMatch = /^[ \t]*(`{3,}|~{3,})/u.exec(markdown.slice(i, i + 16));
      if (fenceMatch) {
        flushProse(i);
        const fence = fenceMatch[1]![0]!;
        const afterOpen = markdown.indexOf('\n', i);
        let closeEnd = len;
        if (afterOpen !== -1) {
          const closeRe = new RegExp(`^[ \\t]*${fence}{3,}[ \\t]*$`, 'mu');
          const rest = markdown.slice(afterOpen + 1);
          const cm = closeRe.exec(rest);
          if (cm) {
            closeEnd = afterOpen + 1 + cm.index + cm[0].length;
          }
        }
        out.push(markdown.slice(i, closeEnd));
        i = closeEnd;
        proseStart = i;
        continue;
      }
    }

    // Inline code `...`
    if (markdown[i] === '`') {
      let ticks = 1;
      while (markdown[i + ticks] === '`') ticks += 1;
      const closing = '`'.repeat(ticks);
      const end = markdown.indexOf(closing, i + ticks);
      if (end !== -1) {
        flushProse(i);
        out.push(markdown.slice(i, end + ticks));
        i = end + ticks;
        proseStart = i;
        continue;
      }
    }

    // HTML comment <!-- ... -->
    if (markdown.startsWith('<!--', i)) {
      const end = markdown.indexOf('-->', i + 4);
      if (end !== -1) {
        flushProse(i);
        out.push(markdown.slice(i, end + 3));
        i = end + 3;
        proseStart = i;
        continue;
      }
    }

    // Markdown image/link target URL ](...)
    if (markdown[i] === ']' && markdown[i + 1] === '(') {
      const end = markdown.indexOf(')', i + 2);
      if (end !== -1) {
        flushProse(i);
        out.push(markdown.slice(i, end + 1));
        i = end + 1;
        proseStart = i;
        continue;
      }
    }

    // Display math $$...$$
    if (markdown[i] === '$' && markdown[i + 1] === '$') {
      let j = i + 2;
      while (j < len) {
        if (markdown[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (markdown[j] === '$' && markdown[j + 1] === '$') {
          j += 2;
          break;
        }
        j += 1;
      }
      flushProse(i);
      out.push(markdown.slice(i, j));
      i = j;
      proseStart = i;
      continue;
    }

    // Inline math $...$
    if (markdown[i] === '$') {
      let j = i + 1;
      let closed = false;
      while (j < len && markdown[j] !== '\n') {
        if (markdown[j] === '\\' && j + 1 < len) {
          j += 2;
          continue;
        }
        if (markdown[j] === '$') {
          closed = true;
          break;
        }
        j += 1;
      }
      if (closed && j > i + 1) {
        flushProse(i);
        out.push(markdown.slice(i, j + 1));
        i = j + 1;
        proseStart = i;
        continue;
      }
    }

    i += 1;
  }

  flushProse(len);
  return out.join('');
}
const PANDOC_IMAGE_ATTR_RE = /(!\[[^\]]*\]\([^)]+\))\{[^}\n]+\}/gu;
const CENTER_CAPTION_HTML_RE = /^<p\s+align=["']center["']>\s*(?:<strong>)?([^<\n]+?)(?:<\/strong>)?\s*<\/p>\s*$/gmu;
const FENCE_OPEN_RE = /^:::(lab|compare-loop|derivation|deepdive|quickcheck|callout|symbols|diagram)\s*(?:\{(.*)\})?\s*$/u;

export type HandoutInlineSegment =
  | { kind: 'text'; value: string }
  | { kind: 'tip'; term: string; body: string; refLessonId?: string }
  | { kind: 'param'; widgetId: string; params: Record<string, number>; label: string };

/**
 * Brace-balanced & math-aware inline tokenizer supporting nested LaTeX like `e^{-2t}` and `|\sigma|`
 * inside `{{tip|term|body|ref}}` and `{{param|widgetId|K=4|label}}`.
 */
export function tokenizeInteractiveInline(input: string): HandoutInlineSegment[] {
  const segments: HandoutInlineSegment[] = [];
  let cursor = 0;

  while (cursor < input.length) {
    const startTip = input.indexOf('{{tip|', cursor);
    const startParam = input.indexOf('{{param|', cursor);
    const start =
      startTip === -1
        ? startParam
        : startParam === -1
          ? startTip
          : Math.min(startTip, startParam);

    if (start === -1) {
      if (cursor < input.length) {
        segments.push({ kind: 'text', value: input.slice(cursor) });
      }
      break;
    }

    if (start > cursor) {
      segments.push({ kind: 'text', value: input.slice(cursor, start) });
    }

    const kind = start === startTip ? 'tip' : 'param';
    const prefixLen = kind === 'tip' ? '{{tip|'.length : '{{param|'.length;
    let i = start + prefixLen;
    let braceDepth = 2;
    let inMath = false;
    const parts: string[] = [];
    let partStart = i;
    let closed = false;

    while (i < input.length) {
      const ch = input[i];
      if (ch === '\\' && i + 1 < input.length) {
        i += 2;
        continue;
      }
      if (ch === '$') {
        inMath = !inMath;
        i += 1;
        continue;
      }
      if (ch === '{') {
        braceDepth += 1;
        i += 1;
        continue;
      }
      if (ch === '}') {
        if (braceDepth === 2 && input[i + 1] === '}') {
          parts.push(input.slice(partStart, i));
          i += 2;
          closed = true;
          break;
        }
        braceDepth = Math.max(2, braceDepth - 1);
        i += 1;
        continue;
      }
      if (ch === '|' && braceDepth === 2 && !inMath) {
        parts.push(input.slice(partStart, i));
        partStart = i + 1;
      }
      i += 1;
    }

    if (!closed) {
      segments.push({ kind: 'text', value: input.slice(start) });
      break;
    }

    if (kind === 'tip') {
      const term = (parts[0] ?? '').trim();
      const body = (parts[1] ?? '').trim();
      const refLessonId = parts[2]?.trim() || undefined;
      segments.push({ kind: 'tip', term, body, refLessonId });
    } else {
      const widgetId = (parts[0] ?? '').trim();
      const rawSpec = (parts[1] ?? '').trim();
      const label = (parts.slice(2).join('|') || rawSpec).trim();
      segments.push({
        kind: 'param',
        widgetId,
        params: parseParamSpec(rawSpec),
        label,
      });
    }

    cursor = i;
  }

  return segments;
}

function replaceInlineDirectives(
  text: string,
  handlers: {
    onTip: (seg: Extract<HandoutInlineSegment, { kind: 'tip' }>) => string;
    onParam: (seg: Extract<HandoutInlineSegment, { kind: 'param' }>) => string;
  },
): string {
  return tokenizeInteractiveInline(text)
    .map((seg) => {
      if (seg.kind === 'text') return seg.value;
      if (seg.kind === 'tip') return handlers.onTip(seg);
      return handlers.onParam(seg);
    })
    .join('');
}

export function defaultNormalizeHandoutMediaHref(href: string, lessonId: string): string {
  const trimmed = href.trim();
  if (trimmed.startsWith('../media/processed/')) {
    const filename = trimmed.slice('../media/processed/'.length);
    return `/course-runtime/lessons/${lessonId}/media/${filename}`;
  }
  if (trimmed.startsWith('./media/')) {
    const filename = trimmed.slice('./media/'.length);
    return `/course-runtime/lessons/${lessonId}/media/${filename}`;
  }
  return trimmed;
}

export function cleanCompatHandoutMarkdown(rawMarkdown: string, lessonId?: string): string {
  const step1 = normalizeRawLatexCompatForHtml(rawMarkdown, lessonId)
    .replace(PANDOC_IMAGE_ATTR_RE, '$1')
    .replace(CENTER_CAPTION_HTML_RE, '*$1*');
  const step2 = escapeTableMathPipesForGfm(step1);
  return normalizeDisplayMathBlocks(step2).trim();
}

export function parseDirectiveAttributes(attrString = ''): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRe = /([A-Za-z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s}]+))/gu;
  let match: RegExpExecArray | null;
  while ((match = attrRe.exec(attrString)) !== null) {
    attrs[match[1]] = match[2] ?? match[3] ?? match[4] ?? '';
  }
  return attrs;
}

function parseParamSpec(rawSpec: string): Record<string, number> {
  const result: Record<string, number> = {};
  for (const part of rawSpec.split(/[,;&\s]+/u)) {
    const eq = part.indexOf('=');
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim();
    const val = Number(part.slice(eq + 1).trim());
    if (key && Number.isFinite(val)) {
      result[key] = val;
    }
  }
  return result;
}

function parseNumberList(raw?: string): number[] | undefined {
  if (!raw) return undefined;
  const nums = raw
    .split(/[\s,]+/u)
    .map((item) => Number(item.trim()))
    .filter((num) => Number.isFinite(num));
  return nums.length > 0 ? nums : undefined;
}

function parseTableRow(line: string): string[] {
  return parsePipeTableRow(line);
}

export function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/u.test(trimmed);
}

export function isPipeTableStartAt(lines: readonly string[], index: number): boolean {
  if (index < 0 || index + 1 >= lines.length) return false;
  const header = lines[index]?.trim() ?? '';
  const separator = lines[index + 1] ?? '';
  return header.includes('|') && isTableSeparatorLine(separator);
}

export function parsePdfTableColsComment(line: string): number[] | undefined {
  const match = PDF_TABLE_COLS_COMMENT_RE.exec(line);
  if (!match?.[1]) return undefined;
  const values = match[1]
    .split(/[,\s]+/u)
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => Number(part))
    .filter((num) => Number.isFinite(num));
  if (values.length === 0 || values.some((num) => num <= 0)) return undefined;
  return values;
}

export function extractStandaloneTableCaption(rawLine: string): string | null {
  const trimmed = rawLine.trim();
  if (!trimmed || trimmed.includes('\n') || trimmed.length > 500) return null;
  if (/[：:]$/u.test(trimmed)) return null;

  const pandocMatch = /^Table:\s*(.+)$/iu.exec(trimmed);
  if (pandocMatch?.[1]?.trim()) {
    return pandocMatch[1].trim().replace(/[。.]$/u, '').trim() || null;
  }

  let unwrapped = trimmed;
  let wasStyled = false;
  if (
    unwrapped.startsWith('**') &&
    unwrapped.endsWith('**') &&
    unwrapped.length > 4 &&
    !unwrapped.slice(2, -2).includes('**')
  ) {
    unwrapped = unwrapped.slice(2, -2).trim();
    wasStyled = true;
  } else if (
    unwrapped.startsWith('*') &&
    !unwrapped.startsWith('**') &&
    unwrapped.endsWith('*') &&
    !unwrapped.endsWith('**') &&
    unwrapped.length > 2
  ) {
    unwrapped = unwrapped.slice(1, -1).trim();
    wasStyled = true;
  } else {
    const boldPrefix = /^\*\*(表\s*(?:ext-)?[0-9０-９]+(?:-[0-9０-９]+)*)\*\*[\s\u3000]+(.+)$/u.exec(unwrapped);
    if (boldPrefix) {
      unwrapped = `${boldPrefix[1]!.trim()} ${boldPrefix[2]!.trim()}`;
      wasStyled = true;
    }
  }

  const m = /^(表\s*(?:ext-)?[0-9０-９]+(?:-[0-9０-９]+)*)(?:([.．、])[\s\u3000]*|[\s\u3000]+)(.+)$/u.exec(unwrapped);
  if (!m) return null;

  const label = m[1]!.replace(/\s+/gu, ' ').trim();
  const punct = m[2] ?? '';
  const title = m[3]!.trim();
  if (!title) return null;

  if (!wasStyled && !punct) {
    if (!/-/.test(label)) return null;
    if (/^(?:汇总|给出|展示|显示|列出|说明|揭示|反映|对比了|记录了|体现了)/u.test(title)) {
      return null;
    }
  }

  const cleanTitle = title.replace(/[。.]$/u, '').trim();
  if (!cleanTitle) return null;
  return punct ? `${label}${punct} ${cleanTitle}` : `${label} ${cleanTitle}`;
}

function isStandaloneLineBoundary(lines: readonly string[], index: number): boolean {
  const nextIndex = index + 1;
  if (nextIndex >= lines.length) return true;
  const nextTrim = lines[nextIndex]?.trim() ?? '';
  if (!nextTrim) return true;
  return (
    nextTrim.startsWith('#') ||
    nextTrim.startsWith('```') ||
    nextTrim.startsWith(':::') ||
    nextTrim.startsWith('$$') ||
    nextTrim.startsWith('>') ||
    nextTrim.startsWith('<!--') ||
    /^(-{3,}|\*{3,}|_{3,})$/u.test(nextTrim) ||
    /^!\[([^\]]*)\]\(([^)]+)\)\s*$/u.test(nextTrim) ||
    isPipeTableStartAt(lines, nextIndex)
  );
}

function findBelowTableCaption(
  lines: readonly string[],
  startIndex: number,
): { caption: string; nextIndex: number } | null {
  let look = startIndex;
  while (look < lines.length) {
    const t = lines[look]?.trim() ?? '';
    if (!t) {
      look += 1;
      continue;
    }
    if (t.startsWith('<!--')) {
      if (
        /^\s*<!--\s*step-sync:/u.test(t) ||
        EDITION_COMMENT_RE.test(t) ||
        SUBTITLE_COMMENT_RE.test(t) ||
        LIVE_DIAGRAM_COMMENT_RE.test(t)
      ) {
        return null;
      }
      if (t.includes('-->')) {
        look += 1;
        continue;
      }
      while (look < lines.length && !(lines[look]?.includes('-->') ?? false)) {
        look += 1;
      }
      look += 1;
      continue;
    }
    break;
  }
  if (look >= lines.length) return null;
  const belowCap = extractStandaloneTableCaption(lines[look]!);
  if (!belowCap) return null;
  if (!isStandaloneLineBoundary(lines, look)) return null;
  return { caption: belowCap, nextIndex: look + 1 };
}

function normalizeTableRowCells(row: string[], expectedCols: number): string[] {
  if (row.length === expectedCols) return row;
  if (row.length < expectedCols) {
    const padded = [...row];
    while (padded.length < expectedCols) padded.push('');
    return padded;
  }
  if (row.slice(expectedCols).every((cell) => cell === '')) {
    return row.slice(0, expectedCols);
  }
  return row;
}

function latexMathToReadableUnicode(expr: string): string {
  return expr
    .replace(/\^\s*\\circ/gu, '°')
    .replace(/\\circ/gu, '°')
    .replace(/\\text\{([^{}]*)\}/gu, '$1')
    .replace(/\\mathrm\{([^{}]*)\}/gu, '$1')
    .replace(/\\operatorname\{([^{}]*)\}/gu, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/gu, '$1/$2')
    .replace(/\\le(?![A-Za-z])/gu, '≤')
    .replace(/\\ge(?![A-Za-z])/gu, '≥')
    .replace(/\\ne(?![A-Za-z])/gu, '≠')
    .replace(/\\approx(?![A-Za-z])/gu, '≈')
    .replace(/\\sim(?![A-Za-z])/gu, '~')
    .replace(/\\times(?![A-Za-z])/gu, '×')
    .replace(/\\cdot(?![A-Za-z])/gu, '·')
    .replace(/\\pm(?![A-Za-z])/gu, '±')
    .replace(/\\infty(?![A-Za-z])/gu, '∞')
    .replace(/\\rightarrow|\\to(?![A-Za-z])/gu, '→')
    .replace(/\\theta(?![A-Za-z])/gu, 'θ')
    .replace(/\\omega(?![A-Za-z])/gu, 'ω')
    .replace(/\\varphi|\\phi(?![A-Za-z])/gu, 'φ')
    .replace(/\\sigma(?![A-Za-z])/gu, 'σ')
    .replace(/\\zeta(?![A-Za-z])/gu, 'ζ')
    .replace(/\\gamma(?![A-Za-z])/gu, 'γ')
    .replace(/\\tau(?![A-Za-z])/gu, 'τ')
    .replace(/\\Delta(?![A-Za-z])/gu, 'Δ')
    .replace(/\\Phi(?![A-Za-z])/gu, 'Φ')
    .replace(/\\Theta(?![A-Za-z])/gu, 'Θ')
    .replace(/\\%/gu, '%')
    .replace(/\\[,;:! ]/gu, ' ')
    .replace(/\\([A-Za-z]+)/gu, '$1')
    .replace(/[{}]/gu, '')
    .replace(/_([A-Za-z0-9])/gu, '$1');
}

function stripMarkdownForSearch(text: string): string {
  const withoutDirectives = replaceInlineDirectives(text, {
    onTip: (seg) => seg.term,
    onParam: (seg) => seg.label,
  });
  return withoutDirectives
    .replace(STEP_SYNC_COMMENT_RE, '')
    .replace(EDITION_COMMENT_RE, '')
    .replace(SUBTITLE_COMMENT_RE, '')
    .replace(/<!--[\s\S]*?-->/gu, ' ')
    .replace(/<br\s*\/?>/giu, ' ')
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/^\s*[-*_]{3,}\s*$/gmu, ' ')
    .replace(/^\s*\|?[\s:|-]+\|[\s:|-]*$/gmu, ' ')
    .replace(/^\s*[-*+]\s+/gmu, ' ')
    .replace(/^\s*>+\s?/gmu, ' ')
    .replace(/\$\$[\s\S]*?\$\$/gu, ' ')
    .replace(/\$([^$\n]+)\$/gu, (_match, expr: string) => latexMathToReadableUnicode(expr))
    .replace(/!\[([^\]]*)\]\([^)]+\)/gu, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, '$1')
    .replace(/-{2,}/gu, ' ')
    .replace(/[#*_~|]+/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim();
}

function parsePrintFiguresAttr(raw?: string): Array<{ src: string; caption: string }> | undefined {
  if (!raw) return undefined;
  const figures: Array<{ src: string; caption: string }> = [];
  for (const item of raw.split(';')) {
    const trimmed = item.trim();
    if (!trimmed) continue;
    const pipeIdx = trimmed.indexOf('|');
    if (pipeIdx <= 0) continue;
    const src = trimmed.slice(0, pipeIdx).trim();
    const caption = trimmed.slice(pipeIdx + 1).trim();
    if (src && caption) {
      figures.push({ src, caption });
    }
  }
  return figures.length > 0 ? figures : undefined;
}

function parseStructuredListOrKv(bodyLines: string[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const line of bodyLines) {
    const idx = line.indexOf(':');
    if (idx > 0) {
      const k = line.slice(0, idx).trim();
      const v = line.slice(idx + 1).trim();
      if (/^[A-Za-z0-9_-]+$/u.test(k)) {
        map[k] = v;
      }
    }
  }
  return map;
}

function buildFenceBlock(
  kind: string,
  attrs: Record<string, string>,
  bodyLines: string[],
  blockId: string,
  stepIds: string[],
): InteractiveHandoutBlock {
  const body = bodyLines.join('\n').trim();

  if (kind === 'lab') {
    const presets: Array<{ label: string; params: Record<string, number>; note?: string }> = [];
    for (const line of bodyLines) {
      const m = /^preset\s*:\s*([^|]+)\|([^|\n]+)(?:\|(.+))?$/iu.exec(line.trim());
      if (m) {
        presets.push({
          label: m[1].trim(),
          params: parseParamSpec(m[2]),
          note: m[3]?.trim(),
        });
      }
    }
    const kv = parseStructuredListOrKv(bodyLines);
    const gainRangeNums = parseNumberList(attrs.gainRange ?? kv.gainRange);
    const gainRange: [number, number, number] | undefined =
      gainRangeNums && gainRangeNums.length >= 3
        ? [gainRangeNums[0], gainRangeNums[1], gainRangeNums[2]]
        : undefined;
    const settlingBandNum = Number(attrs.settlingBand ?? kv.settlingBand);
    const settlingBandRatio =
      Number.isFinite(settlingBandNum) && settlingBandNum > 0 && settlingBandNum < 0.5
        ? settlingBandNum
        : undefined;
    const timeHorizonNum = Number(attrs.timeHorizon ?? kv.timeHorizon);
    const timeHorizonSec =
      Number.isFinite(timeHorizonNum) && timeHorizonNum > 0 ? timeHorizonNum : undefined;
    const rawShowNyquist = String(attrs.showNyquist ?? kv.showNyquist ?? '').trim().toLowerCase();
    const showNyquist = rawShowNyquist === 'true' ? true : undefined;
    const rawControllerKind = String(attrs.controllerKind ?? kv.controllerKind ?? '').trim().toLowerCase();
    const controllerKind =
      rawControllerKind === 'pid' || rawControllerKind === 'lead' || rawControllerKind === 'lag'
        ? rawControllerKind
        : undefined;
    const feasibleNums = parseNumberList(attrs.feasibleRegion ?? kv.feasibleRegion);
    const feasibleRegion =
      feasibleNums && feasibleNums.length >= 4
        ? {
            maxOvershootPercent: feasibleNums[0],
            maxSettlingTimeSec: feasibleNums[1],
            minZeta: feasibleNums[2],
            minSigma: feasibleNums[3],
          }
        : undefined;

    return {
      id: blockId,
      type: 'lab',
      widgetId: attrs.id || blockId,
      scene: attrs.scene || kv.scene || 'root_locus_lab',
      title: attrs.title || kv.title || '交互仿真实验室',
      caption: attrs.caption || kv.caption,
      initialParams: parseParamSpec(attrs.params || kv.params || ''),
      plantNumerator: parseNumberList(attrs.plantNum ?? kv.plantNum),
      plantDenominator: parseNumberList(attrs.plantDen ?? kv.plantDen),
      gainRange,
      settlingBandRatio,
      timeHorizonSec,
      showNyquist,
      controllerKind,
      feasibleRegion,
      presets,
      printFigures: parsePrintFiguresAttr(attrs.printFigures ?? kv.printFigures),
      stepIds,
    };
  }

  if (kind === 'diagram') {
    const kv = parseStructuredListOrKv(bodyLines);
    return {
      id: blockId,
      type: 'diagram',
      diagramRef: attrs.ref || attrs.id || kv.ref || blockId,
      title: attrs.title || kv.title,
      caption: attrs.caption || kv.caption || body.trim() || undefined,
      stepIds,
    };
  }

  if (kind === 'compare-loop') {
    const kv = parseStructuredListOrKv(bodyLines);
    return {
      id: blockId,
      type: 'compare-loop',
      widgetId: attrs.id || blockId,
      title: attrs.title || kv.title || '开环 vs 闭环实时对比台',
      caption: attrs.caption || kv.caption,
      plantNumerator: parseNumberList(attrs.plantNum ?? kv.plantNum) ?? [1],
      plantDenominator: parseNumberList(attrs.plantDen ?? kv.plantDen) ?? [1, 4, 0],
      initialGain: Number(attrs.initialGain ?? kv.initialGain ?? 1) || 1,
      minGain: Number(attrs.minGain ?? kv.minGain ?? 0.5) || 0.5,
      maxGain: Number(attrs.maxGain ?? kv.maxGain ?? 12) || 12,
      gainStep: Number(attrs.gainStep ?? kv.gainStep ?? 0.5) || 0.5,
      printFigures: parsePrintFiguresAttr(attrs.printFigures ?? kv.printFigures),
      stepIds,
    };
  }

  if (kind === 'derivation') {
    const steps: Array<{ label: string; formula: string; note?: string }> = [];
    for (const line of bodyLines) {
      const m = /^step\s*:\s*([^|]+)\|([^|\n]+)(?:\|(.+))?$/iu.exec(line.trim());
      if (m) {
        steps.push({
          label: m[1].trim(),
          formula: m[2].trim(),
          note: m[3]?.trim(),
        });
      }
    }
    return {
      id: blockId,
      type: 'derivation',
      widgetId: attrs.id || blockId,
      title: attrs.title || '分步公式推演',
      steps,
      stepIds,
    };
  }

  if (kind === 'deepdive') {
    return {
      id: blockId,
      type: 'deepdive',
      blockKey: attrs.id || blockId,
      title: attrs.title || '深入推导与代码验证',
      summary: attrs.summary,
      markdown: body,
      stepIds,
    };
  }

  if (kind === 'quickcheck') {
    const kv = parseStructuredListOrKv(bodyLines);
    const options: Array<{ value: string; label: string }> = [];
    for (const line of bodyLines) {
      const m = /^option\s*:\s*([A-Za-z0-9_-]+)\s*\|\s*(.+)$/iu.exec(line.trim());
      if (m) {
        options.push({ value: m[1].trim(), label: m[2].trim() });
      }
    }
    return {
      id: blockId,
      type: 'quickcheck',
      cardId: attrs.id || blockId,
      title: attrs.title || kv.title,
      prompt: kv.prompt || '',
      options,
      referenceAnswer: kv.answer || attrs.answer || '',
      explanation: kv.explanation || '',
      relatedStepId: attrs.step || kv.step || stepIds[0],
      stepIds,
    };
  }

  if (kind === 'symbols') {
    const items: HandoutSymbolItem[] = [];
    for (const line of bodyLines) {
      const parts = splitPipeOutsideMath(line).map((item) => item.trim());
      if (parts.length >= 2 && parts[0]) {
        items.push({
          symbol: parts[0],
          meaning: parts[1],
          unit: parts[2] || undefined,
        });
      }
    }
    return {
      id: blockId,
      type: 'symbols',
      title: attrs.title || '本讲核心符号速查',
      items,
      stepIds,
    };
  }

  const rawTone = (attrs.tone || 'insight').toLowerCase();
  const tone: 'insight' | 'boundary' | 'hook' | 'tip' =
    rawTone === 'boundary' || rawTone === 'hook' || rawTone === 'tip' ? rawTone : 'insight';

  return {
    id: blockId,
    type: 'callout',
    tone,
    title: attrs.title || '核心洞见',
    markdown: body,
    stepIds,
  };
}

export function parseInteractiveHandoutMarkdown(input: ParseInteractiveHandoutInput): InteractiveHandoutDocument {
  const { lessonId, stepMetadata, normalizeMediaHref = defaultNormalizeHandoutMediaHref } = input;
  const lessonMeta = getHandoutLessonMeta(lessonId);
  const volumeMeta = lessonMeta ? getHandoutVolumeMeta(lessonMeta.volumeId) : null;
  const webMarkdown = preprocessHandoutForWeb(input.markdown);

  const editionMatch = EDITION_COMMENT_RE.exec(webMarkdown);
  const hasInteractiveDirective =
    editionMatch !== null ||
    /\{\{(tip|param)\|/u.test(webMarkdown) ||
    /^:::(lab|compare-loop|derivation|deepdive|quickcheck|callout|symbols)/mu.test(webMarkdown);
  const edition: InteractiveHandoutEdition =
    editionMatch?.[1] === 'compat'
      ? 'compat'
      : hasInteractiveDirective
        ? 'interactive'
        : 'compat';

  const subtitleMatch = SUBTITLE_COMMENT_RE.exec(webMarkdown);
  const cleanedMarkdown = cleanCompatHandoutMarkdown(webMarkdown, lessonId);
  const lines = cleanedMarkdown.split(/\r?\n/u);

  let documentTitle = lessonMeta?.defaultTitle ?? `单元 ${lessonId}`;
  let currentStepIds: string[] = [];
  let sectionOrder = 0;
  let blockCounter = 0;
  let lastH2Anchor: string | undefined;

  const sections: InteractiveHandoutSection[] = [];
  let currentSection: InteractiveHandoutSection | null = null;
  const introParagraphs: string[] = [];
  let pendingTableCols: number[] | undefined;

  const ensureCurrentSection = (): InteractiveHandoutSection => {
    if (currentSection) return currentSection;
    sectionOrder += 1;
    const anchorId = `h${sectionOrder}-intro`;
    currentSection = {
      anchorId,
      order: sectionOrder,
      level: 2,
      title: '导言',
      stepIds: [...currentStepIds],
      stepRefs: currentStepIds.map((id) => ({
        stepId: id,
        stepTitle: stepMetadata?.get(id)?.title,
        bopppsStage: stepMetadata?.get(id)?.bopppsStage,
      })),
      blocks: [],
      plainText: '',
    };
    sections.push(currentSection);
    return currentSection;
  };

  const pushBlock = (block: InteractiveHandoutBlock) => {
    const target = ensureCurrentSection();
    target.blocks.push(block);
    for (const sid of block.stepIds) {
      if (!target.stepIds.includes(sid)) {
        target.stepIds.push(sid);
        target.stepRefs.push({
          stepId: sid,
          stepTitle: stepMetadata?.get(sid)?.title,
          bopppsStage: stepMetadata?.get(sid)?.bopppsStage,
        });
      }
    }
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    if (EDITION_COMMENT_RE.test(trimmed) || SUBTITLE_COMMENT_RE.test(trimmed)) {
      i += 1;
      continue;
    }

    const pdfColsMatch = parsePdfTableColsComment(line);
    if (pdfColsMatch) {
      pendingTableCols = pdfColsMatch;
      i += 1;
      continue;
    }

    const syncMatch = /^\s*<!--\s*step-sync:\s*([^>]+?)\s*-->\s*$/u.exec(line);
    if (syncMatch) {
      pendingTableCols = undefined;
      currentStepIds = syncMatch[1]
        .split(/[\s,]+/u)
        .map((s) => s.trim())
        .filter(Boolean);
      if (currentSection && currentSection.blocks.length === 0) {
        currentSection.stepIds = [...currentStepIds];
        currentSection.stepRefs = currentStepIds.map((id) => ({
          stepId: id,
          stepTitle: stepMetadata?.get(id)?.title,
          bopppsStage: stepMetadata?.get(id)?.bopppsStage,
        }));
      }
      i += 1;
      continue;
    }

    // Skip any other single-line or multi-line HTML comments so they never leak into paragraphs
    if (trimmed.startsWith('<!--')) {
      if (trimmed.includes('-->')) {
        i += 1;
        continue;
      }
      i += 1;
      while (i < lines.length && !lines[i].includes('-->')) {
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      continue;
    }

    // Fenced interactive directive block :::kind{...}
    const fenceOpen = FENCE_OPEN_RE.exec(trimmed);
    if (fenceOpen) {
      pendingTableCols = undefined;
      const kind = fenceOpen[1];
      const attrs = parseDirectiveAttributes(fenceOpen[2] ?? '');
      const bodyLines: string[] = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== ':::') {
        bodyLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim() === ':::') {
        i += 1;
      }
      blockCounter += 1;
      const stepList = attrs.steps
        ? attrs.steps.split(/[\s,]+/u).map((s) => s.trim()).filter(Boolean)
        : currentStepIds;
      const block = buildFenceBlock(kind, attrs, bodyLines, `${lessonId}-blk-${blockCounter}`, stepList);
      pushBlock(block);
      continue;
    }

    // H1 document title
    const h1Match = /^#\s+(.+)$/u.exec(trimmed);
    if (h1Match) {
      pendingTableCols = undefined;
      documentTitle = h1Match[1].trim();
      i += 1;
      continue;
    }

    // H2 / H3 sections synchronized with handoutHeadingIdByLine anchor numbering
    const h23Match = /^(#{2,3})\s+(.+)$/u.exec(trimmed);
    if (h23Match) {
      pendingTableCols = undefined;
      const level = h23Match[1].length as 2 | 3;
      const title = h23Match[2].trim();
      sectionOrder += 1;
      const anchorId = `h${sectionOrder}-${slugifyHandoutHeading(title)}`;
      if (level === 2) {
        lastH2Anchor = anchorId;
      }
      const stepIdsCopy = [...currentStepIds];
      currentSection = {
        anchorId,
        order: sectionOrder,
        level,
        title,
        parentAnchorId: level === 3 ? lastH2Anchor : undefined,
        stepIds: stepIdsCopy,
        stepRefs: stepIdsCopy.map((id) => ({
          stepId: id,
          stepTitle: stepMetadata?.get(id)?.title,
          bopppsStage: stepMetadata?.get(id)?.bopppsStage,
        })),
        blocks: [],
        plainText: '',
      };
      sections.push(currentSection);
      i += 1;
      continue;
    }

    // H4 minor subheading
    const h4Match = /^####\s+(.+)$/u.exec(trimmed);
    if (h4Match) {
      pendingTableCols = undefined;
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'heading',
        level: 4,
        title: h4Match[1].trim(),
        stepIds: [...currentStepIds],
      });
      i += 1;
      continue;
    }

    // Horizontal rule
    if (/^(-{3,}|\*{3,}|_{3,})$/u.test(trimmed)) {
      pendingTableCols = undefined;
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'hr',
        stepIds: [...currentStepIds],
      });
      i += 1;
      continue;
    }

    // Code fence ```
    if (trimmed.startsWith('```')) {
      pendingTableCols = undefined;
      const lang = trimmed.slice(3).trim() || 'text';
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('```')) {
        i += 1;
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'code',
        language: lang,
        code: codeLines.join('\n'),
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Display math block $$ ... $$
    if (trimmed.startsWith('$$')) {
      pendingTableCols = undefined;
      const mathLines = [line];
      const closedOnSameLine = trimmed.length > 2 && trimmed.endsWith('$$');
      i += 1;
      if (!closedOnSameLine) {
        while (i < lines.length) {
          mathLines.push(lines[i]);
          if (lines[i].trim().endsWith('$$')) {
            i += 1;
            break;
          }
          i += 1;
        }
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'paragraph',
        markdown: mathLines.join('\n'),
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Image ![alt](src) + optional *caption* line next
    const imgMatch = /^!\[([^\]]*)\]\(([^)]+)\)\s*$/u.exec(trimmed);
    if (imgMatch) {
      pendingTableCols = undefined;
      const alt = imgMatch[1].trim();
      const src = normalizeMediaHref(imgMatch[2].trim(), lessonId);
      let caption: string | undefined;
      if (i + 1 < lines.length) {
        const nextTrim = lines[i + 1].trim();
        const italicCaption = /^\*([^*]+)\*$/u.exec(nextTrim);
        if (italicCaption && /^(图|Figure|Fig)/iu.test(italicCaption[1].trim())) {
          caption = italicCaption[1].trim();
          i += 1;
        }
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'figure',
        src,
        alt,
        caption,
        stepIds: [...currentStepIds],
      });
      i += 1;
      continue;
    }

    // Markdown table
    if (isPipeTableStartAt(lines, i)) {
      const headers = parseTableRow(trimmed);
      const alignments = parsePipeTableAlignments(lines[i + 1]!, headers.length);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length) {
        const rowTrim = lines[i].trim();
        if (!rowTrim) break;
        if (rowTrim.startsWith('<!--') && rowTrim.includes('-->')) {
          i += 1;
          continue;
        }
        if (!rowTrim.includes('|')) break;
        rows.push(normalizeTableRowCells(parseTableRow(lines[i]!), headers.length));
        i += 1;
      }

      const colWidths =
        pendingTableCols && pendingTableCols.length === headers.length ? pendingTableCols : undefined;
      pendingTableCols = undefined;

      let caption: string | undefined;
      if (currentSection && currentSection.blocks.length > 0) {
        const lastBlk = currentSection.blocks[currentSection.blocks.length - 1]!;
        if (lastBlk.type === 'paragraph' && !lastBlk.markdown.includes('\n')) {
          const aboveCap = extractStandaloneTableCaption(lastBlk.markdown);
          if (aboveCap) {
            currentSection.blocks.pop();
            caption = aboveCap;
          }
        }
      }
      if (!caption) {
        const belowMatch = findBelowTableCaption(lines, i);
        if (belowMatch) {
          caption = belowMatch.caption;
          i = belowMatch.nextIndex;
        }
      }

      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'table',
        headers,
        rows,
        ...(alignments.some((a) => a !== 'left') ? { alignments } : {}),
        ...(colWidths ? { colWidths } : {}),
        ...(caption ? { caption } : {}),
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
      pendingTableCols = undefined;
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/u, ''));
        i += 1;
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'blockquote',
        markdown: quoteLines.join('\n'),
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Unordered / Ordered list
    const listMatch = /^([-*+]|\d+\.)\s+(.+)$/u.exec(trimmed);
    if (listMatch) {
      pendingTableCols = undefined;
      const ordered = /\d+\./u.test(listMatch[1]);
      const startNum = ordered ? Number.parseInt(listMatch[1], 10) : 1;
      const items: string[] = [];
      while (i < lines.length) {
        const cur = lines[i].trim();
        const m = ordered ? /^\d+\.\s+(.+)$/u.exec(cur) : /^[-*+]\s+(.+)$/u.exec(cur);
        if (!m) break;
        items.push(m[1].trim());
        i += 1;
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'list',
        ordered,
        ...(ordered && Number.isFinite(startNum) && startNum > 1 ? { start: startNum } : {}),
        items,
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Standard paragraph
    const paraLines: string[] = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i];
      const nextTrim = next.trim();
      if (
        !nextTrim ||
        nextTrim.startsWith('#') ||
        nextTrim.startsWith('```') ||
        nextTrim.startsWith(':::') ||
        nextTrim.startsWith('$$') ||
        nextTrim.startsWith('>') ||
        nextTrim.startsWith('<!--') ||
        /^([-*+]|\d+\.)\s+/u.test(nextTrim) ||
        /^(-{3,}|\*{3,}|_{3,})$/u.test(nextTrim) ||
        /^!\[([^\]]*)\]\(([^)]+)\)\s*$/u.test(nextTrim) ||
        isPipeTableStartAt(lines, i)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    const paraText = paraLines.join('\n').trim();
    if (!paraText.includes('\n') && !extractStandaloneTableCaption(paraText)) {
      pendingTableCols = undefined;
    } else if (paraText.includes('\n')) {
      pendingTableCols = undefined;
    }
    if (!currentSection && introParagraphs.length < 3) {
      introParagraphs.push(stripMarkdownForSearch(paraText));
    }
    blockCounter += 1;
    pushBlock({
      id: `${lessonId}-blk-${blockCounter}`,
      type: 'paragraph',
      markdown: paraText,
      stepIds: [...currentStepIds],
    });
  }

  const stepMap: Record<string, { anchorId: string; sectionTitle: string }> = {};
  const symbols: HandoutSymbolItem[] = [];
  let labCount = 0;
  let quickCheckCount = 0;
  let deepDiveCount = 0;
  let displayEquationCount = 0;

  const assignBlockNumbers = (rawText: string): string => {
    const numbered = numberDisplayEquationsInMarkdown(rawText, lessonId, displayEquationCount + 1);
    displayEquationCount += numbered.equationCount;
    return numbered.markdown;
  };

  const tipCount = tokenizeInteractiveInline(webMarkdown).filter((seg) => seg.kind === 'tip').length;

  let totalChars = 0;
  for (const section of sections) {
    const parts: string[] = [section.title];
    for (const blk of section.blocks) {
      if (blk.type === 'paragraph' || blk.type === 'blockquote') {
        blk.markdown = assignBlockNumbers(blk.markdown);
        parts.push(stripMarkdownForSearch(blk.markdown));
      } else if (blk.type === 'list') {
        blk.items = blk.items.map((item) => assignBlockNumbers(item));
        parts.push(blk.items.map(stripMarkdownForSearch).join(' '));
      } else if (blk.type === 'heading') {
        parts.push(blk.title);
      } else if (blk.type === 'lab' || blk.type === 'compare-loop') {
        labCount += 1;
        parts.push(blk.title);
      } else if (blk.type === 'diagram') {
        parts.push([blk.title, blk.caption].filter(Boolean).join(' '));
      } else if (blk.type === 'derivation') {
        for (const step of blk.steps) {
          displayEquationCount += 1;
          if (!/\\tag\{/u.test(step.formula)) {
            step.equationNumber = `${lessonId}-${displayEquationCount}`;
          }
        }
        parts.push(blk.title);
      } else if (blk.type === 'quickcheck') {
        quickCheckCount += 1;
        parts.push(blk.prompt);
      } else if (blk.type === 'deepdive') {
        deepDiveCount += 1;
        blk.markdown = assignBlockNumbers(escapeTableMathPipesForGfm(blk.markdown));
        parts.push(blk.title, stripMarkdownForSearch(blk.markdown));
      } else if (blk.type === 'callout') {
        blk.markdown = assignBlockNumbers(blk.markdown);
        parts.push(blk.title, stripMarkdownForSearch(blk.markdown));
      } else if (blk.type === 'table') {
        const tableSearchText = [blk.caption, ...blk.headers, ...blk.rows.flat()]
          .filter((s): s is string => Boolean(s))
          .map(stripMarkdownForSearch)
          .filter(Boolean)
          .join(' ');
        if (tableSearchText) {
          parts.push(tableSearchText);
        }
      } else if (blk.type === 'symbols') {
        symbols.push(...blk.items);
        const symSearchText = [
          blk.title,
          ...blk.items.flatMap((it) => [it.symbol, it.meaning]),
        ]
          .filter(Boolean)
          .map(stripMarkdownForSearch)
          .filter(Boolean)
          .join(' ');
        if (symSearchText) {
          parts.push(symSearchText);
        }
      }
    }
    section.plainText = parts.filter(Boolean).join(' ');
    totalChars += section.plainText.length;

    for (const sid of section.stepIds) {
      if (!stepMap[sid]) {
        stepMap[sid] = { anchorId: section.anchorId, sectionTitle: section.title };
      }
    }
  }

  const firstPlain =
    introParagraphs.find((p) => p.length > 20) ||
    sections.find((s) => s.plainText.length > 20)?.plainText.slice(0, 140) ||
    lessonMeta?.defaultTitle ||
    '';

  const summary = firstPlain.length > 150 ? `${firstPlain.slice(0, 147)}...` : firstPlain;
  const estimatedMinutes = Math.max(8, Math.min(45, Math.round(totalChars / 320) + labCount * 2 + quickCheckCount));

  return {
    schemaVersion: 'interactive-handout.v1',
    lessonId,
    routeSegment: lessonMeta?.routeSegment ?? `unit-${lessonId}`,
    volumeId: lessonMeta?.volumeId ?? 'vol-1',
    volumeTitle: volumeMeta ? `${volumeMeta.volumeNumber} · ${volumeMeta.title}` : '课程讲义',
    title: documentTitle,
    subtitle: subtitleMatch?.[1]?.trim(),
    summary,
    edition,
    estimatedMinutes,
    charCount: totalChars,
    stepMap,
    sections,
    symbols,
    stats: {
      sectionCount: sections.length,
      labCount,
      quickCheckCount,
      tipCount,
      deepDiveCount,
      displayEquationCount,
    },
  };
}

function normalizePrintTablesAndComments(markdown: string, forLatexPdf: boolean): string {
  const lines = markdown.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;
  let pendingColsLine: string | null = null;
  let i = 0;

  const ensureBlankLine = () => {
    if (out.length > 0 && out[out.length - 1]!.trim() !== '') {
      out.push('');
    }
  };

  const flushPendingCols = () => {
    if (forLatexPdf && pendingColsLine) {
      out.push(pendingColsLine);
    }
    pendingColsLine = null;
  };

  const popTrailingStandaloneCaption = (): string | null => {
    let idx = out.length - 1;
    while (idx >= 0 && out[idx]!.trim() === '') idx -= 1;
    if (idx < 0) return null;
    const candidate = out[idx]!;
    const cap = extractStandaloneTableCaption(candidate);
    if (!cap) return null;
    out.splice(idx);
    while (out.length > 0 && out[out.length - 1]!.trim() === '') out.pop();
    return cap;
  };

  while (i < lines.length) {
    const line = lines[i]!;
    const trimmed = line.trim();

    if (/^\s*(```|~~~)/u.test(trimmed)) {
      flushPendingCols();
      inCode = !inCode;
      out.push(line);
      i += 1;
      continue;
    }
    if (inCode) {
      out.push(line);
      i += 1;
      continue;
    }

    if (PDF_TABLE_COLS_COMMENT_RE.test(line)) {
      pendingColsLine = forLatexPdf ? trimmed : null;
      i += 1;
      continue;
    }

    if (trimmed.startsWith('<!--') && !LIVE_DIAGRAM_COMMENT_RE.test(trimmed)) {
      if (!forLatexPdf) {
        if (trimmed.includes('-->')) {
          i += 1;
          continue;
        }
        i += 1;
        while (i < lines.length && !lines[i]!.includes('-->')) {
          i += 1;
        }
        if (i < lines.length) i += 1;
        continue;
      }
      flushPendingCols();
      out.push(line);
      i += 1;
      continue;
    }

    if (isPipeTableStartAt(lines, i)) {
      const tableLines: string[] = [line, lines[i + 1]!];
      i += 2;
      while (i < lines.length) {
        const rowTrim = lines[i]!.trim();
        if (!rowTrim) break;
        if (rowTrim.startsWith('<!--') && rowTrim.includes('-->')) {
          if (forLatexPdf) tableLines.push(lines[i]!);
          i += 1;
          continue;
        }
        if (!rowTrim.includes('|')) break;
        tableLines.push(lines[i]!);
        i += 1;
      }

      let caption = popTrailingStandaloneCaption();
      if (!caption) {
        const belowMatch = findBelowTableCaption(lines, i);
        if (belowMatch) {
          caption = belowMatch.caption;
          i = belowMatch.nextIndex;
        }
      }

      ensureBlankLine();
      if (caption) {
        if (forLatexPdf && pendingColsLine) {
          out.push(pendingColsLine);
        }
        out.push(`**${caption}**`, '');
      } else if (forLatexPdf && pendingColsLine) {
        out.push(pendingColsLine);
      }
      pendingColsLine = null;
      out.push(...tableLines, '');
      continue;
    }

    if (!trimmed) {
      out.push('');
      i += 1;
      continue;
    }

    if (!extractStandaloneTableCaption(line)) {
      flushPendingCols();
    }
    out.push(line);
    i += 1;
  }

  flushPendingCols();
  return out.join('\n').replace(/\n{3,}/gu, '\n\n').trim();
}

/**
 * Strip interactive-only handout directives cleanly for static Markdown/A4 Print/PDF export
 * without losing footnotes, derivations, display-equation structure, or figure clarity.
 */
export function stripInteractiveDirectivesForPrint(
  markdown: string,
  options?: { lessonId?: string; forLatexPdf?: boolean; stripAnswers?: boolean },
): string {
  const footnotes: Array<{ index: number; term: string; body: string }> = [];
  let cleaned = preprocessHandoutForPdf(markdown)
    .replace(EDITION_COMMENT_RE, '')
    .replace(SUBTITLE_COMMENT_RE, '')
    .replace(STEP_SYNC_COMMENT_RE, '');

  if (!options?.forLatexPdf) {
    cleaned = cleaned
      .replace(PANDOC_IMAGE_ATTR_RE, '$1')
      .replace(CENTER_CAPTION_HTML_RE, '*$1*');
  }

  cleaned = replaceInlineDirectives(cleaned, {
    onTip: (seg) => {
      const idx = footnotes.length + 1;
      footnotes.push({ index: idx, term: seg.term, body: seg.body });
      return `**${seg.term}** [${idx}]`;
    },
    onParam: (seg) => `**${seg.label}**`,
  });

  const outLines: string[] = [];
  const lines = cleaned.split(/\r?\n/u);
  let i = 0;
  let seq = 0;
  while (i < lines.length) {
    const trimmed = lines[i].trim();
    const fenceOpen = FENCE_OPEN_RE.exec(trimmed);
    if (!fenceOpen) {
      outLines.push(lines[i]);
      i += 1;
      continue;
    }

    const kind = fenceOpen[1];
    const attrs = parseDirectiveAttributes(fenceOpen[2] ?? '');
    const bodyLines: string[] = [];
    i += 1;
    while (i < lines.length && lines[i].trim() !== ':::') {
      bodyLines.push(lines[i]);
      i += 1;
    }
    if (i < lines.length && lines[i].trim() === ':::') {
      i += 1;
    }
    seq += 1;
    const block = buildFenceBlock(kind, attrs, bodyLines, `print-${seq}`, []);

    if (block.type === 'diagram') {
      const cap = block.caption || block.title || block.diagramRef;
      if (options?.forLatexPdf && options.lessonId) {
        const cleanCap = cap.replace(/^图\s*\d+(?:-\d+)+\s*/u, '');
        outLines.push('', `![${cleanCap}](../../../../runtime/lessons/${options.lessonId}/media/rendered/${block.diagramRef}.pdf)`, '');
      } else {
        outLines.push('', `<!-- LIVE_DIAGRAM:${block.diagramRef}|${(block.title ?? '').replace(/\|/g, ' ')}|${cap.replace(/\|/g, ' ')} -->`, '');
      }
    } else if (block.type === 'deepdive') {
      outLines.push('', `#### 拓展推导：${block.title}`, '');
      if (options?.stripAnswers && isAnswerBearingDeepDiveBlock(block)) {
        outLines.push('> *课堂防剧透保护中：习题参考解答将在教师揭晓或结课后开放打印。*', '');
      } else {
        outLines.push(block.markdown, '');
      }
    } else if (block.type === 'callout') {
      outLines.push('', `> **${block.title}**`, '');
      for (const l of block.markdown.split('\n')) {
        outLines.push(`> ${l}`);
      }
      outLines.push('');
    } else if (block.type === 'derivation') {
      outLines.push('', `**${block.title}**`, '');
      block.steps.forEach((s, idx) => {
        outLines.push(`${idx + 1}. **${s.label}**${s.note ? `：${s.note}` : ''}`, '', '$$', s.formula.trim(), '$$', '');
      });
    } else if (block.type === 'lab' || block.type === 'compare-loop') {
      if (block.printFigures && block.printFigures.length > 0) {
        outLines.push('');
        for (const fig of block.printFigures) {
          const caption = options?.forLatexPdf
            ? fig.caption.replace(/^图\s*\d+(?:-\d+)+\s*/u, '')
            : fig.caption;
          outLines.push(`![${caption}](${fig.src})`);
          if (!options?.forLatexPdf) {
            outLines.push(`*${fig.caption}*`);
          }
          outLines.push('');
        }
      } else {
        outLines.push('', `> **${block.title}**`);
        if (block.caption) outLines.push(`> ${block.caption}`);
        outLines.push('');
        if (block.type === 'lab' && block.presets.length > 0) {
          outLines.push('| 典型工况 | 参数 | 现象与判读 |', '|---|---|---|');
          for (const preset of block.presets) {
            const pText = Object.entries(preset.params)
              .map(([k, v]) => `$${k}=${v}$`)
              .join('，');
            outLines.push(`| ${preset.label} | ${pText} | ${preset.note ?? '—'} |`);
          }
          outLines.push('');
        }
      }
    } else if (block.type === 'quickcheck') {
      const cleanPrompt = block.prompt.replace(/^（课后选做巩固，不占课堂学时）\s*/u, '').trim();
      outLines.push('', `**概念自测：${cleanPrompt}**`, '');
      block.options.forEach((opt) => {
        outLines.push(`- **${opt.value}.** ${opt.label}`);
      });
      if (block.referenceAnswer && !options?.stripAnswers) {
        outLines.push('', `*参考答案：${block.referenceAnswer}${block.explanation ? ` —— ${block.explanation}` : ''}*`);
      }
      outLines.push('');
    } else if (block.type === 'symbols') {
      const hasUnits = block.items.some((item) => {
        const u = item.unit?.trim();
        return Boolean(u && u !== '-' && u !== '—');
      });
      if (hasUnits) {
        outLines.push('', `### ${block.title}`, '', '| 符号 | 含义 | 单位 |', '|---|---|---|');
      } else {
        outLines.push('', `### ${block.title}`, '', '| 符号 | 含义 |', '|---|---|');
      }
      block.items.forEach((item) => {
        const sym = ensureWrappedLatex(item.symbol);
        const meaning = escapeTableMathPipesForGfm(item.meaning);
        if (hasUnits) {
          const u = item.unit?.trim();
          const unit = u && u !== '-' && u !== '—' ? ensureWrappedLatex(u) : '—';
          outLines.push(`| ${sym} | ${meaning} | ${unit} |`);
        } else {
          outLines.push(`| ${sym} | ${meaning} |`);
        }
      });
      outLines.push('');
    }
  }

  if (footnotes.length > 0) {
    outLines.push('', '---', '', '#### 细节注释', '');
    for (const note of footnotes) {
      outLines.push(`${note.index}. **${note.term}**：${note.body}`);
    }
    outLines.push('');
  }

  let result = outLines.join('\n').replace(/\n{3,}/gu, '\n\n').trim();
  if (!options?.forLatexPdf) {
    result = normalizeRawLatexCompatForHtml(result, options?.lessonId);
  }
  result = normalizePrintTablesAndComments(result, Boolean(options?.forLatexPdf));
  result = escapeTableMathPipesForGfm(result);
  result = normalizeDisplayMathBlocks(result);
  if (!options?.forLatexPdf && options?.lessonId) {
    result = numberDisplayEquationsInMarkdown(result, options.lessonId).markdown;
  }
  result = normalizeTextbookProseForPrint(result);
  return result.trim();
}
