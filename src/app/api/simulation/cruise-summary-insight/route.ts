import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { z } from 'zod';
import { getConfiguredAIModel, isConfiguredAIServiceAvailable } from '@/lib/ai/provider-runtime';
import { getServerAuthSession } from '@/lib/auth';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';

export const runtime = 'nodejs';
export const maxDuration = 300;

const teacherInsightSchema = z.object({
  mode: z.literal('teacher'),
  classGoalAttainment: z.number().finite().min(0).max(100),
  joinedCount: z.number().int().min(0).max(10000),
  submitCount: z.number().int().min(0).max(10000),
  abilityStats: z.array(z.object({
    abilityPoint: z.string().trim().min(1).max(80),
    accuracy: z.number().finite().min(0).max(100),
  })).max(20),
});

const studentInsightSchema = z.object({
  mode: z.literal('student'),
  studentName: z.string().trim().min(1).max(80),
  precheckScore: z.number().finite().min(0).max(100),
  consistencyScore: z.number().finite().min(0).max(100),
  weakestAbility: z.string().trim().min(1).max(120),
});

const insightPayloadSchema = z.discriminatedUnion('mode', [
  teacherInsightSchema,
  studentInsightSchema,
]);

type InsightPayload = z.infer<typeof insightPayloadSchema>;

function buildFallback(payload: InsightPayload): string {
  if (payload.mode === 'teacher') {
    const weakest = [...payload.abilityStats].sort((a, b) => a.accuracy - b.accuracy)[0];
    return `本节课整体达成度 ${payload.classGoalAttainment}%。建议下一轮优先补强“${weakest?.abilityPoint ?? '工程约束表达'}”，并针对未提交学生安排一次补测。`;
  }
  return `${payload.studentName} 的一致性表现为 ${payload.consistencyScore}%。建议优先强化“${payload.weakestAbility}”，再进行一次小步迭代验证。`;
}

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const parsed = insightPayloadSchema.safeParse(rawBody);
  if (!parsed.success) {
    const tooLarge = parsed.error.issues.some((issue) => issue.code === 'too_big');
    return NextResponse.json(
      { error: tooLarge ? 'Payload too large' : 'Invalid payload', details: parsed.error.flatten() },
      { status: tooLarge ? 413 : 400 },
    );
  }
  const payload = parsed.data;

  const quota = await checkRateLimitOrQuota({
    key: buildRateLimitKey('cruise-summary-insight', request, session.user.id),
    windowMs: 60 * 1000,
    maxRequests: Number(process.env.CRUISE_INSIGHT_RATE_LIMIT_MAX || 20),
    dailyQuota: Number(process.env.CRUISE_INSIGHT_DAILY_QUOTA || 120),
    blockDuration: 60 * 1000,
  });
  if (!quota.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMIT_EXCEEDED', retryAfter: quota.retryAfter ?? 60 },
      {
        status: 429,
        headers: quota.retryAfter ? { 'Retry-After': String(quota.retryAfter) } : undefined,
      },
    );
  }

  try {
    if (!(await isConfiguredAIServiceAvailable())) {
      return NextResponse.json({ text: buildFallback(payload), source: 'fallback' });
    }

    const prompt =
      payload.mode === 'teacher'
        ? `你是控制课程教研助教。基于以下课堂数据生成一段中文洞察（60字以内，务实）：
班级达成度=${payload.classGoalAttainment}%
已加入=${payload.joinedCount}，已提交前测=${payload.submitCount}
能力统计=${payload.abilityStats.map((item) => `${item.abilityPoint}:${item.accuracy.toFixed(1)}%`).join('；')}
要求：先指出最需要关注的一项能力，再给出一条可执行的下一步教学建议。`
        : `你是控制课程学习助教。基于以下数据给学生一句中文洞察（50字以内，务实）：
学生=${payload.studentName}
前测得分=${payload.precheckScore}%
一致性得分=${payload.consistencyScore}%
薄弱能力=${payload.weakestAbility}
要求：先评价当前状态，再给出一条下一步改进建议。`;

    const generated = await generateText({
      model: await getConfiguredAIModel(),
      prompt,
      temperature: 0.2,
      maxOutputTokens: 160,
    });

    return NextResponse.json({ text: generated.text.trim(), source: 'llm' });
  } catch (error) {
    console.error('Cruise summary insight generation failed', error);
    return NextResponse.json({ text: '课堂洞察暂不可用，请按薄弱能力点继续迭代。', source: 'fallback' }, { status: 200 });
  }
}
