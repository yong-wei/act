import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  getServerAuthSession: vi.fn(),
  recognizeSketch: vi.fn(),
  isConfiguredAIServiceAvailable: vi.fn(),
  getConfiguredAIModel: vi.fn(),
  generateText: vi.fn(),
  computeVirtualSimulationServerStep: vi.fn(),
}));

vi.mock('@/lib/auth', () => ({
  getServerAuthSession: mocks.getServerAuthSession,
}));

vi.mock('@/features/ilab/sketch-recognition', () => ({
  recognizeSketch: mocks.recognizeSketch,
}));

vi.mock('@/features/ilab/cruise-fault-sketch', () => ({
  reviewCruiseFaultSketch: vi.fn(),
}));

vi.mock('@/lib/ai/provider-runtime', () => ({
  isConfiguredAIServiceAvailable: mocks.isConfiguredAIServiceAvailable,
  getConfiguredAIModel: mocks.getConfiguredAIModel,
  getConfiguredAIProviderBinding: vi.fn(),
}));

vi.mock('ai', async (importOriginal) => {
  const actual = await importOriginal<typeof import('ai')>();
  return {
    ...actual,
    generateText: mocks.generateText,
  };
});

vi.mock('@/lib/control-engine/server', () => ({
  computeVirtualSimulationServerStep: mocks.computeVirtualSimulationServerStep,
}));

import { resetQuotaFallbackForTests } from '@/lib/rate-limiter';
import { POST as postRegister } from '@/app/api/auth/register/route';
import { POST as postSketchReview } from '@/app/api/simulations/sketch-review/route';
import { POST as postAiChat } from '@/app/api/ai/chat/route';
import { POST as postCheckModeling } from '@/app/api/ai/check-modeling/route';
import { POST as postCruiseInsight } from '@/app/api/simulation/cruise-summary-insight/route';
import { POST as postCruiseComment } from '@/app/api/simulation/cruise-consistency-comment/route';
import { POST as postCruiseComfort } from '@/app/api/simulation/cruise-comfort-analysis/route';
import { POST as postIcebreakerRobust } from '@/app/api/simulation/icebreaker-robust-analysis/route';

function jsonReq(url: string, body: unknown, headers: Record<string, string> = {}) {
  return new Request(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(body),
  });
}

