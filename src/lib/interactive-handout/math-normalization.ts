/**
 * Shared math/table/LaTeX normalization helpers for interactive handouts,
 * A4 web print rendering, and XeLaTeX publication PDF export.
 */

const FENCE_RE = /^\s*(```|~~~)/u;
const BLOCKQUOTE_PREFIX_RE = /^(\s*(?:>\s*)+)/u;
const LATEX_NEWPAGE_RE = /^\s*\\(?:newpage|clearpage|pagebreak)\s*$/u;
const TABLE_SEP_RE = /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/u;

export function ensureWrappedLatex(expr: string): string {
  const trimmed = expr.trim();
  if (!trimmed || trimmed === '-' || trimmed === '—') {
    return trimmed;
  }
  // Mixed symbol labels like `$\tau$（或 $T$）` already contain inline math delimiters;
  // wrapping the whole string again would produce malformed `$$\tau$...$` delimiters.
  if (trimmed.includes('$')) {
    return trimmed;
  }
  return `$${trimmed}$`;
}

/**
 * Split a `|`-delimited line outside `$...$` / `$$...$$` / `` `...` `` / `{{...}}` and escaped `\|`.
 */
export function splitPipeOutsideMath(line: string): string[] {
  const cells: string[] = [];
  let start = 0;
  let inBacktick = false;
  let inMath = false;
  let mathDelimLen = 1;
  let directiveBraceDepth = 0;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '\\' && i + 1 < line.length) {
      i += 1;
      continue;
    }
    if (!inMath && ch === '`') {
      inBacktick = !inBacktick;
      continue;
    }
    if (inBacktick) continue;

    if (ch === '$') {
      if (!inMath) {
        if (line[i + 1] === '$') {
          inMath = true;
          mathDelimLen = 2;
          i += 1;
        } else {
          inMath = true;
          mathDelimLen = 1;
        }
      } else if (mathDelimLen === 2 && line[i + 1] === '$') {
        inMath = false;
        i += 1;
      } else if (mathDelimLen === 1) {
        inMath = false;
      }
      continue;
    }

    if (inMath) continue;

    if (directiveBraceDepth === 0) {
      if (ch === '{' && line[i + 1] === '{') {
        directiveBraceDepth = 2;
        i += 1;
        continue;
      }
    } else {
      if (ch === '{') {
        directiveBraceDepth += 1;
        continue;
      }
      if (ch === '}') {
        if (directiveBraceDepth === 2 && line[i + 1] === '}') {
          directiveBraceDepth = 0;
          i += 1;
        } else {
          directiveBraceDepth = Math.max(2, directiveBraceDepth - 1);
        }
        continue;
      }
      continue;
    }

    if (ch === '|') {
      cells.push(line.slice(start, i));
      start = i + 1;
    }
  }
  cells.push(line.slice(start));
  return cells;
}

function unescapeProseTablePipes(cell: string): string {
  let out = '';
  let inBacktick = false;
  let inMath = false;
  let mathDelimLen = 1;

  for (let i = 0; i < cell.length; i += 1) {
    const ch = cell[i];
    if (ch === '\\' && i + 1 < cell.length) {
      const next = cell[i + 1]!;
      if (!inMath && !inBacktick && next === '|') {
        out += '|';
      } else {
        out += ch + next;
      }
      i += 1;
      continue;
    }
    if (!inMath && ch === '`') {
      inBacktick = !inBacktick;
      out += ch;
      continue;
    }
    if (!inBacktick && ch === '$') {
      if (!inMath) {
        if (cell[i + 1] === '$') {
          inMath = true;
          mathDelimLen = 2;
          out += '$$';
          i += 1;
          continue;
        }
        inMath = true;
        mathDelimLen = 1;
      } else if (mathDelimLen === 2 && cell[i + 1] === '$') {
        inMath = false;
        out += '$$';
        i += 1;
        continue;
      } else if (mathDelimLen === 1) {
        inMath = false;
      }
    }
    out += ch;
  }

  return out;
}

export function parsePipeTableRow(line: string): string[] {
  const trimmed = line.trim();
  const stripped = trimmed.replace(/^\|/u, '').replace(/\|$/u, '');
  return splitPipeOutsideMath(stripped).map((cell) => unescapeProseTablePipes(cell.trim()));
}

