import { appendFile, mkdir } from 'fs/promises';
import path from 'path';
import { z } from 'zod';
import { getServerAuthSession } from '@/lib/auth';
import { rethrowIfNextDynamicError } from '@/lib/nextjs-dynamic-error';
import { buildRateLimitKey, checkRateLimitOrQuota } from '@/lib/rate-limiter';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_FRONTEND_LOG_BYTES = 4096;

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

const frontendLogSchema = z.object({
  type: z.string().trim().min(1).max(64).optional(),
  content: z.string().trim().min(1).max(2048),
  context: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(request: Request) {
  try {
    const session = await getServerAuthSession();
    if (!session?.user?.id) {
      return new Response(JSON.stringify({ error: '未授权' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const contentLengthHeader = request.headers.get('content-length');
    if (contentLengthHeader) {
      const declaredBytes = Number(contentLengthHeader);
      if (Number.isFinite(declaredBytes) && declaredBytes > MAX_FRONTEND_LOG_BYTES) {
        return new Response(JSON.stringify({ error: 'Payload too large' }), {
          status: 413,
          headers: { 'Content-Type': 'application/json' },
        });
      }
    }

    const rawText = await readBoundedText(request, MAX_FRONTEND_LOG_BYTES);
    if (rawText === null) {
      return new Response(JSON.stringify({ error: 'Payload too large' }), {
        status: 413,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    let rawBody: unknown;
    try {
      rawBody = JSON.parse(rawText);
    } catch {
      return new Response(JSON.stringify({ error: 'Invalid log payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const parsed = frontendLogSchema.safeParse(rawBody);
    if (!parsed.success) {
      return new Response(JSON.stringify({ error: 'Invalid log payload' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const quota = await checkRateLimitOrQuota({
      key: buildRateLimitKey('frontend-log', request, session.user.id),
      windowMs: 60 * 1000,
      maxRequests: Number(process.env.FRONTEND_LOG_RATE_LIMIT_MAX || 60),
      blockDuration: 60 * 1000,
    });
    if (!quota.allowed) {
      return new Response(
        JSON.stringify({ error: 'RATE_LIMIT_EXCEEDED', retryAfter: quota.retryAfter ?? 60 }),
        {
          status: 429,
          headers: {
            'Content-Type': 'application/json',
            ...(quota.retryAfter ? { 'Retry-After': String(quota.retryAfter) } : {}),
          },
        },
      );
    }

    const entry = {
      ts: new Date().toISOString(),
      userId: session.user.id,
      type: parsed.data.type ?? 'frontend',
      content: parsed.data.content,
      context: parsed.data.context ?? null,
    };

    const logDir = path.join(process.cwd(), '.logs');
    await mkdir(logDir, { recursive: true });
    await appendFile(path.join(logDir, 'frontend.log'), `${JSON.stringify(entry)}\n`, 'utf8');

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  } catch (error) {
    rethrowIfNextDynamicError(error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}