describe('M2 High-Risk Endpoints Auth, Access Boundaries & Rate Limits', () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    vi.clearAllMocks();
    resetQuotaFallbackForTests();
    mocks.getServerAuthSession.mockResolvedValue(null);
    mocks.isConfiguredAIServiceAvailable.mockResolvedValue(false);
    mocks.recognizeSketch.mockResolvedValue({
      ok: true,
      fields: { description: 'ok' },
      verdict: {},
    });
    mocks.computeVirtualSimulationServerStep.mockReturnValue({ blendedScore: 0.75 });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    resetQuotaFallbackForTests();
  });

  it('closes open self-registration with 403', async () => {
    const res = await postRegister();
    expect(res.status).toBe(403);
    const body = await res.json();
    expect(body.error).toContain('关闭开放注册');
  });

  it('requires authentication and enforces rate limit on POST /api/simulations/sketch-review', async () => {
    const unauth = await postSketchReview(jsonReq('http://localhost/api/simulations/sketch-review', { image: 'data:image/png;base64,abc' }));
    expect(unauth.status).toBe(401);

    process.env.SKETCH_REVIEW_RATE_LIMIT_MAX = '2';
    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'stu-sketch-1', role: 'STUDENT' } });

    const r1 = await postSketchReview(jsonReq('http://localhost/api/simulations/sketch-review', { image: 'data:image/png;base64,abc' }));
    const r2 = await postSketchReview(jsonReq('http://localhost/api/simulations/sketch-review', { image: 'data:image/png;base64,abc' }));
    const r3 = await postSketchReview(jsonReq('http://localhost/api/simulations/sketch-review', { image: 'data:image/png;base64,abc' }));

    expect(r1.status).toBe(200);
    expect(r2.status).toBe(200);
    expect(r3.status).toBe(429);
    expect(r3.headers.get('Retry-After')).toBeTruthy();
  });

  it('requires authentication (even for interactive stage without explicit dev flag) and enforces quota on POST /api/ai/chat', async () => {
    const unauth = await postAiChat(
      jsonReq('http://localhost/api/ai/chat', {
        messages: [{ role: 'user', content: 'hi' }],
        lessonContext: { stage: 'interactive' },
      }),
    );
    expect(unauth.status).toBe(401);

    process.env.AI_CHAT_RATE_LIMIT_MAX = '1';
    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'stu-chat-1', role: 'STUDENT' } });

    // Invalid messages shape -> 400 (rejected before quota)
    const first = await postAiChat(jsonReq('http://localhost/api/ai/chat', { messages: 'bad' }));
    expect(first.status).toBe(400);

    // Oversized message count / content -> 413 (rejected before quota)
    const tooMany = await postAiChat(
      jsonReq('http://localhost/api/ai/chat', {
        messages: Array.from({ length: 61 }, () => ({ role: 'user', content: 'x' })),
      }),
    );
    expect(tooMany.status).toBe(413);
    const tooLong = await postAiChat(
      jsonReq('http://localhost/api/ai/chat', {
        messages: [{ role: 'user', content: 'a'.repeat(12001) }],
      }),
    );
    expect(tooLong.status).toBe(413);

    // Valid request consumes the 1-request window, next triggers 429
    await postAiChat(jsonReq('http://localhost/api/ai/chat', { messages: [{ role: 'user', content: 'hi' }], auditTaskContext: 'invalid' }));
    const blocked = await postAiChat(jsonReq('http://localhost/api/ai/chat', { messages: [{ role: 'user', content: 'hi' }] }));
    expect(blocked.status).toBe(429);
    const body = await blocked.json();
    expect(body.error).toBe('RATE_LIMIT_EXCEEDED');
  });

  it('requires authentication, enforces input bounds, and rate-limits check-modeling, cruise-summary-insight, and cruise-consistency-comment', async () => {
    expect((await postCheckModeling(jsonReq('http://localhost', { equation: 'J*theta=T', scenario: 'rudder' }))).status).toBe(401);
    expect((await postCruiseInsight(jsonReq('http://localhost', { mode: 'student', studentName: 'A', precheckScore: 80, consistencyScore: 85, weakestAbility: 'x' }))).status).toBe(401);
    expect((await postCruiseComment(jsonReq('http://localhost', { score: 85, overshootPass: true, settlePass: true, accelPass: true, target: { overshoot: 10, settlingTime: 5, maxLateralAccel: 0.2 }, result: { overshoot: 8, settlingTime: 4, accel: 0.1 } }))).status).toBe(401);

    process.env.AI_CHECK_MODELING_RATE_LIMIT_MAX = '1';
    process.env.CRUISE_INSIGHT_RATE_LIMIT_MAX = '1';
    process.env.CRUISE_COMMENT_RATE_LIMIT_MAX = '1';
    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'stu-ai-1', role: 'STUDENT' } });

    // Oversized check-modeling equation -> 413 before consuming quota
    expect((await postCheckModeling(jsonReq('http://localhost', { equation: 'x'.repeat(501), scenario: 'rudder' }))).status).toBe(413);
    // Non-string check-modeling equation -> 400
    expect((await postCheckModeling(jsonReq('http://localhost', { equation: 123, scenario: 'rudder' }))).status).toBe(400);

    // Burst check-modeling
    await postCheckModeling(jsonReq('http://localhost', { equation: 'm*x=F', scenario: 'rudder', targetEquation: 'm*x=F' }));
    expect((await postCheckModeling(jsonReq('http://localhost', { equation: 'm*x=F', scenario: 'rudder', targetEquation: 'm*x=F' }))).status).toBe(429);

    // Oversized cruise-summary-insight payload -> 413 before consuming quota
    expect((await postCruiseInsight(jsonReq('http://localhost', { mode: 'student', studentName: 'A'.repeat(81), precheckScore: 80, consistencyScore: 85, weakestAbility: 'x' }))).status).toBe(413);
    expect((await postCruiseInsight(jsonReq('http://localhost', {
      mode: 'teacher',
      classGoalAttainment: 80,
      joinedCount: 30,
      submitCount: 25,
      abilityStats: Array.from({ length: 21 }, (_, idx) => ({ abilityPoint: `p${idx}`, accuracy: 80 })),
    }))).status).toBe(413);

    // Burst cruise-summary-insight
    expect((await postCruiseInsight(jsonReq('http://localhost', { mode: 'student', studentName: 'A', precheckScore: 80, consistencyScore: 85, weakestAbility: 'x' }))).status).toBe(200);
    expect((await postCruiseInsight(jsonReq('http://localhost', { mode: 'student', studentName: 'A', precheckScore: 80, consistencyScore: 85, weakestAbility: 'x' }))).status).toBe(429);

    // Burst cruise-consistency-comment
    expect((await postCruiseComment(jsonReq('http://localhost', { score: 85, overshootPass: true, settlePass: true, accelPass: true, target: { overshoot: 10, settlingTime: 5, maxLateralAccel: 0.2 }, result: { overshoot: 8, settlingTime: 4, accel: 0.1 } }))).status).toBe(200);
    expect((await postCruiseComment(jsonReq('http://localhost', { score: 85, overshootPass: true, settlePass: true, accelPass: true, target: { overshoot: 10, settlingTime: 5, maxLateralAccel: 0.2 }, result: { overshoot: 8, settlingTime: 4, accel: 0.1 } }))).status).toBe(429);
  });

  it('requires authentication on virtual-analysis routes while enforcing payload validation and user rate limits', async () => {
    process.env.VIRTUAL_ANALYSIS_RATE_LIMIT_MAX = '2';

    // Anonymous requests -> 401
    expect((await postCruiseComfort(
      jsonReq('http://localhost', {
        objectives: { comfortWeight: 0.5, performanceWeight: 0.3, energyWeight: 0.2 },
        metrics: { msi: 10, settlingTime: 30, overshoot: 5, finPower: 100 },
      }),
    )).status).toBe(401);
    expect((await postIcebreakerRobust(
      jsonReq('http://localhost', {
        uncertaintyRange: { paramK: [0.05, 0.1], paramT: [40, 70] },
        disturbanceScenarios: [{ name: 'ice', intensity: 0.4 }],
      }),
    )).status).toBe(401);

    mocks.getServerAuthSession.mockResolvedValue({ user: { id: 'stu-vsim-1', role: 'STUDENT' } });

    // Invalid payload -> 400
    const badComfort = await postCruiseComfort(
      jsonReq('http://localhost', { objectives: 'bad' }),
    );
    expect(badComfort.status).toBe(400);

    // Second valid request -> 200
    const okComfort = await postCruiseComfort(
      jsonReq('http://localhost', {
        objectives: { comfortWeight: 0.5, performanceWeight: 0.3, energyWeight: 0.2 },
        metrics: { msi: 10, settlingTime: 30, overshoot: 5, finPower: 100 },
      }),
    );
    expect(okComfort.status).toBe(200);

    // Third request for same user -> 429
    const blockedComfort = await postCruiseComfort(
      jsonReq('http://localhost', {
        objectives: { comfortWeight: 0.5, performanceWeight: 0.3, energyWeight: 0.2 },
        metrics: { msi: 10, settlingTime: 30, overshoot: 5, finPower: 100 },
      }),
    );
    expect(blockedComfort.status).toBe(429);

    // Icebreaker route also requires auth, validates payload, and limits user burst
    const badIce = await postIcebreakerRobust(
      jsonReq('http://localhost', { sampleCount: 99999 }),
    );
    expect(badIce.status).toBe(400);

    const okIce = await postIcebreakerRobust(
      jsonReq('http://localhost', {
        uncertaintyRange: { paramK: [0.05, 0.1], paramT: [40, 70] },
        disturbanceScenarios: [{ name: 'ice', intensity: 0.4 }],
      }),
    );
    expect(okIce.status).toBe(200);

    const blockedIce = await postIcebreakerRobust(
      jsonReq('http://localhost', {
        uncertaintyRange: { paramK: [0.05, 0.1], paramT: [40, 70] },
        disturbanceScenarios: [{ name: 'ice', intensity: 0.4 }],
      }),
    );
    expect(blockedIce.status).toBe(429);
  });
});