export function parsePipeTableAlignments(
  separatorLine: string,
  expectedCols?: number,
): Array<'left' | 'center' | 'right'> {
  const raw = parsePipeTableRow(separatorLine).map((cell) => {
    const s = cell.trim();
    const startsColon = s.startsWith(':');
    const endsColon = s.endsWith(':');
    if (startsColon && endsColon) return 'center' as const;
    if (endsColon) return 'right' as const;
    return 'left' as const;
  });
  if (typeof expectedCols === 'number' && expectedCols >= 0) {
    const normalized = raw.slice(0, expectedCols);
    while (normalized.length < expectedCols) normalized.push('left');
    return normalized;
  }
  return raw;
}

/**
 * Inside GFM / Pandoc pipe-table rows, replace unescaped `|` inside `$...$` with `\vert `
 * so markdown table tokenizers never split absolute values or conditional notation across cells.
 * Also skips `{{...}}` inline directives so embedded `|` delimiters remain intact.
 */
export function escapeTableMathPipesForGfm(markdown: string): string {
  const lines = markdown.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    const trimmed = line.trim();
    if (FENCE_RE.test(trimmed)) {
      inCode = !inCode;
      out.push(line);
      continue;
    }
    if (inCode) {
      out.push(line);
      continue;
    }

    const prevTrim = idx > 0 ? lines[idx - 1].trim() : '';
    const nextTrim = idx + 1 < lines.length ? lines[idx + 1].trim() : '';
    const isTableLine =
      trimmed.startsWith('|') ||
      TABLE_SEP_RE.test(trimmed) ||
      TABLE_SEP_RE.test(nextTrim) ||
      (prevTrim.startsWith('|') && trimmed.includes('|'));

    if (!isTableLine || !trimmed.includes('$')) {
      out.push(line);
      continue;
    }

    let rebuilt = '';
    let inBacktick = false;
    let inMath = false;
    let mathDelimLen = 1;
    let directiveBraceDepth = 0;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '\\' && i + 1 < line.length) {
        rebuilt += ch + line[i + 1];
        i += 1;
        continue;
      }
      if (!inMath && ch === '`') {
        inBacktick = !inBacktick;
        rebuilt += ch;
        continue;
      }
      if (!inBacktick && directiveBraceDepth === 0 && ch === '{' && line[i + 1] === '{') {
        directiveBraceDepth = 2;
        rebuilt += '{{';
        i += 1;
        continue;
      }
      if (!inBacktick && directiveBraceDepth > 0) {
        if (ch === '$') {
          if (!inMath) {
            if (line[i + 1] === '$') {
              inMath = true;
              mathDelimLen = 2;
              rebuilt += '$$';
              i += 1;
              continue;
            }
            inMath = true;
            mathDelimLen = 1;
          } else if (mathDelimLen === 2 && line[i + 1] === '$') {
            inMath = false;
            rebuilt += '$$';
            i += 1;
            continue;
          } else if (mathDelimLen === 1) {
            inMath = false;
          }
          rebuilt += ch;
          continue;
        }
        if (!inMath) {
          if (ch === '{') {
            directiveBraceDepth += 1;
          } else if (ch === '}') {
            if (directiveBraceDepth === 2 && line[i + 1] === '}') {
              directiveBraceDepth = 0;
              rebuilt += '}}';
              i += 1;
              continue;
            }
            directiveBraceDepth = Math.max(2, directiveBraceDepth - 1);
          }
        }
        rebuilt += ch;
        continue;
      }
      if (!inBacktick && ch === '$') {
        if (!inMath) {
          if (line[i + 1] === '$') {
            inMath = true;
            mathDelimLen = 2;
            rebuilt += '$$';
            i += 1;
            continue;
          }
          inMath = true;
          mathDelimLen = 1;
        } else if (mathDelimLen === 2 && line[i + 1] === '$') {
          inMath = false;
          rebuilt += '$$';
          i += 1;
          continue;
        } else if (mathDelimLen === 1) {
          inMath = false;
        }
        rebuilt += ch;
        continue;
      }
      if (inMath && ch === '|') {
        const nextCh = line[i + 1] ?? '';
        const needsSpace = /[A-Za-z]/u.test(nextCh);
        rebuilt += needsSpace ? '\\vert ' : '\\vert';
        continue;
      }
      rebuilt += ch;
    }
    out.push(rebuilt);
  }

  return out.join('\n');
}

