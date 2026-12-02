import { afterEach, describe, expect, it, vi } from 'vitest';
import { gunzipSync } from 'node:zlib';

import { uploadVesselCourseArtifacts } from '@/features/simulations/course-artifact-upload';
import {
  listLocalStepAttempts,
  saveFrozenStudentModel,
  saveLocalStepAttempt,
  saveModelComparison,
} from '@/features/simulations/local-evidence-store';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';

describe('LNG 第 7 步遗留幽灵 plannedRunId 清理与无物理运行上传解阻', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('会从遗留或待重传的 第 7 步 attempt.runIds 中清理幽灵 forecast plannedRunId，并以 runRefs: [] 成功入队/上传', async () => {
    const scopeKey = 'lng:qa:step7-unblock-test';
    const reportClientRef = '00000000-0000-4000-8000-000000000971';
    const modelId = '00000000-0000-4000-8000-000000000711';
    const comparisonId = '00000000-0000-4000-8000-000000000712';
    const phantomForecastRunId = '0e23db63-82a6-4ef0-aecb-73c584d0b02a';
    const attemptId = '00000000-0000-4000-8000-000000000713';

    await saveFrozenStudentModel({
      id: modelId,
      scopeKey,
      label: '本人航速模型',
      channel: 'shaft-reference-to-speed',
      createdAtMs: 1000,
      serverId: 'srv-model-711',
      contentHash: 'hash-711',
      payload: {
        experimentKey: 'lng',
        lineageKey: 'shaft-reference-to-speed@4',
        structure: { kind: 'fopdt', k: 0.052, t_s: 118, delay_s: 3.5 },
        ioContract: { inputChannel: 'ShaftReference0', outputChannel: 'SpeedLog', inputUnit: 'r/min', outputUnit: 'm/s' },
        operatingPoint: { speedMps: 4, inputOrigin: 50, loadingRatio: 0.85 },
        identification: { algorithm: 'student-model-fopdt', settings: {}, identifiedOk: true, residualRms: 0.002 },
        trainingRuns: [{ runRef: '00000000-0000-4000-8000-000000000201', startS: 10, endS: 580 }],
        validationRuns: [],
        sampleDt: 0.2,
      },
    });

    await saveModelComparison({
      id: comparisonId,
      scopeKey,
      label: 'LNG 第 7 步靠泊预测',
      stepSequence: 7,
      runId: phantomForecastRunId,
      modelId,
      mode: 'command',
      purpose: 'forecast',
      startS: 0,
      endS: 1200,
      createdAtMs: 2000,
      serverId: 'srv-comp-712',
      outputUnit: 'm/s',
      outputChannel: 'SpeedLog',
      timeS: [0, 600, 1200],
      actual: [4, 2, 0.2],
      predicted: [4, 2, 0.2],
      measuredInput: [50, 30, 0],
      predictedInput: [50, 30, 0],
      actualBowClearanceM: [1200, 500, 32.4],
      predictedBowClearanceM: [1200, 500, 32.4],
      metrics: { rmse: 0, fitPercent: 100, peakError: 0, finalBowClearanceM: 32.4 },
    });

    // Simulate poisoned v1.0.1 unacked attempt carrying phantom forecast runId without server receipt
    await saveLocalStepAttempt({
      id: attemptId,
      scopeKey,
      courseKey: 'lng',
      courseVersion: VESSEL_COURSE_VERSION,
      stepSequence: 7,
      runIds: [phantomForecastRunId],
      studentModelIds: [modelId],
      comparisonIds: [comparisonId],
      answers: {
        prediction: '32.4',
        observation_artifact_summary: '已引用 LNG 第 7 步预测，预计末态船艏余量 32.4 m',
      },
      createdAtMs: 3000,
      status: 'pending-review',
      verificationPending: true,
      verificationReceipt: false,
      validationFeedback: null,
      serverId: null,
    });

    const postedPayloads: Array<Record<string, unknown>> = [];
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input.toString();
      expect(url).toBe('/api/ilab/experiment-reports?queue=1');
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const rawBody = headers['content-encoding'] === 'gzip'
        ? gunzipSync(Buffer.from(init?.body as ArrayBuffer))
        : Buffer.from(init?.body as Uint8Array);
      postedPayloads.push(JSON.parse(rawBody.toString('utf8')) as Record<string, unknown>);
      return new Response(
        JSON.stringify({ id: 'srv-attempt-713', status: 'passed', validationFeedback: '通过' }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      );
    }));

    const result = await uploadVesselCourseArtifacts(reportClientRef, 'lng', scopeKey);
    expect(result.pendingCount).toBe(0);
    expect(postedPayloads).toHaveLength(1);
    expect((postedPayloads[0].attempt as { runRefs: string[] }).runRefs).toEqual([]);
    expect((postedPayloads[0].attempt as { comparisonClientRefs: string[] }).comparisonClientRefs).toEqual([comparisonId]);

    const savedAttempts = await listLocalStepAttempts(scopeKey);
    const updated = savedAttempts.find((item) => item.id === attemptId);
    expect(updated?.runIds).toEqual([]);
    expect(updated?.serverId).toBe('srv-attempt-713');
    expect(updated?.status).toBe('passed');
    expect(updated?.verificationPending).toBe(false);
  });
});
