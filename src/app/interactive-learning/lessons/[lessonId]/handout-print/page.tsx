import { notFound } from 'next/navigation';

import 'katex/dist/katex.min.css';

import { RuntimeMarkdownContent } from '@/components/shared/runtime-markdown';
import { PlainMathMarkdownText } from '@/features/interactive/handout-reader/handout-inline-renderer';
import { LiveDiagramRenderer } from '@/features/interactive/live-diagrams/live-diagram-renderer';
import { loadLessonRuntimeEntry } from '@/lib/course-bundle';
import { buildLessonHandoutPdfAssetPath, resolveHandoutAssetUrl } from '@/lib/handout-pdf';
import { handoutHeadingIdByLine } from '@/lib/handout-heading-anchors';
import { precomputeDiagramWasmResults } from '@/lib/interactive-handout/diagrams/precompute-wasm';
import { stripInteractiveDirectivesForPrint } from '@/lib/interactive-handout/parser';
import { readReadableContentText } from '@/lib/runtime-content-path';
import { HandoutHashScroll } from './handout-hash-scroll';

type PrintChunk =
  | { kind: 'md'; content: string }
  | { kind: 'diagram'; ref: string; title: string; caption: string };

const LIVE_DIAGRAM_MARKER_RE = /<!--\s*LIVE_DIAGRAM:([^|\n]+)\|([^|\n]*)\|([^\n]*?)\s*-->/gu;

function splitPrintMarkdownWithDiagrams(markdown: string): { chunks: PrintChunk[]; diagramRefs: string[] } {
  const chunks: PrintChunk[] = [];
  const refs: string[] = [];
  let lastIndex = 0;
  for (const match of markdown.matchAll(LIVE_DIAGRAM_MARKER_RE)) {
    const start = match.index ?? 0;
    if (start > lastIndex) {
      const mdPart = markdown.slice(lastIndex, start).trim();
      if (mdPart) chunks.push({ kind: 'md', content: mdPart });
    }
    const ref = match[1]!.trim();
    refs.push(ref);
    chunks.push({
      kind: 'diagram',
      ref,
      title: match[2]?.trim() ?? '',
      caption: match[3]?.trim() ?? '',
    });
    lastIndex = start + match[0].length;
  }
  const tail = markdown.slice(lastIndex).trim();
  if (tail) chunks.push({ kind: 'md', content: tail });
  return { chunks, diagramRefs: refs };
}

export const dynamic = 'force-dynamic';

const PRINT_PAGE_CSS = `
  @page {
    size: A4;
    margin: 18mm 16mm 18mm 16mm;
  }

  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
  }

  body {
    font-family: 'Noto Serif SC', 'Songti SC', 'STSong', 'Times New Roman', serif;
    color: #0f172a;
  }

  .katex-display {
    display: block;
    width: 100%;
    overflow-x: auto;
    overflow-y: hidden;
    padding: 0.45rem 0;
    margin: 0.9rem 0;
  }

  .katex-display > .katex > .katex-html {
    display: block;
    position: relative;
  }

  .katex-display > .katex > .katex-html > .tag {
    position: absolute;
    right: 0;
    font-size: 0.92em;
    color: #334155;
  }

  img, table, blockquote, pre {
    page-break-inside: avoid;
    break-inside: avoid;
  }

  h1, h2, h3, h4 {
    page-break-after: avoid;
    break-after: avoid;
  }

  @media print {
    .no-print {
      display: none !important;
    }
    .print-sheet {
      max-width: 100% !important;
      padding: 0 !important;
    }
  }
`;

export default async function LessonHandoutPrintPage(
  props: {
    params: Promise<{ lessonId: string }>;
  }
) {
  const params = await props.params;
  try {
    const runtime = await loadLessonRuntimeEntry(params.lessonId);
    const rawMarkdown = await readReadableContentText(runtime.handoutSourcePath);
    const markdown = stripInteractiveDirectivesForPrint(rawMarkdown, {
      lessonId: params.lessonId,
    });
    const resolveAssetHref = (href: string) => resolveHandoutAssetUrl(href, { lessonId: params.lessonId });
    const headingIdsByLine = handoutHeadingIdByLine(markdown);
    const pdfHref = buildLessonHandoutPdfAssetPath(params.lessonId);
    const { chunks, diagramRefs } = splitPrintMarkdownWithDiagrams(markdown);
    const precomputed = await precomputeDiagramWasmResults(diagramRefs);

    return (
      <main className="min-h-screen bg-white text-slate-900" data-handout-print-ready="true">
        <HandoutHashScroll />
        <style suppressHydrationWarning>{PRINT_PAGE_CSS}</style>
        <div className="print-sheet mx-auto max-w-[820px] px-8 py-10">
          <div className="no-print mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
            <span>网页 A4 排版预览（行间公式按 {params.lessonId}-N 连续编号）</span>
            <a
              href={pdfHref}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="print-open-publication-pdf"
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-3 py-1.5 font-semibold text-white hover:bg-sky-800"
            >
              打开 / 下载出版级 PDF（XeLaTeX）
            </a>
          </div>
          <header className="mb-8 border-b-2 border-slate-800 pb-5">
            <div className="flex items-center justify-between text-[11px] uppercase tracking-[0.2em] text-slate-500">
              <span>自动控制原理 · 单元 {params.lessonId} 讲义</span>
              <span>出版级打印版对照页</span>
            </div>
            <h1 className="mt-3 text-[28px] font-bold leading-tight text-slate-950">{runtime.lesson.title}</h1>
            <p className="mt-3 text-[14.5px] leading-7 text-slate-600">
              <PlainMathMarkdownText text={runtime.handoutSummary} />
            </p>
          </header>

          <article className="space-y-4">
            {chunks.map((chunk, idx) =>
              chunk.kind === 'diagram' ? (
                <LiveDiagramRenderer
                  key={`diag-${idx}-${chunk.ref}`}
                  diagramRef={chunk.ref}
                  title={chunk.title || undefined}
                  caption={chunk.caption || undefined}
                  theme="print"
                  precomputedResults={precomputed}
                />
              ) : (
                <RuntimeMarkdownContent
                  key={`md-${idx}`}
                  markdown={chunk.content}
                  resolveAssetHref={resolveAssetHref}
                  lessonId={params.lessonId}
                  headingIdsByLine={headingIdsByLine}
                />
              ),
            )}
          </article>
        </div>
      </main>
    );
  } catch {
    notFound();
  }
}