function convertLatexTabularToGfmTable(block: string): string {
  const captionMatch = /\\caption\{([^}]*)\}/u.exec(block);
  const tabularMatch = /\\begin\{tabular\}\{[^}]*\}([\s\S]*?)\\end\{tabular\}/u.exec(block);
  if (!tabularMatch) return '';

  const rawBody = tabularMatch[1]
    .replace(/\\(?:hline|toprule|midrule|bottomrule)\b/gu, '')
    .trim();

  const rawRows = rawBody
    .split(/\\\\/u)
    .map((r) => r.trim())
    .filter(Boolean);

  if (rawRows.length === 0) return '';

  const parsedRows = rawRows.map((row) =>
    row.split(/(?<!\\)&/u).map((cell) => cell.trim()),
  );
  const colCount = Math.max(...parsedRows.map((r) => r.length));
  if (colCount === 0) return '';

  const normalizeRow = (r: string[]) => {
    const padded = [...r];
    while (padded.length < colCount) padded.push('');
    return `| ${padded.join(' | ')} |`;
  };

  const out: string[] = [];
  if (captionMatch?.[1]?.trim()) {
    out.push(`**表：${captionMatch[1].trim()}**`, '');
  }
  out.push(normalizeRow(parsedRows[0]));
  out.push(`| ${Array.from({ length: colCount }, () => '---').join(' | ')} |`);
  for (const row of parsedRows.slice(1)) {
    out.push(normalizeRow(row));
  }
  return out.join('\n');
}

/**
 * Convert raw TeX layout constructs (e.g., `\begin{center}`, `\ref{fig:...}`,
 * `\begin{table}...\begin{tabular}`, `\newpage`) used in legacy handouts into clean GFM
 * for HTML / A4 web print views without mutating the XeLaTeX PDF source path.
 */
export function normalizeRawLatexCompatForHtml(markdown: string, lessonId?: string): string {
  const figMap = new Map<string, string>();
  let figSeq = 0;

  const lines = markdown.split(/\r?\n/u);
  let inCode = false;
  for (const line of lines) {
    if (FENCE_RE.test(line.trim())) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const imgLabelMatch = /!\[[^\]]*\]\([^)]+\)\{[^}]*#(fig:[^\s}]+)/u.exec(line);
    if (imgLabelMatch) {
      figSeq += 1;
      const labelNum = lessonId ? `${lessonId}-${figSeq}` : `${figSeq}`;
      figMap.set(imgLabelMatch[1], labelNum);
    }
  }

  const out: string[] = [];
  inCode = false;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (FENCE_RE.test(trimmed)) {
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

    if (LATEX_NEWPAGE_RE.test(trimmed)) {
      out.push('');
      i += 1;
      continue;
    }

    if (trimmed === '\\begin{center}') {
      const inner: string[] = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== '\\end{center}') {
        if (lines[i].trim()) inner.push(lines[i].trim());
        i += 1;
      }
      if (i < lines.length && lines[i].trim() === '\\end{center}') {
        i += 1;
      }
      if (inner.length > 0) {
        const joined = inner.join(' ');
        out.push(joined.startsWith('**') ? joined : `**${joined}**`);
      }
      continue;
    }

    if (trimmed.startsWith('\\begin{table}')) {
      const tableLines = [line];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('\\end{table}')) {
        tableLines.push(lines[i]);
        i += 1;
      }
      if (i < lines.length && lines[i].trim().startsWith('\\end{table}')) {
        tableLines.push(lines[i]);
        i += 1;
      }
      const converted = convertLatexTabularToGfmTable(tableLines.join('\n'));
      if (converted) {
        out.push('', converted, '');
      }
      continue;
    }

    // Replace 图~\ref{fig:...} and \ref{fig:...}
    let replaced = line.replace(
      /图\s*~?\s*\\ref\{(fig:[^}]+)\}/gu,
      (_m, key: string) => `图 ${figMap.get(key) ?? '（见附图）'}`,
    );
    replaced = replaced.replace(
      /\\ref\{(fig:[^}]+)\}/gu,
      (_m, key: string) => `${figMap.get(key) ?? key}`,
    );
    out.push(replaced);
    i += 1;
  }

  return out.join('\n');
}

/**
 * Normalize single-line `$$expr$$` and multi-line `$$\n...\n$$` display math blocks
 * outside fenced code blocks so remark-math@6 always treats them as display-mode `mathFlow` blocks
 * with blank lines before and after.
 */
