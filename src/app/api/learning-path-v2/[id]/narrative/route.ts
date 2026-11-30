import { NextResponse } from 'next/server';

import { generatePathNarrativeSilently } from '@/features/learning-path-v2/llm-enhancer';
import {
  cachePathNarrativeV2,
  getPathV2WithSync,
} from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

/**
 * Generates LLM narrative copy asynchronously in the background.
 * Always returns HTTP 200 cleanly on unconfigured/failed LLM calls so frontend perceives zero failure.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ status: 'unavailable', narrative: null }, { status: 200 });
    }

    const { id } = await context.params;
    const loaded = await getPathV2WithSync(id, session.user.id);
    if (!loaded) {
      return NextResponse.json({ status: 'unavailable', narrative: null }, { status: 200 });
    }

    if (loaded.record.narrative) {
      return NextResponse.json({ status: 'ready', narrative: loaded.record.narrative });
    }

    const generated = await generatePathNarrativeSilently(
      loaded.record.title,
      loaded.record.payload,
    );
    if (!generated) {
      return NextResponse.json({ status: 'unavailable', narrative: null }, { status: 200 });
    }

    await cachePathNarrativeV2(id, session.user.id, generated);
    return NextResponse.json({ status: 'ready', narrative: generated });
  } catch {
    return NextResponse.json({ status: 'unavailable', narrative: null }, { status: 200 });
  }
}
