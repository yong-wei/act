import { NextResponse } from 'next/server';
import { z } from 'zod';

import { ControlEngineFailure, controlEngineHttpStatus } from '@/lib/control-engine';
import { computeVirtualSimulationServerStep } from '@/lib/control-engine/server';
import { getServerAuthSession } from '@/lib/auth';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';

const cruiseComfortRequestSchema = z.object({
  objectives: z.object({
    comfortWeight: z.number().finite().min(0).max(100),
    performanceWeight: z.number().finite().min(0).max(100),
    energyWeight: z.number().finite().min(0).max(100),
  }),
  metrics: z.object({
    msi: z.number().finite().min(0).max(1e6),
    settlingTime: z.number().finite().min(0).max(1e6),
    overshoot: z.number().finite().min(0).max(1e6),
    finPower: z.number().finite().min(0).max(1e9),
  }),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const quota = await checkRateLimitOrQuota({
    key: buildRateLimitKey('virtual-analysis:cruise-comfort', request, session.user.id),
    windowMs: 60 * 1000,
    maxRequests: Number(process.env.VIRTUAL_ANALYSIS_RATE_LIMIT_MAX || 60),
    blockDuration: 30 * 1000,
  });
  if (!quota.allowed) {
    return NextResponse.json(
      { error: 'RATE_LIMIT_EXCEEDED', retryAfter: quota.retryAfter ?? 30 },
      {
        status: 429,
        headers: quota.retryAfter ? { 'Retry-After': String(quota.retryAfter) } : undefined,
      },
    );
  }

  try {
    const rawBody = await request.json();
    const parsed = cruiseComfortRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '邮轮舒适度分析参数无效', message: '请求参数格式或数值范围不合法' },
        { status: 400 },
      );
    }

    const result = computeVirtualSimulationServerStep({
      modelId: 'cruise_comfort_analysis',
      objectives: parsed.data.objectives,
      metrics: parsed.data.metrics,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ControlEngineFailure) {
      return NextResponse.json(
        { error: '邮轮舒适度分析失败', message: error.message, state: error.state },
        { status: controlEngineHttpStatus(error) },
      );
    }
    return NextResponse.json(
      {
        error: '邮轮舒适度分析失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 400 }
    );
  }
}
