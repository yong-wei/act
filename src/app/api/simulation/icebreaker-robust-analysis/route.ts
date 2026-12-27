import { NextResponse } from 'next/server';
import { z } from 'zod';

import { ControlEngineFailure, controlEngineHttpStatus } from '@/lib/control-engine';
import { computeVirtualSimulationServerStep } from '@/lib/control-engine/server';
import { getServerAuthSession } from '@/lib/auth';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';

const robustAnalysisRequestSchema = z.object({
  uncertaintyRange: z.object({
    paramK: z.tuple([z.number().finite(), z.number().finite()]),
    paramT: z.tuple([z.number().finite(), z.number().finite()]),
  }),
  disturbanceScenarios: z.array(
    z.object({
      name: z.string().trim().min(1).max(120),
      intensity: z.number().finite().min(0).max(1000),
    }),
  ).min(1).max(32),
  sampleCount: z.number().int().min(1).max(500).optional(),
});

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const quota = await checkRateLimitOrQuota({
    key: buildRateLimitKey('virtual-analysis:icebreaker-robust', request, session.user.id),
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
    const parsed = robustAnalysisRequestSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: '破冰船鲁棒分析参数无效', message: '请求参数格式或数值范围不合法' },
        { status: 400 },
      );
    }

    const result = computeVirtualSimulationServerStep({
      modelId: 'icebreaker_robust_analysis',
      uncertaintyRange: parsed.data.uncertaintyRange,
      disturbanceScenarios: parsed.data.disturbanceScenarios,
      sampleCount: parsed.data.sampleCount,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof ControlEngineFailure) {
      return NextResponse.json(
        { error: '破冰船鲁棒分析失败', message: error.message, state: error.state },
        { status: controlEngineHttpStatus(error) },
      );
    }
    return NextResponse.json(
      {
        error: '破冰船鲁棒分析失败',
        message: error instanceof Error ? error.message : '未知错误',
      },
      { status: 400 }
    );
  }
}