export function normalizeDisplayMathBlocks(markdown: string): string {
  const lines = markdown.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;
  let i = 0;

  const pushBlankIfNeeded = (prefix = '') => {
    const prev = out[out.length - 1];
    if (prev !== undefined && prev.replace(/^>\s*/u, '').trim() !== '') {
      out.push(prefix ? prefix.trimEnd() : '');
    }
  };

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (FENCE_RE.test(trimmed)) {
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

    // Check optional blockquote prefix like `> `
    const bqMatch = BLOCKQUOTE_PREFIX_RE.exec(line);
    const prefix = bqMatch ? bqMatch[1] : '';
    const rest = prefix ? line.slice(prefix.length) : line;
    const restTrim = rest.trim();

    // Case 1: Single-line `$$ expr $$`
    if (restTrim.startsWith('$$') && restTrim.endsWith('$$') && restTrim.length > 4) {
      const inner = restTrim.slice(2, -2).trim();
      pushBlankIfNeeded(prefix);
      out.push(`${prefix}$$`, `${prefix}${inner}`, `${prefix}$$`);
      const nextLine = lines[i + 1];
      if (nextLine !== undefined && nextLine.replace(/^>\s*/u, '').trim() !== '') {
        out.push(prefix ? prefix.trimEnd() : '');
      }
      i += 1;
      continue;
    }

    // Case 2: Multi-line block opening `$$` (or `$$expr` without closing `$$` on same line)
    if (restTrim.startsWith('$$')) {
      const firstBody = restTrim.slice(2).trim();
      const bodyLines: string[] = [];
      if (firstBody) bodyLines.push(firstBody);
      i += 1;
      while (i < lines.length) {
        const curRaw = lines[i];
        const curRest = prefix && curRaw.startsWith(prefix) ? curRaw.slice(prefix.length) : curRaw.replace(/^>\s*/u, '');
        const curTrim = curRest.trim();
        if (curTrim === '$$') {
          i += 1;
          break;
        }
        if (curTrim.endsWith('$$')) {
          const tail = curTrim.slice(0, -2).trim();
          if (tail) bodyLines.push(tail);
          i += 1;
          break;
        }
        bodyLines.push(curRest);
        i += 1;
      }

      pushBlankIfNeeded(prefix);
      out.push(`${prefix}$$`);
      for (const bl of bodyLines) {
        out.push(`${prefix}${bl}`);
      }
      out.push(`${prefix}$$`);
      const nextLine = lines[i];
      if (nextLine !== undefined && nextLine.replace(/^>\s*/u, '').trim() !== '') {
        out.push(prefix ? prefix.trimEnd() : '');
      }
      continue;
    }

    out.push(line);
    i += 1;
  }

  return out.join('\n');
}

/**
 * Append `\tag{<lessonId>-<n>}` to every display math block `$$...$$` that does not
 * already carry an explicit `\tag{...}`, keeping HTML and PDF equation numbers aligned.
 */
export function numberDisplayEquationsInMarkdown(
  markdown: string,
  lessonId: string,
  startIndex = 1,
): { markdown: string; equationCount: number } {
  const normalized = normalizeDisplayMathBlocks(markdown);
  const lines = normalized.split(/\r?\n/u);
  const out: string[] = [];
  let inCode = false;
  let eqCount = startIndex - 1;
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (FENCE_RE.test(trimmed)) {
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

    const bqMatch = BLOCKQUOTE_PREFIX_RE.exec(line);
    const prefix = bqMatch ? bqMatch[1] : '';
    const restTrim = (prefix ? line.slice(prefix.length) : line).trim();

    if (restTrim === '$$') {
      const innerLines: string[] = [];
      let j = i + 1;
      let closed = false;
      while (j < lines.length) {
        const nextRaw = lines[j];
        const nextRest = prefix && nextRaw.startsWith(prefix) ? nextRaw.slice(prefix.length) : nextRaw.replace(/^>\s*/u, '');
        if (nextRest.trim() === '$$') {
          closed = true;
          break;
        }
        innerLines.push(nextRest);
        j += 1;
      }

      if (closed && innerLines.some((l) => l.trim().length > 0)) {
        eqCount += 1;
        const bodyJoined = innerLines.join('\n');
        const hasTag = /\\tag\{/u.test(bodyJoined);
        out.push(`${prefix}$$`);
        if (hasTag) {
          for (const il of innerLines) out.push(`${prefix}${il}`);
        } else {
          // Strip trailing sentence punctuation cleanly? Keep formula intact, place \tag before closing $$
          for (const il of innerLines) out.push(`${prefix}${il}`);
          out.push(`${prefix}\\tag{${lessonId}-${eqCount}}`);
        }
        out.push(`${prefix}$$`);
        i = j + 1;
        continue;
      }
    }

    out.push(line);
    i += 1;
  }

  return { markdown: out.join('\n'), equationCount: eqCount - (startIndex - 1) };
}
