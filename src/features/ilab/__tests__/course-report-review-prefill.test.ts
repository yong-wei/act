import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  ATTEMPT_STATUS_WEIGHT,
  computeObjectiveCourseProvisionalScore,
  computeProvisionalStepDimensionPrefill,
  parseSelectedFinalAtMs,
  selectRepresentativeStepAttempt,
  type ObjectiveAttemptLike,
} from '../course-provisional-score';
import {
  applyProvisionalPrefillToSteps,
  buildInitialReviewSteps,
  resolveStepSelectedAttempt,
  type ReviewPanelAttemptLike,
} from '../course-report-review-panel';
import {
  vesselCourseStepReviewLimits,
  vesselStepReviewSchema,
  type VesselStepReview,
} from '../course-report-review-contract';

function makeAttempt(
  overrides: Partial<ReviewPanelAttemptLike> & { id: string; stepKey: string; attemptSeq: number },
): ReviewPanelAttemptLike {
  return {
    status: 'submitted',
    selectedFinalAt: null,
    explanation: null,
    scoreResult: null,
    ...overrides,
  };
}

describe('教师复核台预填与代表尝试统一（R2.1）', () => {
  it('course-provisional-score.ts 保持浏览器安全（零 node: 或 Prisma 导入）', () => {
    const source = readFileSync(join(process.cwd(), 'src/features/ilab/course-provisional-score.ts'), 'utf8');
    expect(source).not.toMatch(/from\s+['"]node:/);
    expect(source).not.toMatch(/from\s+['"]@prisma\/client['"]/);
    expect(source).not.toMatch(/from\s+['"]@\/lib\/prisma['"]/);
  });

  it('parseSelectedFinalAtMs 安全解析 Date 与 ISO 字符串并忽略非法值', () => {
    const iso = '2026-12-30T08:15:30.000Z';
    const expectedMs = Date.parse(iso);
    expect(parseSelectedFinalAtMs(new Date(iso))).toBe(expectedMs);
    expect(parseSelectedFinalAtMs(iso)).toBe(expectedMs);
    expect(parseSelectedFinalAtMs(null)).toBeNull();
    expect(parseSelectedFinalAtMs(undefined)).toBeNull();
    expect(parseSelectedFinalAtMs('')).toBeNull();
    expect(parseSelectedFinalAtMs('   ')).toBeNull();
    expect(parseSelectedFinalAtMs('not-a-valid-date')).toBeNull();
    expect(parseSelectedFinalAtMs(new Date('invalid'))).toBeNull();
  });

  it('selectRepresentativeStepAttempt 兼容浏览器 JSON ISO 字符串与 Date 类型的 selectedFinalAt', () => {
    const attempts: ObjectiveAttemptLike[] = [
      { attemptSeq: 1, status: 'submitted', selectedFinalAt: '2026-12-30T08:00:00.000Z' },
      { attemptSeq: 2, status: 'below_target', selectedFinalAt: '2026-12-30T09:00:00.000Z' },
      { attemptSeq: 3, status: 'submitted', selectedFinalAt: null },
    ];
    expect(() => selectRepresentativeStepAttempt(attempts)).not.toThrow();
    expect(selectRepresentativeStepAttempt(attempts)?.attemptSeq).toBe(2);

    // 混合 Date 与 ISO 字符串，并在同时间戳时按更高 attemptSeq 裁决
    const mixedTie: ObjectiveAttemptLike[] = [
      { attemptSeq: 1, status: 'submitted', selectedFinalAt: new Date('2026-12-30T09:00:00.000Z') },
      { attemptSeq: 3, status: 'below_target', selectedFinalAt: '2026-12-30T09:00:00.000Z' },
    ];
    expect(selectRepresentativeStepAttempt(mixedTie)?.attemptSeq).toBe(3);

    // 非法字符串不视作有效终选，回退到状态优先级与最新 attemptSeq
    const invalidFinal: ObjectiveAttemptLike[] = [
      { attemptSeq: 1, status: 'submitted', selectedFinalAt: null },
      { attemptSeq: 2, status: 'invalid_run', selectedFinalAt: 'not-a-date' },
    ];
    expect(selectRepresentativeStepAttempt(invalidFinal)?.attemptSeq).toBe(1);
  });

  it('selectRepresentativeStepAttempt 按状态优先级与最新 attemptSeq 选优（与服务端一致）', () => {
    // 已接受状态（submitted / scored / below_target）同属最高优先级，取最新 attemptSeq
    const acceptedLatest = selectRepresentativeStepAttempt([
      { attemptSeq: 1, status: 'submitted', selectedFinalAt: null },
      { attemptSeq: 2, status: 'below_target', selectedFinalAt: null },
      { attemptSeq: 3, status: 'invalid_run', selectedFinalAt: null },
    ]);
    expect(acceptedLatest?.attemptSeq).toBe(2);

    // model_mismatch（优先级 2）高于 invalid_run（优先级 1）
    const mismatchWins = selectRepresentativeStepAttempt([
      { attemptSeq: 1, status: 'model_mismatch', selectedFinalAt: null },
      { attemptSeq: 2, status: 'invalid_run', selectedFinalAt: null },
    ]);
    expect(mismatchWins?.attemptSeq).toBe(1);
  });

  it('computeProvisionalStepDimensionPrefill 对 v2、旧版比例、invalid_run、model_mismatch 与越界值均保持严格约束', () => {
    const limits = vesselCourseStepReviewLimits('destroyer', 17);

    // v2 正常裁剪与 feedback 继承
    const v2Normal = computeProvisionalStepDimensionPrefill(
      {
        status: 'submitted',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 5.5,
            dimensions: {
              prediction: limits.prediction + 2, // 越上限需截断
              operation: -0.5, // 负值需归零
              performance: 0.915,
              interpretation: 1.444,
            },
            safetyReasons: [],
            aiRubricFeedback: '曲线与参数一致',
          },
        },
      },
      limits,
    );
    expect(v2Normal).toEqual({
      prediction: limits.prediction,
      operation: 0,
      performance: 0.92,
      interpretation: 1.44,
      feedback: '曲线与参数一致',
      usedV2: true,
    });

    // v2 + invalid_run：operation 与 performance 强制为 0（对齐 course-report-review.ts#L459）
    const v2InvalidRun = computeProvisionalStepDimensionPrefill(
      {
        status: 'invalid_run',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 2.0,
            dimensions: { prediction: 1.2, operation: 0.8, performance: 0.6, interpretation: 1.0 },
            safetyReasons: ['有效运行采样不足'],
          },
        },
      },
      limits,
    );
    expect(v2InvalidRun.operation).toBe(0);
    expect(v2InvalidRun.performance).toBe(0);
    expect(v2InvalidRun.prediction).toBe(Math.min(limits.prediction, 1.2));
    expect(v2InvalidRun.interpretation).toBe(Math.min(limits.interpretation, 1.0));
    expect(v2InvalidRun.feedback).toBe('安全提示：有效运行采样不足');
    expect(v2InvalidRun.usedV2).toBe(true);

    // legacy + invalid_run：prediction/interpretation 采用 ATTEMPT_STATUS_WEIGHT.invalid_run (0.2)，operation/performance 为 0
    const legacyInvalidRun = computeProvisionalStepDimensionPrefill(
      { status: 'invalid_run', scoreResult: null },
      limits,
    );
    expect(legacyInvalidRun).toEqual({
      prediction: Math.round(limits.prediction * ATTEMPT_STATUS_WEIGHT.invalid_run.ratio * 100) / 100,
      operation: 0,
      performance: 0,
      interpretation: Math.round(limits.interpretation * ATTEMPT_STATUS_WEIGHT.invalid_run.ratio * 100) / 100,
      feedback: '',
      usedV2: false,
    });

    // legacy + model_mismatch：四维采用 0.45 比例
    const legacyMismatch = computeProvisionalStepDimensionPrefill(
      { status: 'model_mismatch', scoreResult: null },
      limits,
    );
    expect(legacyMismatch).toEqual({
      prediction: Math.round(limits.prediction * 0.45 * 100) / 100,
      operation: Math.round(limits.operation * 0.45 * 100) / 100,
      performance: Math.round(limits.performance * 0.45 * 100) / 100,
      interpretation: Math.round(limits.interpretation * 0.45 * 100) / 100,
      feedback: '',
      usedV2: false,
    });
  });

  it('openReport 默认选中与 prefillFromProvisional 与服务端 selectRepresentativeStepAttempt 完全对齐', () => {
    const attempts: ReviewPanelAttemptLike[] = [
      // 第 1 步：v2 submitted 后跟一条 invalid_run，服务端代表尝试应为 att-1-1（非 .at(-1) 的 att-1-2）
      makeAttempt({
        id: 'att-1-1',
        stepKey: 'destroyer-step-1',
        attemptSeq: 1,
        status: 'submitted',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 2.7,
            dimensions: { prediction: 0.9, operation: 1.0, performance: 0, interpretation: 0.8 },
            safetyReasons: [],
            aiRubricFeedback: '模型辨识清晰',
          },
        },
      }),
      makeAttempt({
        id: 'att-1-2',
        stepKey: 'destroyer-step-1',
        attemptSeq: 2,
        status: 'invalid_run',
        scoreResult: null,
      }),
      // 第 2 步：带 ISO 字符串 selectedFinalAt 的教师终选旧尝试，应选中 att-2-1（非最新的 att-2-2）
      makeAttempt({
        id: 'att-2-1',
        stepKey: 'destroyer-step-2',
        attemptSeq: 1,
        status: 'below_target',
        selectedFinalAt: '2026-12-30T07:30:00.000Z',
        scoreResult: null,
      }),
      makeAttempt({
        id: 'att-2-2',
        stepKey: 'destroyer-step-2',
        attemptSeq: 2,
        status: 'submitted',
        selectedFinalAt: null,
        scoreResult: null,
      }),
      // 第 3 步：仅 model_mismatch + invalid_run，应选中 model_mismatch (att-3-1)
      makeAttempt({
        id: 'att-3-1',
        stepKey: 'destroyer-step-3',
        attemptSeq: 1,
        status: 'model_mismatch',
        scoreResult: null,
      }),
      makeAttempt({
        id: 'att-3-2',
        stepKey: 'destroyer-step-3',
        attemptSeq: 2,
        status: 'invalid_run',
        scoreResult: null,
      }),
      // 第 4 步：仅 invalid_run（且是第 4 步非 design，performance 上限为 0）
      makeAttempt({
        id: 'att-4-1',
        stepKey: 'destroyer-step-4',
        attemptSeq: 1,
        status: 'invalid_run',
        scoreResult: null,
      }),
      // 第 17 步：两次已接受尝试（先 submitted 后 below_target），应选最新 attemptSeq (att-17-2)
      makeAttempt({
        id: 'att-17-1',
        stepKey: 'destroyer-step-17',
        attemptSeq: 1,
        status: 'submitted',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 5.8,
            dimensions: { prediction: 1.8, operation: 1.2, performance: 1.2, interpretation: 1.6 },
            safetyReasons: [],
          },
        },
      }),
      makeAttempt({
        id: 'att-17-2',
        stepKey: 'destroyer-step-17',
        attemptSeq: 2,
        status: 'below_target',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 4.2,
            dimensions: { prediction: 1.5, operation: 1.0, performance: 0.6, interpretation: 1.1 },
            safetyReasons: ['横摇超限'],
          },
        },
      }),
    ];

    const initialSteps = buildInitialReviewSteps({
      courseKey: 'destroyer',
      attempts,
      savedSteps: null,
    });

    // openReport 默认选中必须与服务端 selectRepresentativeStepAttempt 完全一致
    for (const seq of [1, 2, 3, 4, 17]) {
      const seqAttempts = attempts.filter((a) => a.stepKey.endsWith(`-step-${seq}`));
      const serverRep = selectRepresentativeStepAttempt(seqAttempts);
      const panelStep = initialSteps.find((s) => s.stepSequence === seq)!;
      expect(panelStep.attemptId, `step ${seq} initial attemptId`).toBe(serverRep?.id ?? '');
    }

    const { nextSteps, usedV2Count } = applyProvisionalPrefillToSteps({
      courseKey: 'destroyer',
      attempts,
      steps: initialSteps,
    });
    expect(usedV2Count).toBe(2); // 第 1 步与第 17 步

    // 所有已生成预填的步骤必须通过服务端 Zod schema 校验
    for (const step of nextSteps) {
      if (step.attemptId) {
        expect(() => vesselStepReviewSchema.parse(step)).not.toThrow();
      }
    }

    const s1 = nextSteps.find((s) => s.stepSequence === 1)!;
    expect(s1.attemptId).toBe('att-1-1');
    expect(s1.prediction).toBe(0.9);
    expect(s1.operation).toBe(1.0);
    expect(s1.performance).toBe(0);
    expect(s1.interpretation).toBe(0.8);
    expect(s1.feedback).toBe('模型辨识清晰');

    const s2 = nextSteps.find((s) => s.stepSequence === 2)!;
    expect(s2.attemptId).toBe('att-2-1');
    const l2 = vesselCourseStepReviewLimits('destroyer', 2);
    expect(s2.prediction).toBe(Math.round(l2.prediction * 0.75 * 100) / 100);
    expect(s2.operation).toBe(Math.round(l2.operation * 0.75 * 100) / 100);
    expect(s2.performance).toBe(0);
    expect(s2.interpretation).toBe(Math.round(l2.interpretation * 0.75 * 100) / 100);

    const s3 = nextSteps.find((s) => s.stepSequence === 3)!;
    expect(s3.attemptId).toBe('att-3-1');
    const l3 = vesselCourseStepReviewLimits('destroyer', 3);
    expect(s3.prediction).toBe(Math.round(l3.prediction * 0.45 * 100) / 100);

    const s4 = nextSteps.find((s) => s.stepSequence === 4)!;
    expect(s4.attemptId).toBe('att-4-1');
    const l4 = vesselCourseStepReviewLimits('destroyer', 4);
    expect(s4.prediction).toBe(Math.round(l4.prediction * 0.2 * 100) / 100);
    expect(s4.operation).toBe(0);
    expect(s4.performance).toBe(0);
    expect(s4.interpretation).toBe(Math.round(l4.interpretation * 0.2 * 100) / 100);

    const s17 = nextSteps.find((s) => s.stepSequence === 17)!;
    expect(s17.attemptId).toBe('att-17-2');
    expect(s17.performance).toBe(0.6);
    expect(s17.feedback).toBe('安全提示：横摇超限');

    // 验证服务端 computeObjectiveCourseProvisionalScore 对同一组尝试的求和与预填分一致
    const bySeq = new Map<number, ObjectiveAttemptLike[]>();
    for (const seq of [1, 2, 3, 4, 17]) {
      bySeq.set(seq, attempts.filter((a) => a.stepKey.endsWith(`-step-${seq}`)));
    }
    const serverSummary = computeObjectiveCourseProvisionalScore(bySeq);
    expect(serverSummary.bySeq.get(1)?.earnedPoints).toBe(2.7);
    expect(serverSummary.bySeq.get(17)?.earnedPoints).toBe(4.2);
  });

  it('尊重教师下拉菜单显式选定的 attemptId 与已手填维度，不强行覆盖', () => {
    const attempts: ReviewPanelAttemptLike[] = [
      makeAttempt({
        id: 'att-17-1',
        stepKey: 'destroyer-step-17',
        attemptSeq: 1,
        status: 'submitted',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 5.5,
            dimensions: { prediction: 1.8, operation: 1.1, performance: 1.1, interpretation: 1.5 },
            safetyReasons: [],
            aiRubricFeedback: '初次表现优异',
          },
        },
      }),
      makeAttempt({
        id: 'att-17-2',
        stepKey: 'destroyer-step-17',
        attemptSeq: 2,
        status: 'submitted',
        selectedFinalAt: '2026-12-30T10:00:00.000Z',
        scoreResult: {
          v2Score: {
            version: 'v2-tiered-rubric',
            earnedPoints: 3.0,
            dimensions: { prediction: 1.0, operation: 0.6, performance: 0.6, interpretation: 0.8 },
            safetyReasons: [],
            aiRubricFeedback: '第二次偏弱',
          },
        },
      }),
    ];

    // 教师显式在下拉菜单把第 17 步切回 att-17-1，并手动填写 prediction = 1.6 与评语
    const manualSteps: VesselStepReview[] = [
      {
        stepSequence: 17,
        attemptId: 'att-17-1',
        prediction: 1.6,
        operation: null,
        performance: null,
        interpretation: null,
        feedback: '教师已手写评语',
      },
    ];
    expect(resolveStepSelectedAttempt(attempts, 'att-17-1')?.id).toBe('att-17-1');
    const { nextSteps } = applyProvisionalPrefillToSteps({
      courseKey: 'destroyer',
      attempts,
      steps: manualSteps,
    });
    expect(nextSteps[0]).toEqual({
      stepSequence: 17,
      attemptId: 'att-17-1',
      prediction: 1.6, // 保留教师已填值
      operation: 1.1, // 从选定的 att-17-1 预填
      performance: 1.1,
      interpretation: 1.5,
      feedback: '教师已手写评语', // 保留教师已写评语
    });

    // 若 savedSteps 中的 attemptId 有效，openReport 同样保留而不重置
    const savedInit = buildInitialReviewSteps({
      courseKey: 'destroyer',
      attempts,
      savedSteps: manualSteps,
    });
    expect(savedInit.find((s) => s.stepSequence === 17)?.attemptId).toBe('att-17-1');

    // 若 savedSteps 中的 attemptId 不存在（已失效），则回退到 selectRepresentativeStepAttempt
    const staleInit = buildInitialReviewSteps({
      courseKey: 'destroyer',
      attempts,
      savedSteps: [{ ...manualSteps[0]!, attemptId: 'deleted-attempt-id' }],
    });
    expect(staleInit.find((s) => s.stepSequence === 17)?.attemptId).toBe('att-17-2');
  });
});
