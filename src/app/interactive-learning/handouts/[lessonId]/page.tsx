import { notFound } from 'next/navigation';

import { InteractiveHandoutReader } from '@/features/interactive/handout-reader/interactive-handout-reader';
import { resolveServerHandoutPageProps } from '@/lib/interactive-handout/handout-page-security';
import {
  loadInteractiveHandoutBookIndex,
  loadInteractiveHandoutDocument,
} from '@/lib/interactive-handout/loader';
import { HANDOUT_LESSON_META } from '@/lib/interactive-handout/volumes';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return HANDOUT_LESSON_META.map((item) => ({ lessonId: item.lessonId }));
}

function readSingleParam(val: string | string[] | undefined): string | undefined {
  const s = Array.isArray(val) ? val[0] : val;
  const trimmed = s?.trim();
  return trimmed || undefined;
}

function sanitizeSafeInternalReturn(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return raw;
  }
  return undefined;
}

export default async function InteractiveHandoutDetailPage(props: {
  params: Promise<{ lessonId: string }>;
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { lessonId } = await props.params;
  const search = props.searchParams ? await props.searchParams : {};

  const [doc, bookIndex] = await Promise.all([
    loadInteractiveHandoutDocument(lessonId),
    loadInteractiveHandoutBookIndex(),
  ]);

  if (!doc) {
    notFound();
  }

  const security = await resolveServerHandoutPageProps({
    lessonId,
    doc,
    sessionId: readSingleParam(search.sessionId),
  });

  return (
    <InteractiveHandoutReader
      document={security.document}
      bookIndex={bookIndex}
      initialStepId={readSingleParam(search.step)}
      returnTo={sanitizeSafeInternalReturn(readSingleParam(search.returnTo))}
      pathId={readSingleParam(search.pathId)}
      nodeId={readSingleParam(search.nodeId)}
      sessionId={security.sessionId}
      antiSpoiler={security.antiSpoiler}
      deepDiveLocked={security.deepDiveLocked}
      initialCompanion={readSingleParam(search.companion)}
    />
  );
}
