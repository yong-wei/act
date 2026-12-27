import { redisClient } from '@/lib/redis-client';

/**
 * 限流器
 *
 * 用于防止 API 过载和错误风暴
 * - 基于内存的滑动窗口限流，支持 Redis 分布式回退与每日配额控制
 * - 支持按用户、IP、端点限流
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
  windowMs: number;
}

interface RateLimitOptions {
  windowMs: number;      // 时间窗口 (毫秒)
  maxRequests: number;   // 窗口内最大请求数
  blockDuration?: number; // 超限后封禁时长 (毫秒)
}

export interface QuotaCheckOptions extends RateLimitOptions {
  key: string;
  dailyQuota?: number;
}

export interface QuotaCheckResult {
  allowed: boolean;
  remaining: number;
  resetTime: number;
  retryAfter?: number;
  reason?: 'rate_limit' | 'daily_quota';
  dailyRemaining?: number;
}

class RateLimiter {
  private store: Map<string, RateLimitEntry> = new Map();
  private cleanupTimer: NodeJS.Timeout | null = null;

  constructor(private defaultOptions: RateLimitOptions = {
    windowMs: 60000,      // 1分钟
    maxRequests: 100,     // 100请求/分钟
    blockDuration: 60000, // 封禁1分钟
  }) {
    this.startCleanup();
  }

  /**
   * 检查是否允许请求
   */
  check(key: string, options?: Partial<RateLimitOptions>): {
    allowed: boolean;
    remaining: number;
    resetTime: number;
    retryAfter?: number;
  } {
    const opts = { ...this.defaultOptions, ...options };
    const now = Date.now();

    let entry = this.store.get(key);

    // 新条目或已过期的条目
    if (!entry || now > entry.resetTime) {
      entry = {
        count: 1,
        resetTime: now + opts.windowMs,
        windowMs: opts.windowMs,
      };
      this.store.set(key, entry);
      return {
        allowed: true,
        remaining: opts.maxRequests - 1,
        resetTime: entry.resetTime,
      };
    }

    // 检查是否被封禁
    if (entry.count < 0) {
      const retryAfterMs = Math.max(0, entry.resetTime - now);
      return {
        allowed: false,
        remaining: 0,
        resetTime: entry.resetTime,
        retryAfter: Math.max(1, Math.ceil(retryAfterMs / 1000)),
      };
    }

    // 检查是否超限
    if (entry.count >= opts.maxRequests) {
      // 封禁处理
      if (opts.blockDuration) {
        entry.count = -1;
        entry.resetTime = now + opts.blockDuration;
      }
      return {
        allowed: false,
        remaining: 0,
        resetTime: entry.resetTime,
        retryAfter: opts.blockDuration
          ? Math.max(1, Math.ceil(opts.blockDuration / 1000))
          : Math.max(1, Math.ceil((entry.resetTime - now) / 1000)),
      };
    }

    // 允许请求，计数增加
    entry.count++;
    return {
      allowed: true,
      remaining: opts.maxRequests - entry.count,
      resetTime: entry.resetTime,
    };
  }

  /**
   * 消费一个请求配额
   */
  consume(key: string, options?: Partial<RateLimitOptions>): {
    allowed: boolean;
    remaining: number;
    resetTime: number;
    retryAfter?: number;
  } {
    return this.check(key, options);
  }

  /**
   * 获取当前状态
   */
  getStatus(key: string): {
    count: number;
    resetTime: number;
    blocked: boolean;
  } | null {
    const entry = this.store.get(key);
    if (!entry) return null;

    return {
      count: Math.abs(entry.count),
      resetTime: entry.resetTime,
      blocked: entry.count < 0,
    };
  }

  /**
   * 重置特定 key
   */
  reset(key: string): boolean {
    return this.store.delete(key);
  }

  /**
   * 清理过期条目
   */
  private cleanup(): void {
    const now = Date.now();
    Array.from(this.store.entries()).forEach(([key, entry]) => {
      if (now > entry.resetTime) {
        this.store.delete(key);
      }
    });
  }

  /**
   * 启动定时清理
   */
  private startCleanup(): void {
    this.cleanupTimer = setInterval(() => {
      this.cleanup();
    }, 60000); // 每分钟清理一次
    if (typeof this.cleanupTimer.unref === 'function') {
      this.cleanupTimer.unref();
    }
  }

  /**
   * 停止清理
   */
  stop(): void {
    if (this.cleanupTimer) {
      clearInterval(this.cleanupTimer);
      this.cleanupTimer = null;
    }
  }

  /**
   * 获取统计信息
   */
  getStats(): {
    totalKeys: number;
    blockedKeys: number;
  } {
    let blocked = 0;
    Array.from(this.store.values()).forEach((entry) => {
      if (entry.count < 0) blocked++;
    });
    return {
      totalKeys: this.store.size,
      blockedKeys: blocked,
    };
  }
}

// 全局限流器实例
export const rateLimiter = new RateLimiter();

// 课堂 API 专用限流器（更严格）
export const classroomRateLimiter = new RateLimiter({
  windowMs: 10000,      // 10秒
  maxRequests: 30,      // 30请求/10秒
  blockDuration: 30000, // 封禁30秒
});

// 事件上报限流器
export const eventRateLimiter = new RateLimiter({
  windowMs: 60000,      // 1分钟
  maxRequests: 200,     // 200请求/分钟
  blockDuration: 60000, // 封禁1分钟
});

// 高风险端点专用内存限流器回退实例
export const highRiskEndpointRateLimiter = new RateLimiter({
  windowMs: 60000,
  maxRequests: 30,
  blockDuration: 60000,
});

