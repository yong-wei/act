import { NextResponse } from 'next/server';

import { getServerAuthSession } from '@/lib/auth';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';
import { isSketchPlotId } from '@/features/ilab/sketch-plots';
import { recognizeSketch, type SketchRecognitionContext } from '@/features/ilab/sketch-recognition';
import { reviewCruiseFaultSketch } from '@/features/ilab/cruise-fault-sketch';

export const dynamic = 'force-dynamic';

const MAX_SKETCH_IMAGE_BYTES = 2 * 1024 * 1024;

function clipText(value: unknown, maxLen: number): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim().slice(0, maxLen);
  return trimmed || undefined;
}

function parseContext(raw: unknown): SketchRecognitionContext | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const record = raw as Record<string, unknown>;
  const context: SketchRecognitionContext = {};
  if (record.mode === 'analysis' || record.mode === 'prediction') {
    context.mode = record.mode;
  }
  if (typeof record.plotId === 'string' && isSketchPlotId(record.plotId)) {
    context.plotId = record.plotId;
  }
  const vesselKey = clipText(record.vesselKey, 80);
  if (vesselKey) context.vesselKey = vesselKey;
  const vesselTitle = clipText(record.vesselTitle, 120);
  if (vesselTitle) context.vesselTitle = vesselTitle;
  if (typeof record.stepSeq === 'number' && Number.isFinite(record.stepSeq)) {
    context.stepSeq = Math.floor(record.stepSeq);
  }
  const stepTitle = clipText(record.stepTitle, 120);
  if (stepTitle) context.stepTitle = stepTitle;
  const promptFocus = clipText(record.promptFocus, 240);
  if (promptFocus) context.promptFocus = promptFocus;
  const originId = clipText(record.originId, 80);
  if (originId) context.originId = originId;
  return Object.keys(context).length > 0 ? context : undefined;
}

export async function POST(request: Request) {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    return NextResponse.json({ error: '未授权' }, { status: 401 });
  }

  const quota = await checkRateLimitOrQuota({
    key: buildRateLimitKey('sketch-review', request, session.user.id),
    windowMs: 10 * 60 * 1000,
    maxRequests: Number(process.env.SKETCH_REVIEW_RATE_LIMIT_MAX || 20),
    dailyQuota: Number(process.env.SKETCH_REVIEW_DAILY_QUOTA || 100),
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

  let image = '';
  let context: SketchRecognitionContext | undefined;
  try {
    const body = await request.json() as { image?: unknown; context?: unknown; reviewProfile?: unknown };
    image = typeof body.image === 'string' ? body.image : '';
    if (Buffer.byteLength(image, 'utf8') > MAX_SKETCH_IMAGE_BYTES) {
      return NextResponse.json({ error: '手绘图体积过大，请缩小后重试。' }, { status: 413 });
    }
    context = parseContext(body.context);
    if (body.reviewProfile === 'cruise-fin-fault' && context?.stepSeq === 19 && context.plotId === 'time-response') {
      const result = await reviewCruiseFaultSketch(image);
      return result ? NextResponse.json(result) : NextResponse.json({ error: '无法读取本次手绘墨迹，请重画或重新核验。' }, { status: 422 });
    }
  } catch {
    return NextResponse.json({ error: '手绘图无法识别，请重画一张较小的图。' }, { status: 400 });
  }
  const recognition = await recognizeSketch({ image, context });
  if (!recognition.ok) return NextResponse.json({ error: recognition.message }, { status: 422 });
  return NextResponse.json({
    ...recognition.fields,
    ...(recognition.verdict.featureChecks ? { featureChecks: recognition.verdict.featureChecks } : {}),
    ...(recognition.verdict.socraticHint ? { socraticHint: recognition.verdict.socraticHint } : {}),
  });
}
