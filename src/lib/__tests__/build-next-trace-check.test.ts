import { describe, expect, it } from 'vitest';

import {
  containsTracingWarning,
  findTracingWarnings,
} from '../../../scripts/build-next-with-trace-check.mjs';

const NEXT_1634_TURBOPACK_WARNING_LOG = `▲ Next.js 16.3.4 (Turbopack)
- Environments: .env
✓ Compiled successfully in 47s
✓ Generating static pages using 2 workers (141/141) in 69ms
Turbopack build encountered 20 warnings:
./src/lib/data-governance/simulation-trace-cas.ts:23:56
Warning: The file pattern '/ROOT/data/simulation-evidence' matches 87346 files in [project]/
Overly broad patterns can lead to build performance issues and over bundling.

./src/app/api/course-runtime/captions/[lessonId]/[mediaKind]/route.ts:72:21
Warning: The file pattern (<dynamic> '/' <dynamic> '-' <dynamic> | <dynamic> '-' <dynamic>) matches 295565 files in [project]/
Overly broad patterns can lead to build performance issues and over bundling.`;

const CLEAN_NEXT_1634_BUILD_LOG = `▲ Next.js 16.3.4 (Turbopack)
- Environments: .env
✓ Running next.config.js took 7ms
⚠ The "middleware" file convention is deprecated. Please use "proxy" instead.
  Creating an optimized production build ...
✓ Compiled successfully in 45s
  Running TypeScript ...
  Finished TypeScript in 32.1s ...
  Collecting page data using 2 workers ...
✓ Generating static pages using 2 workers (141/141) in 69ms
  Finalizing page optimization ...`;

describe('build-next-with-trace-check warning detection', () => {
  it('detects Next.js 16.3.4 Turbopack broad file-tracing warnings', () => {
    expect(containsTracingWarning(NEXT_1634_TURBOPACK_WARNING_LOG)).toBe(true);
    const matches = findTracingWarnings(NEXT_1634_TURBOPACK_WARNING_LOG);
    expect(matches).toEqual([
      'Turbopack build encountered 20 warnings:',
      "Warning: The file pattern '/ROOT/data/simulation-evidence' matches 87346 files in [project]/",
      'Overly broad patterns can lead to build performance issues and over bundling.',
      "Warning: The file pattern (<dynamic> '/' <dynamic> '-' <dynamic> | <dynamic> '-' <dynamic>) matches 295565 files in [project]/",
      'Overly broad patterns can lead to build performance issues and over bundling.',
    ]);
  });

  it('detects single-warning Turbopack summary and legacy dynamic tracing lines', () => {
    const singleWarningOutput = 'Turbopack build encountered 1 warning:\nWarning: The file pattern (<dynamic>) matches 42 files in [project]/';
    expect(containsTracingWarning(singleWarningOutput)).toBe(true);
    expect(findTracingWarnings(singleWarningOutput)).toHaveLength(2);

    const legacyOutput = [
      'Dynamic filesystem tracing detected in route',
      'Turbopack file system trace too broad',
      'Tracing filesystem operations with dynamic path',
    ].join('\n');
    expect(containsTracingWarning(legacyOutput)).toBe(true);
    expect(findTracingWarnings(legacyOutput)).toHaveLength(3);
  });

  it('detects ANSI-colored Next.js 16.3.4 Turbopack warnings when FORCE_COLOR is enabled', () => {
    const ansiColoredWarning = '\u001b[33mWarning:\u001b[39m The file pattern (<dynamic>) matches 295565 files in [project]/';
    expect(containsTracingWarning(ansiColoredWarning)).toBe(true);
    expect(findTracingWarnings(ansiColoredWarning)).toEqual([
      'Warning: The file pattern (<dynamic>) matches 295565 files in [project]/',
    ]);
  });

  it('returns false and empty array for clean Next.js 16.3.4 build output (including middleware notice)', () => {
    expect(containsTracingWarning(CLEAN_NEXT_1634_BUILD_LOG)).toBe(false);
    expect(findTracingWarnings(CLEAN_NEXT_1634_BUILD_LOG)).toEqual([]);
    expect(containsTracingWarning('')).toBe(false);
    expect(findTracingWarnings('')).toEqual([]);
  });
});
