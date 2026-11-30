import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getLaunchpadCatalog, loadPbg } from '@/features/learning-path-v2/index-loader';
import { parseCustomGoalIntentWithLlm } from '@/features/learning-path-v2/llm-enhancer';
import {
  createPathV2,
  listUserPathsV2,
} from '@/features/learning-path-v2/repository';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

const CreatePathSchema = z.object({
  entryMode: z.enum(['vessel', 'course-volume', 'weakness', 'custom-intent']),
  archetype: z
    .enum(['pbl-engineering', 'systematic-mastery', 'diagnostic-sprint'])
    .optional(),
  sessionMinutes: z.union([z.literal(25), z.literal(45), z.literal(90)]).optional(),
  vesselKey: z
    .enum(['destroyer', 'cruise', 'container', 'lng', 'drilling', 'icebreaker', 'dredger'])
    .optional(),
  volumeId: z.string().min(1).max(32).optional(),
  customGoalText: z.string().min(1).max(300).optional(),
  targetSkillUnitIds: z.array(z.string()).max(12).optional(),
});

export async function GET() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const catalog = getLaunchpadCatalog();
  const pbg = loadPbg();
  const { isSandbox, paths, signals } = await listUserPathsV2(
    session.user.id,
    session.user.role,
  );

  const skillTitleMap = new Map(pbg.skillUnits.map((u) => [u.id, u.title]));
  const weakPreview = signals.weakestSkillUnitIds.slice(0, 5).map((id) => ({
    id,
    title: skillTitleMap.get(id) ?? id,
    reasons: signals.skillSignals[id]?.weakReasons ?? [],
  }));

  return NextResponse.json({
    isSandbox,
    role: session.user.role,
    paths,
    catalog,
    signalSummary: {
      coldStartStage: signals.coldStartStage,
      totalEvidenceCount: signals.totalEvidenceCount,
      weakPreview,
      strongCount: signals.strongSkillUnitIds.length,
    },
  });
}

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '请先登录' }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = CreatePathSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: '请求参数无效', issues: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const input = parsed.data;
  let planInput: Parameters<typeof createPathV2>[2] = {
    entryMode: input.entryMode,
    archetype: input.archetype,
    sessionMinutes: input.sessionMinutes,
    vesselKey: input.vesselKey,
    volumeId: input.volumeId,
    customGoalText: input.customGoalText,
    targetSkillUnitIds: input.targetSkillUnitIds,
  };

  if (
    input.entryMode === 'custom-intent' &&
    input.customGoalText &&
    (!input.targetSkillUnitIds || input.targetSkillUnitIds.length === 0)
  ) {
    const pbg = loadPbg();
    const intent = await parseCustomGoalIntentWithLlm(input.customGoalText, pbg);
    planInput = {
      entryMode: 'custom-intent',
      archetype: input.archetype ?? intent.suggestedArchetype,
      sessionMinutes: input.sessionMinutes ?? 45,
      vesselKey: intent.vesselKey,
      volumeId: intent.volumeId,
      customGoalText: input.customGoalText,
      targetSkillUnitIds: intent.skillUnitIds,
      preferredTitle: `${intent.focusLabel} · 定制路线`,
    };
  }

  const created = await createPathV2(session.user.id, session.user.role, planInput);
  return NextResponse.json({ path: created }, { status: 201 });
}
