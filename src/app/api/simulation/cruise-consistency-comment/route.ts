import { NextResponse } from 'next/server';
import { generateText } from 'ai';
import { z } from 'zod';
import { getConfiguredAIModel, isConfiguredAIServiceAvailable } from '@/lib/ai/provider-runtime';
import { getServerAuthSession } from '@/lib/auth';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';

export const runtime = 'nodejs';
export const maxDuration = 300;

const consistencyCommentSchema = z.object({
  score: z.number().finite(),
  overshootPass: z.boolean(),
  settlePass: z.boolean(),
  accelPass: z.boolean(),
  target: z.object({
    overshoot: z.number().finite(),
    settlingTime: z.number().finite(),
    maxLateralAccel: z.number().finite(),
  }),
  result: z.object({
    overshoot: z.number().finite(),
    settlingTime: z.number().finite(),
    accel: z.number().finite(),
  }),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const quota = await checkRateLimitOrQuota({
    key: buildRateLimitKey('cruise-consistency-comment', request, session.user.id),
    windowMs: 60 * 1000,
    maxRequests: Number(process.env.CRUISE_COMMENT_RATE_LIMIT_MAX || 20),
    dailyQuota: Number(process.env.CRUISE_COMMENT_DAILY_QUOTA || 120),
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

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
  }

  const parsed = consistencyCommentSchema.safeParse(rawBody);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid payload', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const {
    score,
    overshootPass,
    settlePass,
    accelPass,
    target,
    result,
  } = parsed.data;

  try {
    if (!(await isConfiguredAIServiceAvailable())) {
      const fallback = score >= 80
        ? '目标与调参行为整体一致，建议围绕舒适约束做小范围参数微调。'
        : '目标与行为存在偏差，建议优先固定约束边界，再分步调整控制器参数。';
      return NextResponse.json({ text: fallback, source: 'fallback' });
    }

    const prompt = `你是控制课程助教。请基于一致性评分给出一句中文评语（40字以内，务实，不空话）。
评分=${score}
目标: 超调<=${target.overshoot}%，调节时间<=${target.settlingTime}s，侧向加速度<=${target.maxLateralAccel}g
结果: 超调=${result.overshoot}%，调节时间=${result.settlingTime}s，侧向加速度=${result.accel}g
子项: overshoot=${overshootPass} settle=${settlePass} accel=${accelPass}
输出要求：
1) 先一句评价（是否一致）。
2) 再给一个下一步建议（只一条）。`;

    const generated = await generateText({
      model: await getConfiguredAIModel(),
      prompt,
      temperature: 0.2,
      maxOutputTokens: 120,
    });

    return NextResponse.json({ text: generated.text.trim(), source: 'llm' });
  } catch (error) {
    console.error('Consistency comment generation failed', error);
    return NextResponse.json(
      { text: '一致性评语暂不可用，请先根据三项指标逐一修正。', source: 'fallback' },
      { status: 200 }
    );
  }
}
