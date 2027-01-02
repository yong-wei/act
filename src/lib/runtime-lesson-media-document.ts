import {
  isLessonHandoutMarkdownFilename,
} from '@/lib/lesson-artifact-names';

export type RuntimeLessonMediaKind = 'video' | 'audio' | 'slides' | 'pdf' | 'other';
export type RuntimeLessonMediaAccessMode = 'dialog' | 'new_tab';
export type RuntimeLessonMediaEmbedMode = 'iframe' | 'none';
export type RuntimeLessonMediaStatus = 'ready' | 'pending';

export interface RuntimeLessonMediaResource {
  id: string;
  title: string;
  filename: string;
  kind: RuntimeLessonMediaKind;
  url: string | null;
  legacyUrl?: string | null;
  objectKey?: string;
  sha256?: string;
  sizeBytes?: number;
  accessMode: RuntimeLessonMediaAccessMode;
  embedMode: RuntimeLessonMediaEmbedMode;
  status: RuntimeLessonMediaStatus;
  featured: boolean;
}

export interface RuntimeLessonMediaDocument {
  handoutSummary: string | null;
  mediaResources: RuntimeLessonMediaResource[];
}

function filenameExtension(filename: string) {
  const name = filename.split('/').at(-1) ?? filename;
  const dot = name.lastIndexOf('.');
  return dot >= 0 ? name.slice(dot).toLowerCase() : '';
}

function inferRuntimeMediaKind(filename: string): RuntimeLessonMediaKind {
  const ext = filenameExtension(filename);
  if (ext === '.mp4' || ext === '.webm') return 'video';
  if (ext === '.m4a' || ext === '.mp3' || ext === '.wav') return 'audio';
  if (ext === '.pdf' && /(^|[-_])slides(?:[-_.]|$)/i.test(filename.split('/').at(-1) ?? filename)) return 'slides';
  if (ext === '.pdf') return 'pdf';
  return 'other';
}

function normalizeRuntimeMediaId(filename: string) {
  return filename.replace(/\.[^.]+$/, '');
}

function isRuntimeMediaFilename(filename: string) {
  return [
    '.mp4',
    '.webm',
    '.m4a',
    '.mp3',
    '.wav',
    '.pdf',
    '.png',
    '.jpg',
    '.jpeg',
    '.svg',
    '.gif',
    '.webp',
  ].includes(filenameExtension(filename));
}

export function parseRuntimeLessonMediaIndex(markdown: string): RuntimeLessonMediaResource[] {
  return parseRuntimeLessonMediaDocument(markdown).mediaResources;
}

export function parseRuntimeLessonMediaDocument(markdown: string): RuntimeLessonMediaDocument {
  const resources: RuntimeLessonMediaResource[] = [];
  const seenFilenames = new Set<string>();
  const lines = markdown.split(/\r?\n/);
  let currentFilename: string | null = null;
  let currentTitle: string | null = null;
  let currentUrl: string | null = null;
  let currentSuperseded = false;
  let handoutSummary: string | null = null;
  let inHandoutSection = false;

  const flushCurrent = () => {
    if (!currentFilename) return;
    const kind = inferRuntimeMediaKind(currentFilename);
    if (
      currentSuperseded ||
      isLessonHandoutMarkdownFilename(currentFilename) ||
      seenFilenames.has(currentFilename)
    ) {
      currentFilename = null;
      currentTitle = null;
      currentUrl = null;
      currentSuperseded = false;
      return;
    }
    seenFilenames.add(currentFilename);
    resources.push({
      id: normalizeRuntimeMediaId(currentFilename),
      title: currentTitle ?? currentFilename,
      filename: currentFilename,
      kind,
      url: currentUrl,
      accessMode: kind === 'pdf' || kind === 'slides' ? 'new_tab' : 'dialog',
      embedMode: kind === 'pdf' || kind === 'slides' ? 'none' : 'iframe',
      status: currentUrl ? 'ready' : 'pending',
      featured: currentFilename.includes('-course.'),
    });
    currentFilename = null;
    currentTitle = null;
    currentUrl = null;
    currentSuperseded = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    const heading = line.match(/^#{1,6}\s+(.+)$/);
    if (heading) {
      flushCurrent();
      const filename = heading[1].trim();
      if (!isRuntimeMediaFilename(filename) && !isLessonHandoutMarkdownFilename(filename)) {
        currentFilename = null;
        currentTitle = null;
        currentUrl = null;
        currentSuperseded = false;
        inHandoutSection = false;
        continue;
      }
      currentFilename = filename;
      currentTitle = null;
      currentUrl = null;
      currentSuperseded = false;
      inHandoutSection = isLessonHandoutMarkdownFilename(currentFilename);
      continue;
    }
    if (inHandoutSection) {
      if (line) handoutSummary = handoutSummary ? `${handoutSummary} ${line}` : line;
      continue;
    }
    if (currentFilename && /^(?:-\s*)?status\s*:\s*superseded_pending_regeneration\b/i.test(line)) {
      currentSuperseded = true;
      continue;
    }
    if (currentFilename && !currentTitle && line.startsWith('- ')) {
      currentTitle = line.slice(2).trim();
      continue;
    }
    if (currentFilename && !currentUrl && /^https?:\/\//i.test(line)) currentUrl = line;
  }

  flushCurrent();
  return { handoutSummary, mediaResources: resources };
}
