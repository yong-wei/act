import fs from 'node:fs/promises';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium, type Browser } from 'playwright';

// Ensure JSX compiled with classic runtime inside tsx finds global React during SSR figure export.
(globalThis as unknown as { React: typeof React }).React = React;

import { LiveDiagramRenderer } from '../../src/features/interactive/live-diagrams/live-diagram-renderer';
import { getLiveDiagramSpec } from '../../src/lib/interactive-handout/diagrams';
import { precomputeDiagramWasmResults } from '../../src/lib/interactive-handout/diagrams/precompute-wasm';
import { parseInteractiveHandoutMarkdown } from '../../src/lib/interactive-handout/parser';

const ROOT = process.cwd();
const KATEX_CSS_PATH = path.join(ROOT, 'node_modules', 'katex', 'dist', 'katex.min.css');
const KATEX_FONTS_DIR = path.join(ROOT, 'node_modules', 'katex', 'dist', 'fonts');

let cachedKatexCssPromise: Promise<string> | null = null;

async function loadSelfContainedKatexCss(): Promise<string> {
  if (!cachedKatexCssPromise) {
    cachedKatexCssPromise = (async () => {
      const raw = await fs.readFile(KATEX_CSS_PATH, 'utf8');
      const fontsUri = `file://${KATEX_FONTS_DIR}/`;
      return raw.replace(/url\(fonts\//gu, `url(${fontsUri}`);
    })();
  }
  return cachedKatexCssPromise;
}

const PRINT_DIAGRAM_UTILITY_CSS = `
  *, *::before, *::after { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    background: #ffffff;
    font-family: "Noto Sans SC", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif;
    color: #0f172a;
    -webkit-font-smoothing: antialiased;
  }
  #diagram-root {
    width: 820px;
    padding: 4px;
    background: #ffffff;
  }
  #diagram-root figure { margin: 0 !important; }
  .relative { position: relative; }
  .absolute { position: absolute; }
  .inset-0 { top: 0; right: 0; bottom: 0; left: 0; }
  .block { display: block; }
  .flex { display: flex; }
  .inline-flex { display: inline-flex; }
  .grid { display: grid; }
  .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
  .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .flex-col { flex-direction: column; }
  .flex-wrap { flex-wrap: wrap; }
  .items-center { align-items: center; }
  .items-baseline { align-items: baseline; }
  .items-start { align-items: flex-start; }
  .justify-between { justify-content: space-between; }
  .justify-end { justify-content: flex-end; }
  .w-full { width: 100%; }
  .h-full { height: 100%; }
  .w-2 { width: 0.5rem; }
  .h-2 { height: 0.5rem; }
  .w-3\\.5 { width: 0.875rem; }
  .h-3\\.5 { height: 0.875rem; }
  .overflow-hidden { overflow: hidden; }
  .gap-1 { gap: 0.25rem; }
  .gap-1\\.5 { gap: 0.375rem; }
  .gap-2 { gap: 0.5rem; }
  .gap-2\\.5 { gap: 0.625rem; }
  .gap-3 { gap: 0.75rem; }
  .gap-4 { gap: 1rem; }
  .space-y-0\\.5 > :not(:first-child) { margin-top: 0.125rem; }
  .space-y-1 > :not(:first-child) { margin-top: 0.25rem; }
  .space-y-1\\.5 > :not(:first-child) { margin-top: 0.375rem; }
  .space-y-2 > :not(:first-child) { margin-top: 0.5rem; }
  .space-y-2\\.5 > :not(:first-child) { margin-top: 0.625rem; }
  .space-y-3 > :not(:first-child) { margin-top: 0.75rem; }
  .space-y-4 > :not(:first-child) { margin-top: 1rem; }
  .p-3, .p-3\\.5 { padding: 0.875rem; }
  .p-4, .sm\\:p-4 { padding: 1rem; }
  .sm\\:p-5 { padding: 1.25rem; }
  .px-1 { padding-left: 0.25rem; padding-right: 0.25rem; }
  .px-1\\.5 { padding-left: 0.375rem; padding-right: 0.375rem; }
  .px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
  .px-2\\.5 { padding-left: 0.625rem; padding-right: 0.625rem; }
  .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
  .px-3\\.5 { padding-left: 0.875rem; padding-right: 0.875rem; }
  .px-4 { padding-left: 1rem; padding-right: 1rem; }
  .py-0\\.5 { padding-top: 0.125rem; padding-bottom: 0.125rem; }
  .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
  .py-1\\.5 { padding-top: 0.375rem; padding-bottom: 0.375rem; }
  .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }
  .py-2\\.5 { padding-top: 0.625rem; padding-bottom: 0.625rem; }
  .py-3 { padding-top: 0.75rem; padding-bottom: 0.75rem; }
  .pt-1\\.5 { padding-top: 0.375rem; }
  .mb-1 { margin-bottom: 0.25rem; }
  .mb-3 { margin-bottom: 0.75rem; }
  .mt-2 { margin-top: 0.5rem; }
  .border { border-style: solid; border-width: 1px; }
  .border-t { border-top-style: solid; border-top-width: 1px; }
  .rounded-md { border-radius: 0.375rem; }
  .rounded-lg { border-radius: 0.5rem; }
  .rounded-xl { border-radius: 0.75rem; }
  .rounded-2xl { border-radius: 1rem; }
  .rounded-full { border-radius: 9999px; }
  .text-\\[11px\\] { font-size: 11px; }
  .text-\\[12px\\], .sm\\:text-\\[12px\\] { font-size: 12px; }
  .text-\\[13\\.5px\\], .sm\\:text-\\[13\\.5px\\] { font-size: 13.5px; }
  .text-\\[15px\\], .sm\\:text-\\[15px\\] { font-size: 15px; }
  .sm\\:text-\\[17px\\] { font-size: 17px; }
  .text-xs { font-size: 12px; }
  .text-sm, .sm\\:text-sm { font-size: 14px; }
  .text-base { font-size: 16px; }
  .font-medium { font-weight: 500; }
  .font-semibold { font-weight: 600; }
  .font-bold { font-weight: 700; }
  .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; }
  .leading-5 { line-height: 1.25rem; }
  .leading-6 { line-height: 1.5rem; }
  .leading-tight { line-height: 1.25; }
  .whitespace-nowrap { white-space: nowrap; }
  .uppercase { text-transform: uppercase; }
  .tracking-wider { letter-spacing: 0.05em; }
  .text-center { text-align: center; }
  .select-none { user-select: none; }
  ul { margin: 0; padding: 0; list-style: none; }
  .live-diagram-katex .katex { font-size: 1em; }
`;

export function collectDiagramRefsFromMarkdown(lessonId: string, markdown: string): Array<{
  diagramRef: string;
  title?: string;
  caption?: string;
}> {
  const doc = parseInteractiveHandoutMarkdown({ lessonId, markdown });
  const list: Array<{ diagramRef: string; title?: string; caption?: string }> = [];
  const seen = new Set<string>();
  for (const sec of doc.sections) {
    for (const blk of sec.blocks) {
      if (blk.type === 'diagram' && !seen.has(blk.diagramRef)) {
        seen.add(blk.diagramRef);
        list.push({ diagramRef: blk.diagramRef, title: blk.title, caption: blk.caption });
      }
    }
  }
  return list;
}

export async function renderLessonLiveDiagramsToVectorPdf({
  lessonId,
  markdown,
  runtimeLessonDir,
  browser: sharedBrowser,
}: {
  lessonId: string;
  markdown: string;
  runtimeLessonDir: string;
  browser?: Browser;
}): Promise<string[]> {
  const items = collectDiagramRefsFromMarkdown(lessonId, markdown);
  if (items.length === 0) return [];

  for (const item of items) {
    if (!getLiveDiagramSpec(item.diagramRef)) {
      throw new Error(`[${lessonId}] Unknown diagramRef "${item.diagramRef}" during PDF diagram export`);
    }
  }

  const outDir = path.join(runtimeLessonDir, 'media', 'rendered');
  await fs.mkdir(outDir, { recursive: true });

  const precomputed = await precomputeDiagramWasmResults(items.map((i) => i.diagramRef));
  const katexCss = await loadSelfContainedKatexCss();

  const ownBrowser = !sharedBrowser;
  const browser = sharedBrowser ?? (await chromium.launch({ headless: true }));
  const generatedPaths: string[] = [];

  try {
    const page = await browser.newPage({ viewport: { width: 920, height: 1400 }, deviceScaleFactor: 2 });
    try {
      for (const item of items) {
        const markup = renderToStaticMarkup(
          React.createElement(LiveDiagramRenderer, {
            diagramRef: item.diagramRef,
            title: item.title,
            theme: 'print',
            precomputedResults: precomputed,
          }),
        );
        const html = `<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <style>${katexCss}</style>
  <style>${PRINT_DIAGRAM_UTILITY_CSS}</style>
</head>
<body>
  <div id="diagram-root">${markup}</div>
</body>
</html>`;
        await page.setContent(html, { waitUntil: 'load' });
        await page.evaluate(() => document.fonts.ready);

        const box = await page.locator('#diagram-root').boundingBox();
        const widthPx = Math.max(400, Math.ceil(box?.width ?? 820));
        const heightPx = Math.max(120, Math.ceil(box?.height ?? 520));
        await page.addStyleTag({
          content: `@page { size: ${widthPx}px ${heightPx}px; margin: 0; }`,
        });

        const pdfPath = path.join(outDir, `${item.diagramRef}.pdf`);
        await page.pdf({
          path: pdfPath,
          width: `${widthPx}px`,
          height: `${heightPx}px`,
          printBackground: true,
          margin: { top: '0px', right: '0px', bottom: '0px', left: '0px' },
          pageRanges: '1',
        });
        generatedPaths.push(pdfPath);
      }
    } finally {
      await page.close();
    }
  } finally {
    if (ownBrowser) {
      await browser.close();
    }
  }

  return generatedPaths;
}
