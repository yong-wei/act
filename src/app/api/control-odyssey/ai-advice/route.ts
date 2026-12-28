import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getServerAuthSession } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';
import {
  AiAdviceConflictError,
  AiAdviceGenerationError,
  InsufficientCreditsError,
  InvalidAccountOperationError,
  requestOdysseyAiAdvice,
} from '@/features/control-odyssey/server/public-api';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_BODY_BYTES = 32 * 1024;

async function readBoundedText(request: Request, maxBytes: number): Promise<string | null> {
  if (!request.body) {
    const text = await request.text();
    return Buffer.byteLength(text, 'utf8') > maxBytes ? null : text;
  }
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel().catch(() => {});
          return null;
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8');
}

const aiAdviceSchema = z.object({
  levelId: z.string().trim().min(1).max(64),
  tier: z.enum(['bronze', 'silver', 'gold']),
  contextType: z.enum(['config', 'result']),
  requestId: z.string().trim().min(1).max(128).optional(),
  currentConfig: z.record(z.string(), z.unknown()).optional(),
  metrics: z
    .object({
      maxOvershoot: z.number().finite(),
      steadyError: z.number().finite(),
      avgRelativeError: z.number().finite(),
      settlingTime: z.number().finite(),
      controlEnergy: z.number().finite().optional(),
      controlSmoothness: z.number().finite().optional(),
    })
    .optional(),
  collisionSummary: z
    .object({
      causeCode: z.string().max(64).optional(),
      title: z.string().max(200).optional(),
      explanation: z.string().max(1000).optional(),
      worldX: z.number().finite().optional(),
    })
    .optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return NextResponse.json({ error: '未授权，请先登录。' }, { status: 401 });
    }

    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_BODY_BYTES) {
        return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
      }
    }

    const rawText = await readBoundedText(request, MAX_BODY_BYTES);
    if (rawText === null) {
      return NextResponse.json({ error: 'Payload too large' }, { status: 413 });
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
    }

    const parsed = aiAdviceSchema.safeParse(rawBody);
    if (!parsed.success) {
      const tooLarge = parsed.error.issues.some((issue) => issue.code === 'too_big');
      return NextResponse.json(
        {
          error: tooLarge ? 'Payload too large' : 'Invalid payload',
          details: parsed.error.flatten(),
        },
        { status: tooLarge ? 413 : 400 },
      );
    }

    const quota = await checkRateLimitOrQuota({
      key: buildRateLimitKey('control-odyssey-ai-advice', request, session.user.id),
      windowMs: 60 * 1000,
      maxRequests: Number(process.env.ODYSSEY_AI_RATE_LIMIT_MAX || 12),
      dailyQuota: Number(process.env.ODYSSEY_AI_DAILY_QUOTA || 80),
      blockDuration: 60 * 1000,
    });
    if (!quota.allowed) {
      return NextResponse.json(
        {
          error: 'RATE_LIMIT_EXCEEDED',
          message: '请求过于频繁，请稍后再试。',
          retryAfter: quota.retryAfter ?? 60,
        },
        {
          status: 429,
          headers: quota.retryAfter ? { 'Retry-After': String(quota.retryAfter) } : undefined,
        },
      );
    }

    const result = await requestOdysseyAiAdvice(session.user.id, parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    if (error instanceof InsufficientCreditsError) {
      return NextResponse.json(
        { error: 'INSUFFICIENT_CREDITS', message: error.message },
        { status: 400 },
      );
    }
    if (error instanceof InvalidAccountOperationError) {
      return NextResponse.json(
        { error: 'INVALID_REQUEST', message: error.message },
        { status: 400 },
      );
    }
    if (error instanceof AiAdviceConflictError) {
      return NextResponse.json(
        { error: 'AI_REQUEST_IN_PROGRESS', message: error.message },
        { status: 409 },
      );
    }
    if (error instanceof AiAdviceGenerationError) {
      return NextResponse.json(
        {
          error: 'AI_SERVICE_FAILED',
          message: error.message,
          refunded: error.refunded,
          credits: error.credits,
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: 'INTERNAL_ERROR', message: error instanceof Error ? error.message : 'Unknown error' },
      { status: 500 },
    );
  }
}
