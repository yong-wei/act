import { buildLessonHandoutPdfFilename } from '@/lib/lesson-artifact-names';

function trimTrailingSlash(value: string | undefined) {
  return (value ?? '').replace(/\/+$/, '');
}

export function buildLessonHandoutPrintPath(
  lessonId: string,
  options?: { sessionId?: string; internalExportToken?: string },
) {
  const params = new URLSearchParams();
  if (options?.sessionId && options.sessionId !== 'demo') {
    params.set('sessionId', options.sessionId);
  }
  if (options?.internalExportToken) {
    params.set('internalExportToken', options.internalExportToken);
  }
  const qs = params.toString();
  return `/interactive-learning/lessons/${lessonId}/handout-print${qs ? `?${qs}` : ''}`;
}

export function buildLessonHandoutPrintUrl({
  origin,
  lessonId,
  sessionId,
  internalExportToken,
}: {
  origin?: string;
  lessonId: string;
  sessionId?: string;
  internalExportToken?: string;
}) {
  return `${trimTrailingSlash(origin)}${buildLessonHandoutPrintPath(lessonId, { sessionId, internalExportToken })}`;
}

export function buildLessonHandoutPdfApiPath(lessonId: string, sessionId?: string) {
  const qs = sessionId && sessionId !== 'demo' ? `?sessionId=${encodeURIComponent(sessionId)}` : '';
  return `/api/course-runtime/lessons/${lessonId}/handout-pdf${qs}`;
}

export function buildLessonHandoutPdfAssetPath(lessonId: string) {
  return `/course-runtime/lessons/${lessonId}/${buildLessonHandoutPdfFilename(lessonId)}`;
}

export function resolveHandoutAssetUrl(
  source: string,
  {
    origin,
    lessonId,
  }: {
    origin?: string;
    lessonId: string;
  },
) {
  if (!source) return source;
  if (/^(?:[a-z]+:)?\/\//i.test(source) || source.startsWith('data:') || source.startsWith('blob:')) {
    return source;
  }

  const normalizedOrigin = trimTrailingSlash(origin);
  if (source.startsWith('/')) {
    return `${normalizedOrigin}${source}`;
  }

  if (source.startsWith('../media/processed/')) {
    const filename = source.slice('../media/processed/'.length);
    return `${normalizedOrigin}/course-runtime/lessons/${lessonId}/media/${filename}`;
  }

  const normalizedSource = source.replace(/^\.?\//, '');
  return `${normalizedOrigin}/course-runtime/lessons/${lessonId}/${normalizedSource}`;
}
