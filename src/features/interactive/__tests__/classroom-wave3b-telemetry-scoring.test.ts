import { beforeEach, describe, expect, it } from 'vitest';

import {
  readClassroomPulseSummary,
  recordClassroomPulse,
  resetClassroomPulseMemoryForTests,
} from '@/features/classroom/session/adapters/pulse-window';
import { aggregateTeacherTelemetry } from '@/features/classroom/session/adapters/teacher-telemetry';
import {
  anonymizeTelemetryForProjection,
  DEFAULT_CLASSROOM_SYNC_PAYLOAD,
  isCardReleased,
  isCardRevealed,
  toggleStepReleaseInSync,
  toggleStepRevealInSync,
  type ClassroomStageSyncPayload,
} from '@/features/interactive/classroom-runtime/types';
import { shouldMaterializeLearningFact } from '@/lib/data-governance/learning-fact-materialization';
import { type InteractiveHandoutBlock } from '@/lib/interactive-handout/types';
import {
  normalizeInteractiveRuntimeManifest,
  stripTeacherOnlyManifestFields,
  type InteractiveRuntimeManifest,
  type InteractiveRuntimeStepManifest,
} from '@/lib/interactive-lesson-manifest';
import {
  applyServerAuthoritativeManifestScoring,
  evaluateAndApplyServerManifestScoring,
} from '@/lib/server-manifest-scoring';
import { buildAuthorizedSessionRevealPayload } from '@/lib/session-reveal';
import {
  evaluateShipCruiseSubmissionViaWasm,
  type ShipCruiseServerEvaluation,
} from '@/lib/ship-cruise-scoring';

function makeManifest(): InteractiveRuntimeManifest {
  const manifest = normalizeInteractiveRuntimeManifest({
    contract_version: 2,
    lesson_id: '1-1',
    course_title: '1-1：自动控制的基本概念与调节机制',
    course_route_segment: 'unit-1-1-see-the-full-picture',
    steps: {
      'step-10': {
        title: '负反馈三类工程代价与增益权衡实验',
        stage_layout: 'compute-lab-stage',
        speaker_notes: { talking_points: ['不要提前泄露复合控制结论'] },
        modules: [
          {
            id: 'mod-ship-lab',
            region: 'left',
            kind: 'compute.panel',
            must_be_visible: true,
            payload: { capabilityRef: 'control-stage-lab', scene: 'ship_cruise_static_lab' },
          },
        ],
        interaction_spec: {
          interaction_kind: 'parameter_slider',
          activity_cards: [
            {
              id: 'card-ship-lab',
              title: '增益权衡与改进方案',
              prompt: '验证并提交你的方案',
              response_kind: 'parameter.set',
              explanation: '需识别单一固定 K 无法兼顾，选择可测扰动前馈 + K<=6 或测速平滑滤波。',
              parameter_fields: [
                { key: 'controlMode', label: '控制模式' },
                { key: 'k', label: '增益 K' },
                { key: 'conflictIdentified', label: '冲突判断' },
                { key: 'engineeringFix', label: '工程改进' },
              ],
            },
          ],
        },
      },
      'step-12': {
        title: '单元目标达成当堂检测',
        stage_layout: 'live-poll-arena',
        speaker_notes: { talking_points: ['第 1 题对照策略，第 2 题校验量化约束'] },
        modules: [],
        interaction_spec: {
          interaction_kind: 'quiz_group',
          activity_cards: [
            {
              id: 'card-post-1',
              title: '题 1：控制结构识别',
              prompt: '甲/乙/丙哪种按实测温度与设定值之差调整？',
              response_kind: 'choice.single',
              reference_answer: 'C',
              explanation: '丙按偏差调节，属于负反馈闭环。',
              options: [
                {
                  value: 'A',
                  label: 'A. 甲：固定档位',
                  misconception_tag: 'open_loop_as_feedback',
                  misconception_label: '把固定指令开环误判为反馈',
                  remediation_hint: '追问有没有回头看实测水温。',
                },
                {
                  value: 'B',
                  label: 'B. 乙：正反馈接法',
                  misconception_tag: 'polarity_reversal_confusion',
                  misconception_label: '混淆正负反馈极性',
                },
                { value: 'C', label: 'C. 丙：按偏差调节' },
              ],
            },
            {
              id: 'card-post-2',
              title: '题 2：量化权衡与改进',
              prompt: '选出可兼顾抗风与噪声抑制的可行方案',
              response_kind: 'choice.single',
              reference_answer: 'B',
              explanation: '可测扰动前馈 + 温和负反馈或平滑滤波可解耦冲突。',
              options: [
                {
                  value: 'A',
                  label: 'A. 只把 K 调大到 20',
                  misconception_tag: 'infinite_gain_myth',
                  misconception_label: '误以为无限增大增益就能解决问题',
                },
                { value: 'B', label: 'B. 扰动前馈叠加温和反馈 (K<=6)' },
                {
                  value: 'C',
                  label: 'C. 只用目标前馈',
                  misconception_tag: 'target_ff_solves_noise_myth',
                  misconception_label: '误以为目标前馈可免除反馈噪声放大',
                },
              ],
            },
          ],
        },
      },
    },
  });
  if (!manifest) throw new Error('Expected test manifest to normalize');
  return manifest;
}

