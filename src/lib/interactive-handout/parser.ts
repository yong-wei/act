import { slugifyHandoutHeading } from '../handout-heading-anchors';
import {
  ensureWrappedLatex,
  escapeTableMathPipesForGfm,
  normalizeDisplayMathBlocks,
  normalizeRawLatexCompatForHtml,
  numberDisplayEquationsInMarkdown,
  parsePipeTableRow,
  splitPipeOutsideMath,
} from './math-normalization';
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

function isTableSeparatorLine(line: string): boolean {
  const trimmed = line.trim();
  return /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/u.test(trimmed);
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
    .replace(/```[\s\S]*?```/gu, ' ')
    .replace(/`([^`]+)`/gu, '$1')
    .replace(/\$\$[\s\S]*?\$\$/gu, ' ')
    .replace(/\$([^$\n]+)\$/gu, (_match, expr: string) => latexMathToReadableUnicode(expr))
    .replace(/!\[([^\]]*)\]\([^)]+\)/gu, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/gu, '$1')
    .replace(/[#>*_~|-]+/gu, ' ')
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

  const editionMatch = EDITION_COMMENT_RE.exec(input.markdown);
  const hasInteractiveDirective =
    editionMatch !== null ||
    /\{\{(tip|param)\|/u.test(input.markdown) ||
    /^:::(lab|compare-loop|derivation|deepdive|quickcheck|callout|symbols)/mu.test(input.markdown);
  const edition: InteractiveHandoutEdition =
    editionMatch?.[1] === 'compat'
      ? 'compat'
      : hasInteractiveDirective
        ? 'interactive'
        : 'compat';

  const subtitleMatch = SUBTITLE_COMMENT_RE.exec(input.markdown);
  const cleanedMarkdown = cleanCompatHandoutMarkdown(input.markdown, lessonId);
  const lines = cleanedMarkdown.split(/\r?\n/u);

  let documentTitle = lessonMeta?.defaultTitle ?? `单元 ${lessonId}`;
  let currentStepIds: string[] = [];
  let sectionOrder = 0;
  let blockCounter = 0;
  let lastH2Anchor: string | undefined;

  const sections: InteractiveHandoutSection[] = [];
  let currentSection: InteractiveHandoutSection | null = null;
  const introParagraphs: string[] = [];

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

    const syncMatch = /^\s*<!--\s*step-sync:\s*([^>]+?)\s*-->\s*$/u.exec(line);
    if (syncMatch) {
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

    // Fenced interactive directive block :::kind{...}
    const fenceOpen = FENCE_OPEN_RE.exec(trimmed);
    if (fenceOpen) {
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
      documentTitle = h1Match[1].trim();
      i += 1;
      continue;
    }

    // H2 / H3 sections synchronized with handoutHeadingIdByLine anchor numbering
    const h23Match = /^(#{2,3})\s+(.+)$/u.exec(trimmed);
    if (h23Match) {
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
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorLine(lines[i + 1])) {
      const headers = parseTableRow(trimmed);
      i += 2;
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim().length > 0) {
        rows.push(parseTableRow(lines[i]));
        i += 1;
      }
      blockCounter += 1;
      pushBlock({
        id: `${lessonId}-blk-${blockCounter}`,
        type: 'table',
        headers,
        rows,
        stepIds: [...currentStepIds],
      });
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('>')) {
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
        /^!\[([^\]]*)\]\(([^)]+)\)\s*$/u.test(nextTrim)
      ) {
        break;
      }
      paraLines.push(next);
      i += 1;
    }
    const paraText = paraLines.join('\n').trim();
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

  const tipCount = tokenizeInteractiveInline(input.markdown).filter((seg) => seg.kind === 'tip').length;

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
      } else if (blk.type === 'symbols') {
        symbols.push(...blk.items);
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

/**
 * Strip interactive-only handout directives cleanly for static Markdown/A4 Print/PDF export
 * without losing footnotes, derivations, display-equation structure, or figure clarity.
 */
export function stripInteractiveDirectivesForPrint(
  markdown: string,
  options?: { lessonId?: string; forLatexPdf?: boolean },
): string {
  const footnotes: Array<{ index: number; term: string; body: string }> = [];
  let cleaned = markdown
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
      outLines.push(block.markdown, '');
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
      outLines.push('', `**随堂自测：${block.prompt}**`, '');
      block.options.forEach((opt) => {
        outLines.push(`- **${opt.value}.** ${opt.label}`);
      });
      if (block.referenceAnswer) {
        outLines.push('', `*参考答案：${block.referenceAnswer}${block.explanation ? ` —— ${block.explanation}` : ''}*`);
      }
      outLines.push('');
    } else if (block.type === 'symbols') {
      outLines.push('', `### ${block.title}`, '', '| 符号 | 含义 | 单位 |', '|---|---|---|');
      block.items.forEach((item) => {
        const sym = ensureWrappedLatex(item.symbol);
        const meaning = escapeTableMathPipesForGfm(item.meaning);
        const unit = item.unit && item.unit !== '-' ? ensureWrappedLatex(item.unit) : '—';
        outLines.push(`| ${sym} | ${meaning} | ${unit} |`);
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
  result = escapeTableMathPipesForGfm(result);
  result = normalizeDisplayMathBlocks(result);
  if (!options?.forLatexPdf && options?.lessonId) {
    result = numberDisplayEquationsInMarkdown(result, options.lessonId).markdown;
  }
  return result.trim();
}
