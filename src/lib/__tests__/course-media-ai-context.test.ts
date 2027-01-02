import fs from 'node:fs/promises';
import path from 'node:path';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

import {
  formatTranscriptTimestamp,
  loadLessonMediaAIContext,
  selectRelevantMediaPromptContext,
  type LessonMediaAIContext,
} from '@/lib/course-media-ai-context';
import { HANDOUT_LESSON_META } from '@/lib/interactive-handout/volumes';

describe('course-media-ai-context', () => {
  it('formats MM:SS timestamps safely', () => {
    expect(formatTranscriptTimestamp(0)).toBe('00:00');
    expect(formatTranscriptTimestamp(75.4)).toBe('01:15');
    expect(formatTranscriptTimestamp(-5)).toBe('00:00');
  });

  it('selects matching segments with source labels and respects maxChars', () => {
    const mockCtx: LessonMediaAIContext = {
      schemaVersion: 'act-lesson-media-ai-context.v1',
      lessonId: '1-1',
      title: '1-1：自动控制的基本概念与调节机制',
      updatedAt: '2026-12-21T00:00:00Z',
      media: {
        course: {
          runtimePath: 'lessons/1-1/media/1-1-course.mp4',
          sha256: 'abc',
          durationSeconds: 120,
          processorIdentity: 'test',
          fullText: '开环控制无法克服逆风扰动。负反馈通过比较偏差抑制扰动。',
          segments: [
            { startSeconds: 10, endSeconds: 20, text: '欢迎来到本期板书梳理。' },
            { startSeconds: 65, endSeconds: 80, text: '负反馈闭环通过比较偏差自动抑制逆风扰动。' },
          ],
        },
        podcast: {
          runtimePath: 'lessons/1-1/media/1-1-audio.m4a',
          sha256: 'def',
          durationSeconds: 200,
          processorIdentity: 'test',
          fullText: '测速噪声会被高倍增益放大。',
          segments: [
            { startSeconds: 90, endSeconds: 110, text: '如果比例增益过大，测速噪声会被显著放大。' },
          ],
        },
      },
    };

    const matched = selectRelevantMediaPromptContext(mockCtx, {
      query: '负反馈 逆风扰动',
      maxChars: 300,
    });
    expect(matched).toContain('[图解板书串讲微课 01:05]');
    expect(matched).toContain('负反馈闭环');

    const truncated = selectRelevantMediaPromptContext(mockCtx, { maxChars: 200 });
    expect(truncated.length).toBeLessThanOrEqual(200);
  });

  it('verifies generated media-ai-context.json files across all 38 lessons', async () => {
    const missing: string[] = [];
    for (const meta of HANDOUT_LESSON_META) {
      const filePath = path.join(
        process.cwd(),
        'course-content',
        'runtime',
        'lessons',
        meta.lessonId,
        'media-ai-context.json',
      );
      const exists = await fs.stat(filePath).then((s) => s.size > 0).catch(() => false);
      if (!exists) {
        missing.push(meta.lessonId);
        continue;
      }
      const ctx = await loadLessonMediaAIContext(meta.lessonId);
      expect(ctx?.lessonId).toBe(meta.lessonId);
      if (ctx?.status === 'superseded_pending_regeneration') {
        expect(selectRelevantMediaPromptContext(ctx, { query: '卡里托诺夫 QFT' })).toBe('');
        expect(Object.keys(ctx.media)).toEqual([]);
      } else {
        expect(ctx?.media.course?.segments.length ?? 0).toBeGreaterThan(0);
        expect(ctx?.media.podcast?.segments.length ?? 0).toBeGreaterThan(0);
      }
    }
    expect(missing).toEqual([]);
  });
});