describe('Wave 3B: authoritative scoring, card isolation, step pulse & projection privacy', () => {
  beforeEach(() => {
    resetClassroomPulseMemoryForTests();
  });

  it('strips answers, explanations, speakerNotes, and option misconceptionTags in student projection', () => {
    const teacherManifest = makeManifest();
    const studentManifest = stripTeacherOnlyManifestFields(teacherManifest);

    for (const step of studentManifest.steps) {
      expect(step.speakerNotes).toBeUndefined();
      for (const card of step.interactionSpec.activityCards ?? []) {
        expect(card.referenceAnswer).toBeUndefined();
        expect(card.explanation).toBeUndefined();
        for (const opt of card.options) {
          expect(opt.misconceptionTag).toBeUndefined();
          expect(opt.misconceptionLabel).toBeUndefined();
          expect(opt.remediationHint).toBeUndefined();
        }
      }
    }
  });

  it('authoritatively evaluates ship cruise parameter.set via Rust WASM including exact K=6.0/9.5 boundaries', async () => {
    const distLowK = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'dist_ff_plus_fb',
      k: 4.5,
      conflictIdentified: true,
      engineeringFix: 'dist_ff_plus_fb',
    });
    expect(distLowK?.isCorrect).toBe(true);
    expect(distLowK?.gainBand).toBe('le_6');
    expect(distLowK?.windSatisfied).toBe(true);
    expect(distLowK?.noiseSatisfied).toBe(true);

    const distBoundary6 = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'dist_ff_plus_fb',
      k: 6.0,
      conflictIdentified: 'true',
      engineeringFix: 'dist_ff_plus_fb',
    });
    expect(distBoundary6?.gainBand).toBe('le_6');
    expect(distBoundary6?.isCorrect).toBe(true);

    const distHighK = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'dist_ff_plus_fb',
      k: 9.5,
      conflictIdentified: true,
      engineeringFix: 'dist_ff_plus_fb',
    });
    expect(distHighK?.gainBand).toBe('ge_9_5');
    expect(distHighK?.noiseSatisfied).toBe(false);
    expect(distHighK?.validFix).toBe(false);
    expect(distHighK?.isCorrect).toBe(false);

    const smoothing = await evaluateShipCruiseSubmissionViaWasm(
      'prop_negative|9.5|true|sensor_smoothing',
    );
    expect(smoothing?.isCorrect).toBe(true);
    expect(smoothing?.gainBand).toBe('ge_9_5');

    // P1-08: sensor_smoothing at K=6.0 violates wind rejection constraint (K >= 9.5)
    const smoothingLowK = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'prop_negative',
      k: 6.0,
      conflictIdentified: true,
      engineeringFix: 'sensor_smoothing',
    });
    expect(smoothingLowK?.windSatisfied).toBe(false);
    expect(smoothingLowK?.validFix).toBe(false);
    expect(smoothingLowK?.isCorrect).toBe(false);

    const targetFfMyth = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'target_ff_plus_fb',
      k: 4.5,
      conflictIdentified: true,
      engineeringFix: 'target_ff_only',
    });
    expect(targetFfMyth?.isCorrect).toBe(false);
    expect(targetFfMyth?.misconceptionTag).toBe('target_ff_solves_noise_myth');

    const gainMyth = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'prop_negative',
      k: 12,
      conflictIdentified: false,
      engineeringFix: 'increase_k_only',
    });
    expect(gainMyth?.isCorrect).toBe(false);
    expect(gainMyth?.misconceptionTag).toBe('infinite_gain_myth');

    const openLoop = await evaluateShipCruiseSubmissionViaWasm({
      controlMode: 'open_loop_fixed',
      k: 99,
      conflictIdentified: false,
      engineeringFix: 'other',
    });
    expect(openLoop?.hasFeedbackMode).toBe(false);
    expect(openLoop?.gainBand).toBeNull();
  });

  it('re-scores manifest submissions server-side and discards forged client scores', async () => {
    const manifest = makeManifest();
    const step12 = manifest.steps.find((s) => s.id === 'step-12')!;
    const forged = {
      schemaVersion: 'manifest-submission-v2',
      stepId: 'step-12',
      responseKind: 'manifest_step_response',
      score: 100,
      isCorrect: true,
      answers: {
        'card-post-1': 'A',
        'card-post-2': 'B',
      },
      questionSummaries: [{ questionId: 'card-post-1', score: 1, isCorrect: true }],
    };

    const scored = await applyServerAuthoritativeManifestScoring(forged, step12, 'hash-v1');
    expect(scored.serverScored).toBe(true);
    expect(scored.boundManifestHash).toBe('hash-v1');
    expect(scored.correctCount).toBe(1);
    expect(scored.objectiveTotal).toBe(2);
    expect(scored.score).toBe(50);

    const summaries = scored.questionSummaries as Array<Record<string, unknown>>;
    expect(summaries[0]?.isCorrect).toBe(false);
    expect(summaries[0]?.misconceptionTag).toBe('open_loop_as_feedback');
    expect(summaries[1]?.isCorrect).toBe(true);
  });

  it('aggregates multi-card step-12 responses with strict per-card isolation and misconception tags', () => {
    const manifest = makeManifest();
    const step12: InteractiveRuntimeStepManifest = manifest.steps.find((s) => s.id === 'step-12')!;

    const snapshot = aggregateTeacherTelemetry({
      sessionId: 'sess-12',
      status: 'ACTIVE',
      joinCode: '654321',
      activeStepId: 'step-12',
      rosterUsers: [
        { id: 'u1', name: '张同学' },
        { id: 'u2', name: '李同学' },
        { id: 'u3', name: '王同学' },
        { id: 'u4', name: '赵同学' },
        { id: 'u5', name: '陈同学' },
        { id: 'u6', name: '周同学' },
      ],
      responses: [
        // u1..u5 answered card-post-1; ONLY u1..u3 completed BOTH card-post-1 and card-post-2
        ...(['u1', 'u2', 'u3'] as const).map((uid, i) => ({
          userId: uid,
          stepId: 'step-12',
          cardId: 'step',
          responseKind: 'manifest_step_response',
          answerPayload: {
            responseKind: 'manifest_step_response',
            answers: {
              'card-post-1': i === 0 ? 'A' : 'C',
              'card-post-2': i === 2 ? 'A' : 'B',
            },
          },
          submittedAt: new Date(`2026-12-17T08:00:0${i + 1}Z`),
        })),
        ...(['u4', 'u5'] as const).map((uid, i) => ({
          userId: uid,
          stepId: 'step-12',
          cardId: 'step',
          responseKind: 'manifest_step_response',
          answerPayload: {
            responseKind: 'manifest_step_response',
            answers: {
              'card-post-1': 'C',
            },
          },
          submittedAt: new Date(`2026-12-17T08:00:1${i}Z`),
        })),
      ],
      pulse: { windowSec: 60, stepId: 'step-12', understoodCount: 5, confusedCount: 1, totalCount: 6, confusedRatio: 0.167, updatedAt: 1 },
      stepManifest: step12,
    });

    expect(snapshot.submittedCountByCard).toEqual({ 'card-post-1': 5, 'card-post-2': 3 });
    expect(snapshot.submittedCountForStep).toBe(3);

    const card1Summary = snapshot.optionBucketsByCard?.['card-post-1'];
    const card2Summary = snapshot.optionBucketsByCard?.['card-post-2'];
    expect(card1Summary?.learnerCount).toBe(5);
    expect(card1Summary?.buckets.find((b) => b.value === 'C')?.count).toBe(4);
    expect(card1Summary?.buckets.find((b) => b.value === 'A')?.count).toBe(1);
    expect(card2Summary?.learnerCount).toBe(3);
    expect(card2Summary?.buckets.find((b) => b.value === 'B')?.count).toBe(2);

    expect(snapshot.misconceptionBucketsByCard?.['card-post-1']?.[0]?.tag).toBe('open_loop_as_feedback');

    // Local small-sample suppression: card-post-1 (N=5) displays while card-post-2 (N=3) is suppressed!
    const projected = anonymizeTelemetryForProjection(snapshot);
    expect(projected.roster).toBeUndefined();
    expect(projected.joinCode).toBeUndefined();
    expect(projected.misconceptionBucketsByCard).toBeUndefined();
    expect(projected.optionBucketsByCard?.['card-post-1']?.suppressed).toBe(false);
    expect(projected.optionBucketsByCard?.['card-post-1']?.buckets.length).toBeGreaterThan(0);
    expect(projected.optionBucketsByCard?.['card-post-2']?.suppressed).toBe(true);
    expect(projected.optionBucketsByCard?.['card-post-2']?.buckets).toEqual([]);
  });

  it('keeps parameter.set out of optionBuckets, excludes non-feedback modes from gainBandBuckets, and enforces N<5 suppression', async () => {
    const manifest = makeManifest();
    const step10 = manifest.steps.find((s) => s.id === 'step-10')!;

    const evals = new Map<string, ShipCruiseServerEvaluation>();
    const payloads: Array<{ uid: string; raw: Record<string, unknown> }> = [
      { uid: 'u1', raw: { controlMode: 'open_loop_fixed', k: 9.5, conflictIdentified: true, engineeringFix: 'sensor_smoothing' } },
      { uid: 'u2', raw: { controlMode: 'ff_disturbance', k: 0, conflictIdentified: false, engineeringFix: 'target_ff_only' } },
      { uid: 'u3', raw: { controlMode: 'prop_negative', k: 6.0, conflictIdentified: true, engineeringFix: 'dist_ff_plus_fb' } },
      { uid: 'u4', raw: { controlMode: 'target_ff_plus_fb', k: 8.0, conflictIdentified: false, engineeringFix: 'increase_k_only' } },
      { uid: 'u5', raw: { controlMode: 'dist_ff_plus_fb', k: 4.5, conflictIdentified: true, engineeringFix: 'dist_ff_plus_fb' } },
    ];
    for (const p of payloads) {
      const ev = await evaluateShipCruiseSubmissionViaWasm(p.raw);
      if (ev) evals.set(`${p.uid}::card-ship-lab`, ev);
    }

    const snapshot = aggregateTeacherTelemetry({
      sessionId: 'sess-10',
      status: 'ACTIVE',
      joinCode: '999888',
      activeStepId: 'step-10',
      rosterUsers: payloads.map((p) => ({ id: p.uid, name: `学生-${p.uid}` })),
      responses: payloads.map((p, idx) => ({
        userId: p.uid,
        stepId: 'step-10',
        cardId: 'step',
        responseKind: 'manifest_step_response',
        answerPayload: {
          responseKind: 'manifest_step_response',
          answers: { 'card-ship-lab': p.raw },
        },
        submittedAt: new Date(`2026-12-17T09:00:0${idx}Z`),
      })),
      pulse: { windowSec: 60, stepId: 'step-10', understoodCount: 2, confusedCount: 2, totalCount: 4, confusedRatio: 0.5, suggestSlowDown: false, updatedAt: 1 },
      stepManifest: step10,
      shipCruiseEvaluations: evals,
    });

    expect(snapshot.optionBuckets).toEqual([]);
    expect(snapshot.shipCruiseSummary?.validLearnerCount).toBe(5);
    expect(snapshot.shipCruiseSummary?.feedbackLearnerCount).toBe(3); // u3 (le_6), u4 (between), u5 (le_6)
    expect(snapshot.shipCruiseSummary?.gainBandBuckets.find((b) => b.value === 'le_6')?.count).toBe(2);
    expect(snapshot.shipCruiseSummary?.gainBandBuckets.find((b) => b.value === 'between_6_and_9_5')?.count).toBe(1);
    expect(snapshot.shipCruiseSummary?.gainBandBuckets.find((b) => b.value === 'ge_9_5')?.count).toBe(0);

    // At N=5 total valid learners with ONLY 3 feedback learners: controlMode shows, while gainBandBuckets stays suppressed (P1-03)
    const projected5 = anonymizeTelemetryForProjection(snapshot);
    expect(projected5.shipCruiseSummary?.suppressed).toBe(false);
    expect(projected5.shipCruiseSummary?.validLearnerCount).toBe(5);
    expect(projected5.shipCruiseSummary?.gainBandSuppressed).toBe(true);
    expect(projected5.shipCruiseSummary?.gainBandBuckets).toEqual([]);
    expect(projected5.shipCruiseSummary?.feedbackLearnerCount).toBe(0);
    expect(projected5.pulse.sampleSuppressed).toBe(true);
    expect(projected5.pulse.confusedCount).toBe(0);
    expect(projected5.joinCode).toBeUndefined();
    expect(JSON.stringify(projected5)).not.toContain('999888');
    expect(JSON.stringify(projected5)).not.toContain('学生-u1');

    // When feedbackLearnerCount reaches 5, gainBandBuckets unlocks independently
    const projected5Feedback = anonymizeTelemetryForProjection({
      ...snapshot,
      shipCruiseSummary: { ...snapshot.shipCruiseSummary!, feedbackLearnerCount: 5 },
    });
    expect(projected5Feedback.shipCruiseSummary?.gainBandSuppressed).toBe(false);
    expect(projected5Feedback.shipCruiseSummary?.gainBandBuckets).toHaveLength(3);

    // When shipCruiseSummary has 4 learners, it is suppressed on projection
    const snapshot4 = {
      ...snapshot,
      shipCruiseSummary: { ...snapshot.shipCruiseSummary!, validLearnerCount: 4 },
    };
    const projected4 = anonymizeTelemetryForProjection(snapshot4);
    expect(projected4.shipCruiseSummary?.suppressed).toBe(true);
    expect(projected4.shipCruiseSummary?.controlModeBuckets).toEqual([]);
  });

  it('scopes classroom pulses by stepId, triggers suggestSlowDown only at N>=5 & >=30%, and never writes LearningFact', async () => {
    const t0 = 1_700_000_000_000;
    await recordClassroomPulse({ sessionId: 's-step', userId: 'u1', kind: 'confused', stepId: 'step-05', nowMs: t0 });
    await recordClassroomPulse({ sessionId: 's-step', userId: 'u2', kind: 'confused', stepId: 'step-05', nowMs: t0 + 1000 });
    await recordClassroomPulse({ sessionId: 's-step', userId: 'u3', kind: 'confused', stepId: 'step-05', nowMs: t0 + 2000 });
    await recordClassroomPulse({ sessionId: 's-step', userId: 'u4', kind: 'confused', stepId: 'step-05', nowMs: t0 + 3000 });

    const pulse4 = await readClassroomPulseSummary('s-step', 60, t0 + 4000, 'step-05');
    expect(pulse4.totalCount).toBe(4);
    expect(pulse4.suggestSlowDown).toBe(false);

    const pulseOtherStep = await readClassroomPulseSummary('s-step', 60, t0 + 4000, 'step-06');
    expect(pulseOtherStep.totalCount).toBe(0);

    await recordClassroomPulse({ sessionId: 's-step', userId: 'u5', kind: 'understood', stepId: 'step-05', nowMs: t0 + 5000 });
    // Now step-05 has 1 understood + 4 confused = 5 total (80% >= 30%)
    const pulse5 = await readClassroomPulseSummary('s-step', 60, t0 + 6000, 'step-05');
    expect(pulse5.totalCount).toBe(5);
    expect(pulse5.suggestSlowDown).toBe(true);

    expect(shouldMaterializeLearningFact('workspace_param_change', {})).toBe(false);
    expect(shouldMaterializeLearningFact('pulse', {})).toBe(false);
  });

  it('gates revealed answers per cardId during ACTIVE class and unlocks exercises + personal summary on post reveal or FINISHED', () => {
    const manifest = makeManifest();
    const syncOnlyPost1: ClassroomStageSyncPayload = {
      ...DEFAULT_CLASSROOM_SYNC_PAYLOAD,
      activeStepId: 'step-12',
      releasedCardIds: ['card-post-1', 'card-post-2'],
      revealedCardIds: ['card-post-1'],
    };

    const handoutBlocks: InteractiveHandoutBlock[] = [
      {
        id: 'b-ex',
        type: 'deepdive',
        blockKey: 'dd-1-1-exercises',
        title: '随堂练习与参考解答',
        markdown: '参考解答正文',
        stepIds: ['step-13'],
      },
    ];
    const studentResponses = [
      {
        stepId: 'step-12',
        responseData: {
          serverScored: true,
          boundManifestHash: 'h1',
          questionSummaries: [
            { questionId: 'card-post-1', isCorrect: true },
            { questionId: 'card-post-2', isCorrect: false },
          ],
        },
      },
    ];

    // P1-R2-06: zero reveals must emit zero spoiler keywords in pending reviewTips
    const zeroReveal = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'ACTIVE',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: { ...DEFAULT_CLASSROOM_SYNC_PAYLOAD, activeStepId: 'step-03' },
      handoutBlocks,
      studentResponses,
    });
    expect(zeroReveal.personalSummary?.goals.every((g) => g.status === 'pending')).toBe(true);
    const pendingTipsText = (zeroReveal.personalSummary?.goals ?? []).map((g) => g.reviewTip).join(' ');
    expect(pendingTipsText).not.toMatch(/9\.5|6\.0|前馈|平滑/);

    const studentPartial = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'ACTIVE',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: syncOnlyPost1,
      handoutBlocks,
      studentResponses,
    });
    expect(studentPartial.revealedCardIds).toEqual(['card-post-1']);
    expect(studentPartial.revealedCards['card-post-1']?.referenceAnswer).toBe('C');
    expect(studentPartial.revealedCards['card-post-2']).toBeUndefined();
    expect(studentPartial.exercisesUnlocked).toBe(false);
    expect(studentPartial.unlockedDeepDives).toBeUndefined();
    expect(studentPartial.personalSummary?.checkedCount).toBe(1);
    expect(studentPartial.personalSummary?.correctCount).toBe(1);
    expect(JSON.stringify(studentPartial)).not.toContain('open_loop_as_feedback');

    const syncAllPost: ClassroomStageSyncPayload = {
      ...syncOnlyPost1,
      revealedCardIds: ['card-post-1', 'card-post-2'],
    };
    const studentUnlocked = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'ACTIVE',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: syncAllPost,
      handoutBlocks,
      studentResponses,
    });
    expect(studentUnlocked.exercisesUnlocked).toBe(true);
    expect(studentUnlocked.unlockedDeepDives?.['dd-1-1-exercises']).toBe('参考解答正文');
    expect(studentUnlocked.personalSummary?.checkedCount).toBe(2);
    expect(studentUnlocked.personalSummary?.correctCount).toBe(1);
    expect(studentUnlocked.personalSummary?.goals.map((g) => g.goalId)).toEqual([
      'goal-1',
      'goal-2',
      'goal-3',
      'goal-4',
    ]);
    // goal-1 requires step-08/card-poe-polarity too -> stays pending until both anchors evaluated
    expect(studentUnlocked.personalSummary?.goals[0]?.status).toBe('pending');
    expect(studentUnlocked.personalSummary?.goals[1]?.status).toBe('needs_review');

    // Correct card-post-2 alone MUST NOT mark goal-3 or goal-4 achieved without card-ship-lab (P1-R2-06)
    const onlyPost2Correct = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'ACTIVE',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: syncAllPost,
      handoutBlocks,
      studentResponses: [
        {
          stepId: 'step-12',
          responseData: {
            serverScored: true,
            boundManifestHash: 'h1',
            questionSummaries: [{ questionId: 'card-post-2', isCorrect: true }],
          },
        },
      ],
    });
    expect(onlyPost2Correct.personalSummary?.goals[1]?.status).toBe('achieved');
    expect(onlyPost2Correct.personalSummary?.goals[2]?.status).toBe('pending');
    expect(onlyPost2Correct.personalSummary?.goals[3]?.status).toBe('pending');

    // Untrusted non-serverScored or mismatched hash responses are ignored in personalSummary
    const forgedResponses = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'FINISHED',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: { ...DEFAULT_CLASSROOM_SYNC_PAYLOAD, activeStepId: 'step-01' },
      studentResponses: [
        {
          stepId: 'step-12',
          responseData: {
            serverScored: false,
            boundManifestHash: 'h1',
            questionSummaries: [{ questionId: 'card-post-2', isCorrect: true }],
          },
        },
        {
          stepId: 'step-12',
          responseData: {
            serverScored: true,
            boundManifestHash: 'old-hash',
            questionSummaries: [{ questionId: 'card-post-2', isCorrect: true }],
          },
        },
      ],
    });
    expect(forgedResponses.personalSummary?.checkedCount).toBe(0);

    const finishedReveal = buildAuthorizedSessionRevealPayload({
      sessionId: 'sess-r1',
      sessionStatus: 'FINISHED',
      actorRole: 'STUDENT',
      manifest,
      manifestHash: 'h1',
      teacherSync: { ...DEFAULT_CLASSROOM_SYNC_PAYLOAD, activeStepId: 'step-01' },
      handoutBlocks,
      studentResponses,
    });
    expect(finishedReveal.exercisesUnlocked).toBe(true);
    expect(finishedReveal.unlockedDeepDives?.['dd-1-1-exercises']).toBe('参考解答正文');
    expect(finishedReveal.revealedCardIds).toEqual(['card-ship-lab', 'card-post-1', 'card-post-2']);
  });

  it('enforces per-card isolation on multi-card steps (P1-02)', () => {
    const sync: ClassroomStageSyncPayload = {
      ...DEFAULT_CLASSROOM_SYNC_PAYLOAD,
      activeStepId: 'step-12',
      releasedStepIds: ['step-12'],
      revealedStepIds: ['step-12'],
      releasedCardIds: ['card-post-1'],
      revealedCardIds: ['card-post-1'],
    };
    const stepCardIds = ['card-post-1', 'card-post-2'];
    expect(isCardReleased(sync, 'step-12', 'card-post-1', stepCardIds)).toBe(true);
    expect(isCardReleased(sync, 'step-12', 'card-post-2', stepCardIds)).toBe(false);
    expect(isCardRevealed(sync, 'step-12', 'card-post-1', stepCardIds)).toBe(true);
    expect(isCardRevealed(sync, 'step-12', 'card-post-2', stepCardIds)).toBe(false);
  });

  it('rejects unregistered options & unreleased cards on server scoring and purges unvalidated raw strings from projection (P1-05)', async () => {
    const manifest = makeManifest();
    const step12 = manifest.steps.find((s) => s.id === 'step-12')!;

    const report = await evaluateAndApplyServerManifestScoring(
      {
        schemaVersion: 'manifest-submission-v2',
        stepId: 'step-12',
        answers: {
          'card-post-1': 'RAW_INJECTED',
          'card-post-2': 'B',
        },
      },
      step12,
      'hash-1',
      { authorizedCardIds: new Set(['card-post-1']) },
    );
    expect(report.rejectedCardIds).toContain('card-post-1');
    expect(report.unreleasedCardIds).toContain('card-post-2');
    expect(report.validCardIds).toEqual([]);

    const snapshot = aggregateTeacherTelemetry({
      sessionId: 'sess-p105',
      status: 'ACTIVE',
      joinCode: '112233',
      activeStepId: 'step-12',
      rosterUsers: ['u1', 'u2', 'u3', 'u4', 'u5'].map((uid) => ({ id: uid, name: uid })),
      responses: [
        ...(['u1', 'u2', 'u3', 'u4'] as const).map((uid, idx) => ({
          userId: uid,
          stepId: 'step-12',
          cardId: 'step',
          responseKind: 'manifest_step_response',
          answerPayload: { answers: { 'card-post-1': 'C' } },
          submittedAt: new Date(`2026-12-17T10:00:0${idx + 1}Z`),
        })),
        {
          userId: 'u5',
          stepId: 'step-12',
          cardId: 'step',
          responseKind: 'manifest_step_response',
          answerPayload: { answers: { 'card-post-1': 'RAW_INJECTED' } },
          submittedAt: new Date('2026-12-17T10:00:10Z'),
        },
        {
          userId: 'u4',
          stepId: 'step-12',
          cardId: 'step',
          responseKind: 'manifest_step_response',
          answerPayload: { answers: { 'card-post-1': 'RAW_INJECTED' } },
          submittedAt: new Date('2026-12-17T10:00:15Z'),
        },
      ],
      pulse: { windowSec: 60, stepId: 'step-12', understoodCount: 0, confusedCount: 0, totalCount: 0, confusedRatio: 0, updatedAt: 1 },
      stepManifest: step12,
    });

    expect(snapshot.submittedCountByCard['card-post-1']).toBe(4);
    expect(snapshot.optionBucketsByCard?.['card-post-1']?.learnerCount).toBe(4);
    const projected = anonymizeTelemetryForProjection(snapshot);
    expect(projected.optionBucketsByCard?.['card-post-1']?.suppressed).toBe(true);
    expect(JSON.stringify(projected)).not.toContain('RAW_INJECTED');
  });

  it('rejects flat unauthorized ship-cruise params, incomplete payloads, and blank k values (P1-R2-03)', async () => {
    const manifest = makeManifest();
    const step10 = manifest.steps.find((s) => s.id === 'step-10')!;

    // Flat answers when authorizedCardIds is empty must be rejected as unreleased
    const unauthorizedFlat = await evaluateAndApplyServerManifestScoring(
      {
        schemaVersion: 'manifest-submission-v2',
        stepId: 'step-10',
        answers: {
          controlMode: 'dist_ff_plus_fb',
          k: 4.5,
          conflictIdentified: true,
          engineeringFix: 'dist_ff_plus_fb',
        },
      },
      step10,
      'hash-1',
      { authorizedCardIds: new Set() },
    );
    expect(unauthorizedFlat.validCardIds).toEqual([]);
    expect(unauthorizedFlat.unreleasedCardIds).toEqual(['card-ship-lab']);

    // Incomplete & malformed payloads rejected strictly (including non-feedback modes omitting k, P1-01)
    expect(await evaluateShipCruiseSubmissionViaWasm({ controlMode: 'open_loop_fixed' })).toBeNull();
    expect(
      await evaluateShipCruiseSubmissionViaWasm({
        controlMode: 'open_loop_fixed',
        conflictIdentified: true,
        engineeringFix: 'dist_ff_plus_fb',
      }),
    ).toBeNull();
    expect(
      await evaluateShipCruiseSubmissionViaWasm({
        controlMode: 'prop_negative',
        k: '',
        conflictIdentified: true,
        engineeringFix: 'increase_k_only',
      }),
    ).toBeNull();
    expect(
      await evaluateShipCruiseSubmissionViaWasm({
        controlMode: 'prop_negative',
        k: [],
        conflictIdentified: true,
        engineeringFix: 'increase_k_only',
      }),
    ).toBeNull();
  });

  it('clears card-level authorizations on step close and strips option misconceptions even when preserving answers (P1-R2-04, P2-B)', () => {
    const manifest = makeManifest();
    const stepCardIds = ['card-post-1', 'card-post-2'];
    const openedRel = toggleStepReleaseInSync(
      { ...DEFAULT_CLASSROOM_SYNC_PAYLOAD, activeStepId: 'step-12' },
      'step-12',
      stepCardIds,
    );
    expect(openedRel.releasedStepIds).toEqual(['step-12']);
    expect(openedRel.releasedCardIds).toEqual(['card-post-1', 'card-post-2']);

    const closedRel = toggleStepReleaseInSync(openedRel, 'step-12', stepCardIds);
    expect(closedRel.releasedStepIds).toEqual([]);
    expect(closedRel.releasedCardIds).toEqual([]);

    const openedRev = toggleStepRevealInSync(
      { ...DEFAULT_CLASSROOM_SYNC_PAYLOAD, activeStepId: 'step-12' },
      'step-12',
      stepCardIds,
    );
    const closedRev = toggleStepRevealInSync(openedRev, 'step-12', stepCardIds);
    expect(closedRev.revealedStepIds).toEqual([]);
    expect(closedRev.revealedCardIds).toEqual([]);

    // P2-B: preserveReferenceAnswers retains referenceAnswer/explanation while still stripping option misconceptionTag
    const demoProjection = stripTeacherOnlyManifestFields(manifest, { preserveReferenceAnswers: true });
    const step12Demo = demoProjection.steps.find((s) => s.id === 'step-12')!;
    expect(step12Demo.interactionSpec.activityCards?.[0]?.referenceAnswer).toBe('C');
    expect(JSON.stringify(step12Demo)).not.toContain('open_loop_as_feedback');
    expect(JSON.stringify(step12Demo)).not.toContain('remediationHint');
  });
});