const dailyQuotaFallbackStore = new Map<string, { count: number; resetTime: number }>();

function getUtcDayBucket(nowMs: number): { dayKey: string; resetTime: number; ttlSeconds: number } {
  const date = new Date(nowMs);
  const dayKey = date.toISOString().slice(0, 10);
  const tomorrow = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 1);
  return {
    dayKey,
    resetTime: tomorrow,
    ttlSeconds: Math.max(1, Math.ceil((tomorrow - nowMs) / 1000)),
  };
}

export function extractClientIp(request: Request): string {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first.slice(0, 64);
  }
  const realIp = request.headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);
  return 'unknown-ip';
}

export function buildRateLimitKey(
  namespace: string,
  request: Request,
  userId?: string | null,
): string {
  const actorPart = userId ? `user:${userId}` : `ip:${extractClientIp(request)}`;
  return `rl:${namespace}:${actorPart}`;
}

function canUseRedisRateLimit(): boolean {
  return (
    process.env.NODE_ENV !== 'test'
    && !process.env.VITEST
    && Boolean(process.env.REDIS_URL)
    && redisClient.isReady()
  );
}

export async function checkRateLimitOrQuota(
  options: QuotaCheckOptions,
): Promise<QuotaCheckResult> {
  const now = Date.now();
  const windowSeconds = Math.max(1, Math.ceil(options.windowMs / 1000));
  const daily = options.dailyQuota && options.dailyQuota > 0
    ? getUtcDayBucket(now)
    : null;

  if (canUseRedisRateLimit()) {
    const client = redisClient.getClient();
    if (client) {
      try {
        const blockKey = `${options.key}:blocked`;
        const blockTtl = await client.ttl(blockKey);
        if (blockTtl > 0) {
          return {
            allowed: false,
            remaining: 0,
            resetTime: now + blockTtl * 1000,
            retryAfter: blockTtl,
            reason: 'rate_limit',
          };
        }

        const windowKey = `${options.key}:win:${Math.floor(now / options.windowMs)}`;
        const count = await client.incr(windowKey);
        if (count === 1) {
          await client.expire(windowKey, windowSeconds);
        }
        if (count > options.maxRequests) {
          const blockSeconds = options.blockDuration
            ? Math.max(1, Math.ceil(options.blockDuration / 1000))
            : windowSeconds;
          if (options.blockDuration) {
            await client.set(blockKey, '1', 'EX', blockSeconds);
          }
          return {
            allowed: false,
            remaining: 0,
            resetTime: now + blockSeconds * 1000,
            retryAfter: blockSeconds,
            reason: 'rate_limit',
          };
        }

        let dailyRemaining: number | undefined;
        if (daily && options.dailyQuota) {
          const dailyKey = `${options.key}:day:${daily.dayKey}`;
          const dailyCount = await client.incr(dailyKey);
          if (dailyCount === 1) {
            await client.expire(dailyKey, daily.ttlSeconds);
          }
          if (dailyCount > options.dailyQuota) {
            return {
              allowed: false,
              remaining: Math.max(0, options.maxRequests - count),
              resetTime: daily.resetTime,
              retryAfter: daily.ttlSeconds,
              reason: 'daily_quota',
              dailyRemaining: 0,
            };
          }
          dailyRemaining = Math.max(0, options.dailyQuota - dailyCount);
        }

        return {
          allowed: true,
          remaining: Math.max(0, options.maxRequests - count),
          resetTime: (Math.floor(now / options.windowMs) + 1) * options.windowMs,
          ...(dailyRemaining !== undefined ? { dailyRemaining } : {}),
        };
      } catch (error) {
        console.warn('[RateLimiter] Redis fallback to memory:', error);
      }
    }
  }

  // In-memory fallback
  const windowResult = highRiskEndpointRateLimiter.check(options.key, {
    windowMs: options.windowMs,
    maxRequests: options.maxRequests,
    blockDuration: options.blockDuration,
  });
  if (!windowResult.allowed) {
    return {
      ...windowResult,
      reason: 'rate_limit',
    };
  }

  let dailyRemaining: number | undefined;
  if (daily && options.dailyQuota) {
    const dailyKey = `${options.key}:day:${daily.dayKey}`;
    const existing = dailyQuotaFallbackStore.get(dailyKey);
    const entry = !existing || now > existing.resetTime
      ? { count: 1, resetTime: daily.resetTime }
      : { count: existing.count + 1, resetTime: existing.resetTime };
    dailyQuotaFallbackStore.set(dailyKey, entry);

    if (entry.count > options.dailyQuota) {
      return {
        allowed: false,
        remaining: windowResult.remaining,
        resetTime: entry.resetTime,
        retryAfter: daily.ttlSeconds,
        reason: 'daily_quota',
        dailyRemaining: 0,
      };
    }
    dailyRemaining = Math.max(0, options.dailyQuota - entry.count);
  }

  return {
    ...windowResult,
    ...(dailyRemaining !== undefined ? { dailyRemaining } : {}),
  };
}

export function resetQuotaFallbackForTests(keyPrefix?: string): void {
  if (!keyPrefix) {
    dailyQuotaFallbackStore.clear();
    return;
  }
  for (const key of Array.from(dailyQuotaFallbackStore.keys())) {
    if (key.startsWith(keyPrefix)) {
      dailyQuotaFallbackStore.delete(key);
    }
  }
  highRiskEndpointRateLimiter.reset(keyPrefix);
}

// 类型导出
export type { RateLimitOptions };
export { RateLimiter };
