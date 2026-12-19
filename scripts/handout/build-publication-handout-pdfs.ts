import { execFile } from 'node:child_process';
import fs from 'node:fs/promises';
import path from 'node:path';
import { promisify } from 'node:util';

import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs';
import { chromium, type Browser } from 'playwright';

import {
  escapeTableMathPipesForGfm,
  normalizeDisplayMathBlocks,
} from '../../src/lib/interactive-handout/math-normalization';
import {
  formatTextbookSectionHeader,
  preprocessHandoutForPdf,
  stripInteractiveDirectivesForPrint,
} from '../../src/lib/interactive-handout/parser';
import { HANDOUT_LESSON_META } from '../../src/lib/interactive-handout/volumes';
import { renderLessonLiveDiagramsToVectorPdf } from './render-live-diagrams-for-pdf';

const execFileAsync = promisify(execFile);

const ROOT = process.cwd();
const AUTHORING_LESSONS = path.join(ROOT, 'course-content', 'authoring', 'lessons');
const RUNTIME_LESSONS = path.join(ROOT, 'course-content', 'runtime', 'lessons');
const EXPORT_SCRIPT = path.join(ROOT, '.agents', 'skills', 'lesson', 'scripts', 'export_handout_pdf.py');
const STYLE_TEMPLATE = path.join(ROOT, '.agents', 'skills', 'lesson', 'templates', 'handout-pdf-style.tex.tpl');
const HEADER_LOGO_LEFT_ABS = path.join(ROOT, 'public', 'images', 'extracted', '校徽校名组合-横版-提取.pdf');
const HEADER_LOGO_RIGHT_WEBP = path.join(ROOT, 'public', 'images', 'CAlogo128.webp');

let resolvedPythonPromise: Promise<string> | null = null;

async function resolvePythonWithPillow(): Promise<string> {
  if (!resolvedPythonPromise) {
    resolvedPythonPromise = (async () => {
      const candidates = [
        process.env.HANDOUT_PDF_PYTHON,
        '/opt/homebrew/bin/python3.14',
        '/opt/homebrew/bin/python3.13',
        '/opt/homebrew/bin/python3.12',
        'python3',
      ].filter((v): v is string => Boolean(v));
      for (const py of candidates) {
        try {
          await execFileAsync(py, ['-c', 'import PIL'], { cwd: ROOT });
          return py;
        } catch {
          continue;
        }
      }
      return 'python3';
    })();
  }
  return resolvedPythonPromise;
}

function parseArgs(argv: string[]) {
  const targetLessons: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--lesson' && argv[i + 1]) {
      targetLessons.push(argv[i + 1]!);
      i += 1;
    }
  }
  const missingEq = argv.includes('--missing-eq');
  const all = argv.includes('--all');
  const concIdx = argv.indexOf('--concurrency');
  const concurrency = Math.max(1, Math.min(8, Number(concIdx >= 0 ? argv[concIdx + 1] : 4) || 4));
  return { targetLessons, missingEq, all, concurrency };
}

function extractTitle(markdown: string, fallback: string): string {
  for (const line of markdown.split(/\r?\n/u)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('# ')) {
      return trimmed.slice(2).trim();
    }
  }
  return fallback;
}

const BOLD_TABLE_CAPTION_RE = /^\*\*表\s*(?:\d+(?:-\d+)*|[A-Za-z]?\d+)\s*[：:.．、—–-]?\s*(.+?)\*\*\s*$/u;

