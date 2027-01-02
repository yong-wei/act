import 'server-only';

import fs from 'node:fs/promises';
import path from 'node:path';

import { getHandoutLessonMeta, HANDOUT_LESSON_META } from './interactive-handout/volumes';

export interface LessonMediaTranscriptSegment {
  startSeconds: number;
  endSeconds: number;
  text: string;
}

export interface LessonMediaTranscriptEntry {
  runtimePath: string;
  sha256: string;
  durationSeconds: number;
  processorIdentity: string;
  fullText: string;
  segments: LessonMediaTranscriptSegment[];
}

export interface LessonMediaAIContext {
  schemaVersion: 'act-lesson-media-ai-context.v1';
  lessonId: string;
  title: string;
  updatedAt: string;
  status?: 'active' | 'superseded_pending_regeneration';
  supersededReason?: string;
  media: {
    course?: LessonMediaTranscriptEntry;
    podcast?: LessonMediaTranscriptEntry;
    introVideo?: LessonMediaTranscriptEntry;
  };
}

export type LessonMediaContextKey = keyof LessonMediaAIContext['media'];

const MEDIA_LABEL_MAP: Record<LessonMediaContextKey, string> = {
  course: '图解板书串讲微课',
  podcast: '《闲聊自控》伴读播客',
  introVideo: '数字人叙事导学',
};

const RUNTIME_LESSONS_ROOT = path.join(
  /*turbopackIgnore: true*/ process.cwd(),
  'course-content',
  'runtime',
  'lessons',
);

export function formatTranscriptTimestamp(seconds: number): string {
  const safe = Math.max(0, Math.round(Number.isFinite(seconds) ? seconds : 0));
  const mm = String(Math.floor(safe / 60)).padStart(2, '0');
  const ss = String(safe % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function resolveCanonicalLessonId(lessonIdOrRouteSegment: string): string {
  const trimmed = lessonIdOrRouteSegment.trim();
  const matched =
    getHandoutLessonMeta(trimmed) ??
    HANDOUT_LESSON_META.find((item) => item.routeSegment === trimmed) ??
    null;
  return matched?.lessonId ?? trimmed;
}

export async function loadLessonMediaAIContext(
  lessonIdOrRouteSegment: string,
): Promise<LessonMediaAIContext | null> {
  const lessonId = resolveCanonicalLessonId(lessonIdOrRouteSegment);
  const filePath = path.join(/*turbopackIgnore: true*/ RUNTIME_LESSONS_ROOT, lessonId, 'media-ai-context.json');
  try {
    const raw = await fs.readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw) as LessonMediaAIContext;
    if (parsed?.schemaVersion !== 'act-lesson-media-ai-context.v1' || !parsed.media) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function tokenizeQuery(query: string): string[] {
  const cleaned = query.trim().toLowerCase();
  if (!cleaned) return [];
  const rawTokens = cleaned
    .split(/[\s,，。！？；;、:：()（）\[\]【】"'`]+/u)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (rawTokens.length > 0) return Array.from(new Set(rawTokens));
  return cleaned.length >= 2 ? [cleaned] : [];
}

export function selectRelevantMediaPromptContext(
  context: LessonMediaAIContext,
  options?: { query?: string; maxChars?: number; preferredSources?: LessonMediaContextKey[] },
): string {
  if (context.status === 'superseded_pending_regeneration') return '';
  const maxChars = Math.max(200, options?.maxChars ?? 1800);
  const sources: LessonMediaContextKey[] = options?.preferredSources ?? ['course', 'podcast', 'introVideo'];
  const tokens = tokenizeQuery(options?.query ?? '');

  const header = `【本课音视频讲稿上下文 · ${context.title}】`;
  const candidates: Array<{
    source: LessonMediaContextKey;
    segment: LessonMediaTranscriptSegment;
    score: number;
    order: number;
  }> = [];

  let order = 0;
  for (const source of sources) {
    const entry = context.media[source];
    if (!entry?.segments?.length) continue;
    for (const seg of entry.segments) {
      const textLower = seg.text.toLowerCase();
      let score = 0;
      for (const tok of tokens) {
        if (textLower.includes(tok)) {
          score += tok.length >= 4 ? 3 : 2;
        }
      }
      // Small boost for板书微课 when scores tie.
      if (source === 'course') score += 0.2;
      else if (source === 'introVideo') score += 0.1;
      candidates.push({ source, segment: seg, score, order });
      order += 1;
    }
  }

  if (candidates.length === 0) return '';

  const chosen =
    tokens.length > 0
      ? candidates
          .filter((item) => item.score >= 2)
          .sort((a, b) => b.score - a.score || a.order - b.order)
      : [];

  const pool = chosen.length > 0 ? chosen : candidates;
  const lines: string[] = [header];
  let totalLen = header.length;

  for (const item of pool) {
    const line = `- [${MEDIA_LABEL_MAP[item.source]} ${formatTranscriptTimestamp(item.segment.startSeconds)}] ${item.segment.text}`;
    if (totalLen + line.length + 1 > maxChars) {
      if (lines.length === 1) {
        lines.push(line.slice(0, Math.max(40, maxChars - totalLen - 4)) + '…');
      }
      break;
    }
    lines.push(line);
    totalLen += line.length + 1;
  }

  return lines.join('\n');
}

export async function buildLessonMediaPromptContext(
  lessonIdOrRouteSegment: string,
  options?: { query?: string; maxChars?: number; preferredSources?: LessonMediaContextKey[] },
): Promise<string> {
  const ctx = await loadLessonMediaAIContext(lessonIdOrRouteSegment);
  if (!ctx) return '';
  return selectRelevantMediaPromptContext(ctx, options);
}