function normalizeTableCaptionsForLatexExporter(markdown: string): string {
  const lines = markdown.split(/\r?\n/u);
  let inCode = false;
  let activeFence = '';
  let tableSeq = 0;

  for (let i = 0; i < lines.length; i += 1) {
    const trimmed = lines[i]!.trim();
    const fenceMatch = /^(`{3,}|~{3,})/u.exec(trimmed);
    if (inCode) {
      if (fenceMatch && fenceMatch[1]![0] === activeFence && trimmed === fenceMatch[1]) {
        inCode = false;
        activeFence = '';
      }
      continue;
    }
    if (fenceMatch) {
      inCode = true;
      activeFence = fenceMatch[1]![0]!;
      continue;
    }

    const match = BOLD_TABLE_CAPTION_RE.exec(trimmed);
    if (!match) continue;

    let nextIdx = i + 1;
    while (nextIdx < lines.length && lines[nextIdx]!.trim() === '') {
      nextIdx += 1;
    }
    const nextTrimmed = nextIdx < lines.length ? lines[nextIdx]!.trim() : '';
    if (nextTrimmed.startsWith('|') || nextTrimmed.startsWith('<!-- pdf-table-cols:')) {
      tableSeq += 1;
      lines[i] = `表 ${tableSeq}. ${match[1]!.trim()}`;
    }
  }

  return lines.join('\n');
}

async function pdfHasLessonEquationNumber(pdfPath: string, lessonId: string): Promise<boolean> {
  try {
    const buf = await fs.readFile(pdfPath);
    const doc = await getDocument({ data: new Uint8Array(buf), verbosity: 0 }).promise;
    const escaped = lessonId.replace(/\./g, '\\.');
    const re = new RegExp(`\\(${escaped}-1\\)`, 'u');
    for (let i = 1; i <= doc.numPages; i += 1) {
      const page = await doc.getPage(i);
      const tc = await page.getTextContent();
      const text = tc.items.map((it: { str?: string }) => it.str || '').join(' ');
      if (re.test(text)) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

async function writePublicationStyleFile(
  pythonBin: string,
  designDir: string,
  stylePath: string,
  lessonId: string,
  pdfTitle: string,
): Promise<string> {
  const tempLogoPdf = path.join(designDir, `.tmp-ca-logo-${lessonId}.pdf`);
  await execFileAsync(
    pythonBin,
    [
      '-c',
      [
        'import sys; from PIL import Image',
        'im = Image.open(sys.argv[1]).convert("RGBA")',
        'bg = Image.new("RGB", im.size, "white")',
        'bg.paste(im, mask=im.getchannel("A"))',
        'bg.save(sys.argv[2], "PDF", resolution=300.0)',
      ].join('; '),
      HEADER_LOGO_RIGHT_WEBP,
      tempLogoPdf,
    ],
    { cwd: ROOT },
  );

  const logoLeftRel = path.relative(designDir, HEADER_LOGO_LEFT_ABS).split(path.sep).join('/');
  const logoRightRel = path.basename(tempLogoPdf);
  const sectionHeader = formatTextbookSectionHeader(lessonId);
  let tpl = await fs.readFile(STYLE_TEMPLATE, 'utf8');
  tpl = tpl
    .replaceAll('__HEADER_LEFT__', '自动控制原理')
    .replaceAll('__HEADER_RIGHT__', sectionHeader)
    .replaceAll('__PDF_TITLE__', pdfTitle)
    .replaceAll('__LESSON_ID__', lessonId)
    .replaceAll('__HEADER_LOGO_LEFT__', logoLeftRel)
    .replaceAll('__HEADER_LOGO_RIGHT__', logoRightRel);
  await fs.writeFile(stylePath, tpl, 'utf8');
  return tempLogoPdf;
}

async function buildLessonPdf(
  lessonId: string,
  diagramBrowser?: Browser,
): Promise<{ lessonId: string; pdfBytes: number; edition: string }> {
  const designDir = path.join(AUTHORING_LESSONS, lessonId, 'design');
  const authoringMdPath = path.join(designDir, `${lessonId}-handout.md`);
  const authoringPdfPath = path.join(designDir, `${lessonId}-handout.pdf`);
  const runtimeDir = path.join(RUNTIME_LESSONS, lessonId);
  const runtimePdfPath = path.join(runtimeDir, `${lessonId}-handout.pdf`);

  const rawMarkdown = await fs.readFile(authoringMdPath, 'utf8');
  const isInteractive =
    /<!--\s*handout-edition:\s*interactive\s*-->/u.test(rawMarkdown) ||
    /\{\{(tip|param)\|/u.test(rawMarkdown) ||
    /^:::(lab|compare-loop|derivation|deepdive|quickcheck|callout|symbols|diagram)/mu.test(rawMarkdown);

  await renderLessonLiveDiagramsToVectorPdf({
    lessonId,
    markdown: rawMarkdown,
    runtimeLessonDir: runtimeDir,
    browser: diagramBrowser,
  });

  const sectionHeader = formatTextbookSectionHeader(lessonId);
  const pythonBin = await resolvePythonWithPillow();

  if (isInteractive) {
    const tempMdPath = path.join(designDir, `${lessonId}-handout-pdf-temp.md`);
    const tempPdfPath = path.join(designDir, `${lessonId}-handout-pdf-temp.pdf`);
    const tempStylePath = path.join(designDir, `${lessonId}-handout-pdf-temp-pdf-style.tex`);
    const latexMd = stripInteractiveDirectivesForPrint(rawMarkdown, {
      lessonId,
      forLatexPdf: true,
    });
    const title = extractTitle(latexMd, sectionHeader);
    const exporterMd = normalizeTableCaptionsForLatexExporter(latexMd);
    await fs.writeFile(tempMdPath, `${exporterMd}\n`, 'utf8');
    const tempLogoPdf = await writePublicationStyleFile(pythonBin, designDir, tempStylePath, lessonId, title);
    try {
      await execFileAsync(
        pythonBin,
        [
          EXPORT_SCRIPT,
          '--skip-course-summary-assets',
          '--header-right',
          sectionHeader,
          '--pdf-title',
          title,
          tempMdPath,
        ],
        { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 },
      );
      await fs.copyFile(tempPdfPath, authoringPdfPath);
    } finally {
      await fs.rm(tempMdPath, { force: true });
      await fs.rm(tempPdfPath, { force: true });
      await fs.rm(tempStylePath, { force: true });
      await fs.rm(tempLogoPdf, { force: true });
    }
  } else {
    const tempMdPath = path.join(designDir, `${lessonId}-handout-pdf-temp.md`);
    const tempPdfPath = path.join(designDir, `${lessonId}-handout-pdf-temp.pdf`);
    const tempStylePath = path.join(designDir, `${lessonId}-handout-pdf-temp-pdf-style.tex`);
    const preprocessedCompat = preprocessHandoutForPdf(rawMarkdown);
    const title = extractTitle(preprocessedCompat, sectionHeader);
    const normalizedCompat = normalizeTableCaptionsForLatexExporter(
      normalizeDisplayMathBlocks(escapeTableMathPipesForGfm(preprocessedCompat)),
    );
    await fs.writeFile(tempMdPath, `${normalizedCompat}\n`, 'utf8');
    const tempLogoPdf = await writePublicationStyleFile(pythonBin, designDir, tempStylePath, lessonId, title);
    try {
      await execFileAsync(
        pythonBin,
        [
          EXPORT_SCRIPT,
          '--header-right',
          sectionHeader,
          '--pdf-title',
          title,
          tempMdPath,
        ],
        { cwd: ROOT, maxBuffer: 16 * 1024 * 1024 },
      );
      await fs.copyFile(tempPdfPath, authoringPdfPath);
    } finally {
      await fs.rm(tempMdPath, { force: true });
      await fs.rm(tempPdfPath, { force: true });
      await fs.rm(tempStylePath, { force: true });
      await fs.rm(tempLogoPdf, { force: true });
    }
  }

  await fs.mkdir(runtimeDir, { recursive: true });
  await fs.copyFile(authoringPdfPath, runtimePdfPath);
  const stat = await fs.stat(runtimePdfPath);
  return {
    lessonId,
    pdfBytes: stat.size,
    edition: isInteractive ? 'interactive' : 'compat',
  };
}

async function main() {
  const { targetLessons, missingEq, all, concurrency } = parseArgs(process.argv.slice(2));
  const candidates: string[] = [];

  if (targetLessons.length > 0) {
    candidates.push(...targetLessons);
  } else {
    for (const meta of HANDOUT_LESSON_META) {
      const authoringPath = path.join(
        AUTHORING_LESSONS,
        meta.lessonId,
        'design',
        `${meta.lessonId}-handout.md`,
      );
      const raw = await fs.readFile(authoringPath, 'utf8');
      const isInteractive = /<!--\s*handout-edition:\s*interactive\s*-->/u.test(raw);
      const hasDisplayMath = /\$\$[\s\S]+?\$\$/u.test(raw.replace(/```[\s\S]*?```/gu, ''));

      if (all) {
        candidates.push(meta.lessonId);
        continue;
      }

      if (missingEq) {
        const runtimePdf = path.join(RUNTIME_LESSONS, meta.lessonId, `${meta.lessonId}-handout.pdf`);
        const hasNum = hasDisplayMath
          ? await pdfHasLessonEquationNumber(runtimePdf, meta.lessonId)
          : true;
        if (isInteractive || !hasNum) {
          candidates.push(meta.lessonId);
        }
      } else if (isInteractive) {
        candidates.push(meta.lessonId);
      }
    }
  }

  if (candidates.length === 0) {
    console.log('All selected handout PDFs are already up to date.');
    return;
  }

  console.log(`Building ${candidates.length} publication XeLaTeX PDF(s) [concurrency=${concurrency}]: ${candidates.join(', ')}`);
  let cursor = 0;
  const results: Array<{ lessonId: string; pdfBytes: number; edition: string }> = [];
  const sharedBrowser = await chromium.launch({ headless: true });

  async function worker() {
    while (cursor < candidates.length) {
      const id = candidates[cursor];
      cursor += 1;
      const started = Date.now();
      const res = await buildLessonPdf(id, sharedBrowser);
      const sec = ((Date.now() - started) / 1000).toFixed(1);
      console.log(`  ✓ ${res.lessonId} (${res.edition}) -> ${(res.pdfBytes / 1024).toFixed(0)} KB in ${sec}s`);
      results.push(res);
    }
  }

  try {
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  } finally {
    await sharedBrowser.close();
  }
  console.log(`Completed ${results.length} publication handout PDF(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
