import { describe, expect, it } from 'vitest';
import { DESTROYER_STEP_SPECS } from '@/resources/simulations/experiments/destroyer-step-specs';
import { LNG_STEP_SPECS } from '@/resources/simulations/experiments/lng-step-specs';
import { CONTAINER_STEP_SPECS } from '@/resources/simulations/experiments/container-step-specs';
import { CRUISE_STEP_SPECS } from '@/resources/simulations/experiments/cruise-step-specs';
import { DRILLING_STEP_SPECS } from '@/resources/simulations/experiments/drilling-step-specs';
import { ICEBREAKER_STEP_SPECS } from '@/resources/simulations/experiments/icebreaker-step-specs';
import { DREDGER_STEP_SPECS } from '@/resources/simulations/experiments/dredger-step-specs';
import { VESSEL_COURSES, type VesselCourseKey } from '@/resources/simulations/experiments/course-catalog';
import { deterministicShuffle } from '@/resources/simulations/simulations/deterministic-shuffle';
import {
  applyPersonalizedCourseScenario,
  coversBothValidationSlots,
  hasSubstantiveContainerDelta,
  hasSubstantiveDestroyerPidDelta,
  hasSubstantiveIcebreakerDelta,
  matchesValidationSeedSlot,
} from '@/resources/simulations/experiments/personalized-scenarios';
import { lngCourseConfiguration, lngCourseDefaultSettings } from '@/resources/simulations/experiments/lng-course';
import { destroyerCourseAdapter } from '@/resources/simulations/experiments/destroyer-course-adapter';
import { resolveValidatedCourseStepConfig } from '@/resources/simulations/simulations/course-step-draft-recovery';
import { vesselCourseStepReviewLimits } from '../course-report-review-contract';
import { COURSE_STEP_ANSWER_KEYS, getCourseStepAnswerKey, isAiRubricEligibleStep } from '../course-step-answer-keys';
import { scoreVesselStepAttemptV2, type V2RunScoringSnapshot } from '../course-v2-scoring';
import {
  computeObjectiveCourseProvisionalScore,
  selectRepresentativeStepAttempt,
  type ObjectiveAttemptLike,
} from '../course-provisional-score';
import {
  evaluateStepInterpretationWithAiRubric,
  sanitizeSimulationAiText,
  sanitizeSimulationPromptInput,
} from '../course-ai-rubric-scorer';
import {
  buildDeterministicReportAiAnalysis,
  computeDigestHash,
  generateAndPersistCourseReportAiAnalysis,
} from '../course-report-ai-analysis';
import { buildReportDigestAndOverview } from '../course-report-digest-builder';
import { buildVesselCourseReportHtml, finalizeVesselReportHtml, type VesselReportEvidence } from '@/features/simulations/course-report';
import {
  buildPreviewOverviewFromEvidence,
  decodeOverviewMetaFromHtml,
  hydrateReportHtmlWithAiAnalysis,
} from '@/features/simulations/report-overview-builder';
import { computeSignalSnapshotFromEvidence } from '@/features/learning-path-v2/signal-bus';
import { loadPathAssetIndex, loadPbg } from '@/features/learning-path-v2/index-loader';

const ALL_SPECS: Record<VesselCourseKey, Readonly<Record<number, {
  predictionSpec?: { kind?: string; options?: Array<{ value: string }>; rankItems?: string[] };
  observationSpec?: { kind?: string; pairs?: Array<{ id: string; choices: string[] }> };
  interpretationSpec?: { checklist?: string[] };
}>>> = {
  destroyer: DESTROYER_STEP_SPECS,
  lng: LNG_STEP_SPECS,
  container: CONTAINER_STEP_SPECS,
  cruise: CRUISE_STEP_SPECS,
  drilling: DRILLING_STEP_SPECS,
  icebreaker: ICEBREAKER_STEP_SPECS,
  dredger: DREDGER_STEP_SPECS,
};

const ALL_VESSELS = Object.keys(VESSEL_COURSES) as VesselCourseKey[];

describe('七船虚拟仿真 v2 分层评分与置顶学情报告契约', () => {
  it('全部 7 船 20 步量规上限完整（含 icebreaker 与 dredger）且每船总分严格等于 100', () => {
    for (const key of ALL_VESSELS) {
      let total = 0;
      for (let seq = 1; seq <= 20; seq += 1) {
        const limits = vesselCourseStepReviewLimits(key, seq);
        total += limits.prediction + limits.operation + limits.performance + limits.interpretation;
      }
      expect(Math.round(total * 100) / 100, `${key} total`).toBe(100);
    }
    // 修复回归：icebreaker 第 5–8 步为 design，必须具备非零 performance 上限
    for (const seq of [5, 6, 7, 8]) {
      expect(vesselCourseStepReviewLimits('icebreaker', seq).performance).toBeGreaterThan(0);
    }
    expect(vesselCourseStepReviewLimits('dredger', 9).performance).toBeGreaterThan(0);
    expect(vesselCourseStepReviewLimits('dredger', 8).performance).toBe(0);
  });

  it('全部 7 船 140 步标准答案键与题项结构 100% 严格匹配（含 drilling S1、container S2 与 cruise S19）', () => {
    for (const key of ALL_VESSELS) {
      const specs = ALL_SPECS[key];
      for (let seq = 1; seq <= 20; seq += 1) {
        const spec = specs[seq];
        const answerKey = getCourseStepAnswerKey(key, seq);
        expect(answerKey, `${key} S${seq}`).not.toBeNull();
        if (spec?.predictionSpec?.kind === 'choice') {
          if (answerKey?.strategyChoice) {
            expect(key).toBe('cruise');
            expect(seq).toBe(19);
          } else {
            const values = (spec.predictionSpec.options ?? []).map((o) => o.value);
            expect(values, `${key} S${seq} choice`).toContain(answerKey?.correctChoice);
          }
        }
        if (spec?.predictionSpec?.kind === 'ranking') {
          const items = spec.predictionSpec.rankItems ?? [];
          expect(answerKey?.correctOrder?.length, `${key} S${seq} rank len`).toBe(items.length);
          expect([...(answerKey?.correctOrder ?? [])].sort()).toEqual([...items].sort());
        }
        if (spec?.observationSpec?.kind === 'channel_match') {
          for (const pair of spec.observationSpec.pairs ?? []) {
            const expected = answerKey?.correctChannelPairs?.[pair.id];
            expect(pair.choices, `${key} S${seq} pair ${pair.id}`).toContain(expected);
          }
        }
      }
    }
    expect(COURSE_STEP_ANSWER_KEYS.drilling[1]?.correctChoice).toBe('planar_three');
    expect(COURSE_STEP_ANSWER_KEYS.container[2]?.correctOrder?.[0]).toContain('0.2 轻载');
    expect(COURSE_STEP_ANSWER_KEYS.cruise[13]?.correctOrder).toEqual(['10 m/s', '8 m/s', '4 m/s']);
    expect(COURSE_STEP_ANSWER_KEYS.cruise[19]?.strategyChoice).toBe(true);
  });

  it('确定性洗牌对同一种子可复现、跨轮次产生不同初始顺序', () => {
    const items = ['A', 'B', 'C', 'D', 'E', 'F'];
    const a1 = deterministicShuffle(items, 'user-1:round-1:step-1');
    const a2 = deterministicShuffle(items, 'user-1:round-1:step-1');
    expect(a1).toEqual(a2);
    expect([...a1].sort()).toEqual(items);
    const seen = new Set<string>();
    for (let i = 0; i < 20; i += 1) {
      seen.add(deterministicShuffle(items, `user-${i}:round-${i}:step-1`).join(','));
    }
    expect(seen.size).toBeGreaterThan(8);
  });

  it('个性化未见工况保持轮次确定性并兼容静态 seed 17/29 与个性化种子槽位', () => {
    const base17 = lngCourseConfiguration(19, { ...lngCourseDefaultSettings(19), validationSeed: 17 });
    const base29 = lngCourseConfiguration(19, { ...lngCourseDefaultSettings(19), validationSeed: 29 });
    const p1a = applyPersonalizedCourseScenario('lng', 19, base17, 'round-alpha', 17);
    const p1aRepeat = applyPersonalizedCourseScenario('lng', 19, base17, 'round-alpha', 17);
    const p1b = applyPersonalizedCourseScenario('lng', 19, base29, 'round-alpha', 29);
    const p2a = applyPersonalizedCourseScenario('lng', 19, base17, 'round-beta', 17);

    expect(p1a).toEqual(p1aRepeat);
    expect(p1a.seed).not.toBe(17);
    expect(p1a.seed).not.toBe(p1b.seed);
    expect(p1a.seed).not.toBe(p2a.seed);
    expect(p1a.loadingRatio).toBeGreaterThanOrEqual(0.66);
    expect(p1b.loadingRatio).toBeLessThanOrEqual(0.96);

    // 兼容历史静态种子（仅历史轮次/无轮次上下文）与新轮次严格绑定个性化种子+物理扰动，拒绝静态绕过与参数篡改
    const legacyRuns = [
      { configuration: { seed: 17 }, courseSettings: {} },
      { configuration: { seed: 29 }, courseSettings: {} },
    ];
    const personalizedRuns = [
      { configuration: p1a, courseSettings: { validationSeed: 17 } },
      { configuration: p1b, courseSettings: { validationSeed: 29 } },
    ];
    const tamperedPhysicalRuns = [
      { configuration: { ...p1a, loadingRatio: 0.70 }, courseSettings: { validationSeed: 17 } },
      { configuration: p1b, courseSettings: { validationSeed: 29 } },
    ];
    const spoofedRuns = [
      { configuration: { seed: 1 }, courseSettings: { validationSeed: 17 } },
      { configuration: { seed: 2 }, courseSettings: { validationSeed: 29 } },
    ];
    const contradictoryRun = { configuration: { seed: 17 }, courseSettings: { validationSeed: 29 } };
    expect(coversBothValidationSlots(legacyRuns)).toBe(true);
    // 新轮次（allowLegacyStatic=false/未开启）严格拒绝静态 17/29 冒充历史
    expect(coversBothValidationSlots(legacyRuns, undefined, { courseKey: 'lng', roundKey: 'round-alpha', allowLegacyStatic: false })).toBe(false);
    expect(coversBothValidationSlots(legacyRuns, undefined, { courseKey: 'lng', roundKey: 'round-alpha', allowLegacyStatic: true })).toBe(true);
    expect(coversBothValidationSlots(personalizedRuns, undefined, { courseKey: 'lng', roundKey: 'round-alpha' })).toBe(true);
    // 正确派生种子但篡改物理装载率必须被拦截
    expect(coversBothValidationSlots(tamperedPhysicalRuns, undefined, { courseKey: 'lng', roundKey: 'round-alpha' })).toBe(false);
    expect(coversBothValidationSlots(personalizedRuns, undefined, { courseKey: 'lng', roundKey: 'round-beta' })).toBe(false);
    expect(coversBothValidationSlots(spoofedRuns, undefined, { courseKey: 'lng', roundKey: 'round-alpha' })).toBe(false);
    expect(coversBothValidationSlots(spoofedRuns)).toBe(false);
    expect(matchesValidationSeedSlot(contradictoryRun, 17, { courseKey: 'lng', roundKey: 'round-alpha', allowLegacyStatic: true })).toBe(false);
    expect(matchesValidationSeedSlot(contradictoryRun, 29, { courseKey: 'lng', roundKey: 'round-alpha', allowLegacyStatic: true })).toBe(false);
    expect(matchesValidationSeedSlot(personalizedRuns[0]!, 17, { courseKey: 'lng', roundKey: 'round-alpha' })).toBe(true);
    expect(matchesValidationSeedSlot(personalizedRuns[1]!, 29, { courseKey: 'lng', roundKey: 'round-alpha' })).toBe(true);
    // UI 槽位 matcher 传入 roundKey 时可准确识别个性化运行
    const lngSlot17 = LNG_STEP_SPECS[19]?.observationSpec?.slots?.[0];
    expect(lngSlot17?.matcher?.(personalizedRuns[0] as never, [], 'round-alpha')).toBe(true);
  });

  it('历史在途综合方案续作继承旧版静态种子，且三船综合对比均阻断 0.001 微调刷分并放行破冰船合法航向补偿/航速修订', () => {
    const legacySeed = destroyerCourseAdapter.configuration(16, destroyerCourseAdapter.defaultSettings(16)).seed;
    const inherited = resolveValidatedCourseStepConfig({
      courseAdapter: destroyerCourseAdapter,
      sequence: 17,
      roundPersonalizationKey: 'round-alpha',
      inheritLegacySynthesisSeed: legacySeed,
    });
    expect(inherited.configuration.seed).toBe(legacySeed);

    const mkRun = (kp: number, kd: number) => ({
      initialInput: { controlMode: 'pid', pid: { kp, ki: 0.01, kd }, derivativeFilterTauS: 0.2, headingIntegralTracking: { enabled: true, timeS: 1 } },
      finalInput: { controlMode: 'pid', pid: { kp, ki: 0.01, kd }, derivativeFilterTauS: 0.2, headingIntegralTracking: { enabled: true, timeS: 1 } },
    }) as never;
    expect(hasSubstantiveDestroyerPidDelta(mkRun(1.5, 25), mkRun(1.501, 25))).toBe(false);
    expect(hasSubstantiveDestroyerPidDelta(mkRun(1.5, 25), mkRun(1.9, 30))).toBe(true);

    const mkContainer = (kpMultiplier: number) => ({ courseSettings: { kpMultiplier, tiMultiplier: 1, filterTauS: 2 } }) as never;
    expect(hasSubstantiveContainerDelta(mkContainer(1.0), mkContainer(1.001))).toBe(false);
    expect(hasSubstantiveContainerDelta(mkContainer(1.0), mkContainer(1.2))).toBe(true);

    const mkIce = (overrides: { kp?: number; headingBiasDeg?: number; speedReferenceMps?: number }) => ({
      initialInput: { controlMode: 'pid', pid: { kp: overrides.kp ?? 1.0, ki: 0.01, kd: 10 }, derivativeFilterTauS: 0.2 },
      courseSettings: {
        rampS: 30,
        kpMultiplier: 1,
        kdMultiplier: 1,
        headingBiasDeg: overrides.headingBiasDeg ?? 0,
        speedReferenceMps: overrides.speedReferenceMps ?? 1.0,
      },
    }) as never;
    expect(hasSubstantiveIcebreakerDelta(mkIce({ kp: 1.0 }), mkIce({ kp: 1.001 }))).toBe(false);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ headingBiasDeg: 0 }), mkIce({ headingBiasDeg: 0.01 }))).toBe(false);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ kp: 1.0 }), mkIce({ kp: 1.2 }))).toBe(true);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ headingBiasDeg: 0 }), mkIce({ headingBiasDeg: 10 }))).toBe(true);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ speedReferenceMps: 1.0 }), mkIce({ speedReferenceMps: 0.5 }))).toBe(true);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ speedReferenceMps: 1.0 }), mkIce({ speedReferenceMps: 1.1 }))).toBe(true);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ speedReferenceMps: 1.0 }), mkIce({ speedReferenceMps: 0.9 }))).toBe(true);
    expect(hasSubstantiveIcebreakerDelta(mkIce({ speedReferenceMps: 1.0 }), mkIce({ speedReferenceMps: 0.99 }))).toBe(false);
  });

  it('v2-tiered-rubric 实现三档清晰区分：手册默认跟做（72–82）、主动调优（83–91）与帕累托优异（92–100）', () => {
    function simulateFullCourseTotal(archetype: 'guide-default' | 'active-tuner' | 'pareto-master') {
      const attemptsBySeq = new Map<number, ObjectiveAttemptLike[]>();
      for (let seq = 1; seq <= 20; seq += 1) {
        const key = getCourseStepAnswerKey('destroyer', seq);
        const answers: Record<string, string> = {};
        if (key?.correctChoice) {
          // 手册跟做偶有1–2次误判或不写物理依据；主动调优和帕累托准确
          const wrong = archetype === 'guide-default' && seq % 6 === 0;
          answers.predictionChoice = wrong ? 'wrong_opt' : key.correctChoice;
          answers.predictionRationale = archetype === 'guide-default'
            ? ''
            : '结合8 m/s辨识模型时间常数与舵效增益分析，该工况下阻尼与超调存在直接因果权衡。';
        }
        if (key?.correctOrder) {
          answers.predictionRank = key.correctOrder.join(' > ');
          answers.predictionRationale = archetype === 'guide-default' ? '' : '航速升高使水动力舵效按速度平方增长，因此时间常数缩短。';
        }
        if (key?.numericTarget) {
          answers.predictionTarget = archetype === 'guide-default' ? '22' : archetype === 'active-tuner' ? '12.5' : '10.6';
        }
        if (key?.correctChannelPairs) {
          for (const [pairId, expected] of Object.entries(key.correctChannelPairs)) {
            answers[`obs_match_${pairId}`] = archetype === 'guide-default' && pairId === 'roll' ? '舵角反馈输入 (°)' : expected;
          }
        }
        answers.sketchImage = 'data:image/png;base64,iVBORw0KGgo=';
        answers.sketchBlank = '0';
        answers.sketchEvaluation = archetype === 'guide-default' ? '' : '草图完整覆盖跃变趋势';
        answers.observation = '实测航向 RMSE 与舵角变化已记录。';

        if (seq === 20) {
          const base = archetype === 'guide-default'
            ? '完成了本次实验，引用了模型参数并观察到响应变化。'
            : archetype === 'active-tuner'
              ? '基于 8 m/s 一阶模型参数 K 与 T 完成了独立验证（FIT 82%），对比第一与第二综合方案后航向 RMSE 从 4.2° 降至 2.6°，明确线性化假设仅在中小舵角有效。'
              : '基于 8 m/s 冻结模型（残差较小，独立验证 FIT 91.5%）完成了多方案对比与未见工况验证。对比方案二相对方案一将航向 RMSE 由 4.2° 降至 1.7°、超调压至 5.5%、舵角总变差降至 210° 且横摇峰值控制在 3.2° 以内，零安全硬越限。模型适用边界为小信号线性邻域，大舵角与 10 m/s 高速强阵风下需考虑降速与饱和约束。';
          answers.problem = base;
          answers.identification = base;
          answers.validation = base;
          answers.comparison = base;
          answers.revision = base;
          answers.conclusion = base;
        } else {
          answers.interpretation = archetype === 'guide-default'
            ? '本次仿真完成了既定操作，航向基本跟随目标变化，说明控制器起到了一定调节作用。'
            : archetype === 'active-tuner'
              ? '实测航向 RMSE 为 3.2°，超调约 12%，因为增大阻尼削弱了振荡但略微增加舵角动作，该线性模型在中小舵角邻域内有效。'
              : '实测航向 RMSE 为 1.8°、超调 5.5°、舵角总变差 200°、最大横摇 3.2°。由于结合辨识模型阻尼比与滤波时间常数做了权衡整定，因此在保持零安全越限的前提下兼顾了跟踪精度与执行器代价，明确了大舵角非线性与高速边界的适用局限。';
        }

        const runSnapshot: V2RunScoringSnapshot = {
          runRef: `run-${seq}`,
          stepSequence: seq,
          status: 'completed',
          timeS: 600,
          metrics: archetype === 'guide-default'
            ? { headingRmseDeg: 6.4, headingOvershootPercent: 26, rudderTotalVariationDeg: 1150, maximumRollDeg: 6.8 }
            : archetype === 'active-tuner'
              ? { headingRmseDeg: 3.2, headingOvershootPercent: 12, rudderTotalVariationDeg: 520, maximumRollDeg: 4.5 }
              : { headingRmseDeg: 1.8, headingOvershootPercent: 5.5, rudderTotalVariationDeg: 200, maximumRollDeg: 3.2 },
          fineStepMetrics: {
            values: {
              maximumRollDeg: archetype === 'guide-default' ? 6.8 : archetype === 'active-tuner' ? 4.5 : 3.2,
              rollWarningDurationS: 0,
              surfaceAngleViolationS: 0,
              shaftPowerViolationS: 0,
            },
          },
        };

        const aiRubric = isAiRubricEligibleStep('destroyer', seq)
          ? {
              tier: (archetype === 'guide-default' ? 50 : archetype === 'active-tuner' ? 80 : 100) as 50 | 80 | 100,
              causalClarity: 85,
              evidenceGrounding: 85,
              boundaryAwareness: 85,
              conciseFeedback: '评价完成',
              model: 'test-model',
              provider: 'test',
              inputTokens: 100,
              outputTokens: 50,
            }
          : null;

        const v2Score = scoreVesselStepAttemptV2({
          courseKey: 'destroyer',
          stepSequence: seq,
          outcome: 'submitted',
          answers,
          runs: seq === 20 ? [runSnapshot, { ...runSnapshot, runRef: 'r2' }, { ...runSnapshot, runRef: 'r3' }, { ...runSnapshot, runRef: 'r4' }, { ...runSnapshot, runRef: 'r5' }, { ...runSnapshot, runRef: 'r6' }] : [runSnapshot],
          models: [{ id: 'm1', residualRms: 0.02 }, { id: 'm2', residualRms: 0.015 }],
          comparisons: [5, 6, 10, 20].includes(seq)
            ? [{ id: 'c1', runRef: `run-${seq}`, mode: 'hull_model', purpose: 'validation', actualSampleCount: 200, fitPercent: archetype === 'guide-default' ? 62 : archetype === 'active-tuner' ? 82 : 91.5 }]
            : [],
          aiRubric,
        });

        attemptsBySeq.set(seq, [{
          attemptSeq: 1,
          status: v2Score.safetyViolation ? 'below_target' : 'submitted',
          selectedFinalAt: null,
          explanation: answers.interpretation ?? answers.conclusion,
          scoreResult: { v2Score },
        }]);
      }
      return computeObjectiveCourseProvisionalScore(attemptsBySeq).totalScore;
    }

    const guideScore = simulateFullCourseTotal('guide-default');
    const tunerScore = simulateFullCourseTotal('active-tuner');
    const paretoScore = simulateFullCourseTotal('pareto-master');

    expect(guideScore).toBeGreaterThanOrEqual(72);
    expect(guideScore).toBeLessThanOrEqual(82);
    expect(tunerScore).toBeGreaterThanOrEqual(83);
    expect(tunerScore).toBeLessThanOrEqual(91);
    expect(paretoScore).toBeGreaterThanOrEqual(92);
    expect(paretoScore).toBeLessThanOrEqual(100);
    expect(guideScore).toBeLessThan(tunerScore);
    expect(tunerScore).toBeLessThan(paretoScore);
  });

  it('严重安全越限触发性能维 ≤50% 封顶、照抄清单触发 copySuspect，且历史 legacy-v1 记录平滑兼容', () => {
    const violated = scoreVesselStepAttemptV2({
      courseKey: 'lng',
      stepSequence: 18,
      outcome: 'submitted',
      answers: { predictionTarget: '40', interpretation: '靠泊越过了停止线，船艏剩余距离为 -8 m。' },
      runs: [{
        runRef: 'r18',
        stepSequence: 18,
        status: 'completed',
        timeS: 900,
        berthTermination: { reason: 'stop_line_crossed' },
        fineStepMetrics: { values: { lng: { finalBowClearanceM: -8, final60sLateralMaximumM: 12, maximumCornerHeightM: 0.4, outsideLiquidDomainDurationS: 0, finalNorthGroundSpeedMps: 0.8 } } },
      }],
      models: [],
      comparisons: [],
    });
    expect(violated.safetyViolation).toBe(true);
    expect(violated.ratios.performance).toBeLessThanOrEqual(0.5);

    const checklistCopy = (DESTROYER_STEP_SPECS[5].interpretationSpec?.checklist ?? []).join('，');
    const copied = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 5,
      outcome: 'submitted',
      answers: { predictionChoice: 'symmetric_valid_small_signal', interpretation: checklistCopy },
      runs: [],
      models: [],
      comparisons: [],
    });
    expect(copied.copySuspect).toBe(true);
    expect(copied.ratios.interpretation).toBeLessThan(0.55);

    // 向后兼容无 v2Score 的历史记录
    const legacyMap = new Map<number, ObjectiveAttemptLike[]>();
    for (let seq = 1; seq <= 20; seq += 1) {
      legacyMap.set(seq, [{ attemptSeq: 1, status: 'submitted', selectedFinalAt: null, scoreResult: { score: null } }]);
    }
    const legacySummary = computeObjectiveCourseProvisionalScore(legacyMap);
    expect(legacySummary.scoringMode).toBe('legacy-status-ratio');
    expect(legacySummary.totalScore).toBe(100);
  });

  it('signal-bus 将 below_target 计入已完成资产并赋予 0.75 权重而非硬失败', () => {
    const pbg = loadPbg();
    const index = loadPathAssetIndex();
    const step = pbg.vesselSteps.find((s) => s.id.startsWith('sim:destroyer:step-16')) ?? pbg.vesselSteps[0]!;
    const [, vesselKey, stepKey] = step.id.split(':');
    const bus = computeSignalSnapshotFromEvidence(
      'learner-test-1',
      {
        handoutProgress: [],
        stepAttempts: [{
          experimentKey: `${vesselKey}:round-1`,
          stepKey: `${vesselKey}-${stepKey}`,
          status: 'below_target',
        }],
        modelArtifactCount: 0,
        comparisonArtifactCount: 0,
        simReportCount: 0,
        assessmentAnswers: [],
        wrongAttributions: [],
      },
      pbg,
      index,
    );
    expect(bus.completedAssetIds).toContain(step.id);
    expect(bus.failedVesselStepIds).not.toContain(step.id);
    const skillId = step.skillUnitIds[0]!;
    const state = bus.skillSignals[skillId];
    expect(state?.mastery).toBeCloseTo(0.75, 2);
  });

  it('报告置顶 00 节渲染三张矢量图与脱敏学情评语，教师终审同步重绘 00 节并与第 10 节一致', () => {
    const evidence: VesselReportEvidence = {
      runs: [
        {
          id: 'private-run-16',
          stepSequence: 16,
          timeS: 600,
          status: 'completed',
          configuration: { vessel: 'destroyer-055', initialWaterSpeedMps: 8, environment: 'E1', noiseLevel: 'N1', seed: 1001 },
          input: { controlMode: 'pid', pid: { kp: 1.5, ki: 0.015, kd: 25 }, targetHeadingDeg: 10, feedback: 'measurement', actuators: { shafts: [], surfaces: [] } },
          metrics: { headingRmseDeg: 4.1, headingOvershootPercent: 18, rudderTotalVariationDeg: 820, maximumRollDeg: 5.4 },
        },
        {
          id: 'private-run-17',
          stepSequence: 17,
          timeS: 600,
          status: 'completed',
          configuration: { vessel: 'destroyer-055', initialWaterSpeedMps: 8, environment: 'E1', noiseLevel: 'N1', seed: 1001 },
          input: { controlMode: 'pid', pid: { kp: 1.2, ki: 0.01, kd: 32 }, targetHeadingDeg: 10, feedback: 'measurement', actuators: { shafts: [], surfaces: [] } },
          metrics: { headingRmseDeg: 2.1, headingOvershootPercent: 7.2, rudderTotalVariationDeg: 340, maximumRollDeg: 3.6 },
        },
      ],
      models: [],
      comparisons: [{
        runId: 'private-run-16',
        modelId: 'private-model-1',
        actuatorModelId: null,
        mode: 'hull_model',
        purpose: 'validation',
        timeS: [0, 60],
        actual: [0, 1],
        predicted: [0, 0.96],
        outputUnit: '°/s',
        metrics: { rmse: 0.04, fit_percent: 88.5, peak_error: 0.08 },
      }],
    };
    const now = Date.now();
    const attempts = Array.from({ length: 20 }, (_, i) => ({
      stepKey: `destroyer-step-${i + 1}`,
      attemptSeq: 1,
      status: 'submitted',
      selectedFinalAt: null,
      createdAt: new Date(now - (20 - i) * 60_000),
      scoreResult: {
        v2Score: scoreVesselStepAttemptV2({
          courseKey: 'destroyer',
          stepSequence: i + 1,
          outcome: 'submitted',
          answers: { interpretation: '实测航向 RMSE 为 2.1°，超调 7.2%，因为阻尼增大抑制了振荡。' },
          runs: [],
          models: [],
          comparisons: [],
        }),
      },
    }));
    const built = buildReportDigestAndOverview({
      courseKey: 'destroyer',
      courseTitle: '055型驱逐舰航向控制与操纵性综合实验',
      sections: { problem: 'A', identification: 'B', validation: 'C', comparison: 'D', revision: 'E', conclusion: 'F' },
      assembly: evidence,
      attempts,
      runStartMs: now - 21 * 60_000,
      aiLedger: {
        callCount: 4,
        inputTokens: 1200,
        outputTokens: 600,
        scenarios: ['控灵过程助教'],
        model: 'deepseek-chat',
        provider: 'deepseek',
        deployment: '公有云服务',
        remark: '实测记录',
      },
    });
    expect(built.overview.konlingCalls).toBe(4);
    const hash1 = computeDigestHash(built.digest);
    const hash2 = computeDigestHash(built.digest);
    expect(hash1).toBe(hash2);
    expect(buildDeterministicReportAiAnalysis(built.digest).overallComment).toContain('055型驱逐舰');

    const html = buildVesselCourseReportHtml(
      '055型驱逐舰航向控制与操纵性综合实验',
      { problem: 'A', identification: 'B', validation: 'C', comparison: 'D', revision: 'E', conclusion: 'F' },
      evidence,
      built.provisional.totalScore,
      built.overview,
    );
    expect(html).toContain('个人学情分析与全过程表现总览');
    expect(html).toContain('五维工程能力雷达图');
    expect(html).toContain('20步学习表现与活跃耗时轨迹图');
    expect(html).toContain('055 驱逐舰 · 航向精度、操舵代价与横摇安全权衡对比');
    expect(html).not.toContain('private-run');
    expect(html).not.toContain('private-model');

    const finalized = finalizeVesselReportHtml(html, {
      score: 91,
      reviewerName: '张教授',
      confirmedAt: new Date('2026-12-29T08:00:00Z'),
      feedback: '调优思路清晰，未见工况分析扎实。',
      steps: Array.from({ length: 20 }, (_, i) => {
        const l = vesselCourseStepReviewLimits('destroyer', i + 1);
        return {
          stepSequence: i + 1,
          attemptId: `att-${i + 1}`,
          prediction: Math.round(l.prediction * 0.91 * 100) / 100,
          operation: Math.round(l.operation * 0.91 * 100) / 100,
          performance: Math.round(l.performance * 0.91 * 100) / 100,
          interpretation: Math.round(l.interpretation * 0.91 * 100) / 100,
          feedback: '良好',
        };
      }),
    });
    expect(finalized).toContain('最终总评成绩（教师确认）');
    expect(finalized).toContain('91 / 100');
    expect(finalized).toContain('最终成绩 91/100分');
    expect(finalized).not.toContain('private-run');
  });

  it('脱敏清洗器与实际 LLM 请求构造器绝不泄漏内部标识（含引号/JSON/中文冒号）、UUID、CUID、WASM/Rust 或厂商词，且过期补算绝不覆盖新版 ready', async () => {
    const dirty = '依据 userId="demo-user-123" {"originId":"class-765"} clientRef：sample-123 reportId=cm8abc12345678901234567890 runRef=123e4567-e89b-12d3-a456-426614174000 的 Rust WASM 输出与 DeepSeek 分析，第 16 步航向 RMSE 降至 2.1°。';
    const clean = sanitizeSimulationAiText(dirty);
    expect(clean).not.toMatch(/userId|demo-user-123|originId|class-765|clientRef|sample-123|reportId|runRef|wasm|rust|deepseek|123e4567|cm8abc/i);
    expect(clean).toContain('第 16 步航向 RMSE 降至 2.1°');
    expect(sanitizeSimulationPromptInput(dirty)).not.toMatch(/demo-user-123|class-765|sample-123|cm8abc|123e4567|rust|wasm|deepseek/i);

    const capturedRequests: Array<{ prompt: string; idempotencyKey: string }> = [];
    const fakeProvider = async () => ({
      model: 'test-model',
      serviceId: 'test-svc',
      generate: async (req: { schemaVersion: string; prompt: string; idempotencyKey: string }) => {
        capturedRequests.push({ prompt: req.prompt, idempotencyKey: req.idempotencyKey });
        if (req.schemaVersion === 'vsim-step-ai-rubric.v1') {
          return {
            output: {
              tier: 80,
              causalClarity: 82,
              evidenceGrounding: 80,
              boundaryAwareness: 78,
              conciseFeedback: '分析合理，已引用实测误差。',
            },
            inputTokens: 120,
            outputTokens: 60,
          };
        }
        return {
          output: {
            personaTag: '主动探索·实证进阶型',
            overallComment: '学习者完整完成了驱逐舰 20 步实验，第 16–17 步通过调节微分滤波与阻尼有效改善了航向误差与舵角代价。',
            strengths: ['第 17 步优化了跟踪精度。', '全流程未发生严重越限。'],
            weaknesses: ['第 18 步低速边界量化不足。'],
            suggestions: ['补充跨航速对比。', '复核模型适用边界。'],
          },
          inputTokens: 180,
          outputTokens: 90,
        };
      },
    }) as never;

    await evaluateStepInterpretationWithAiRubric({
      courseKey: 'destroyer',
      courseTitle: '055型驱逐舰',
      stepSequence: 17,
      stepTitle: '综合对照',
      studentText: dirty,
      measuredSummary: { observationExcerpt: dirty, userId: 'secret-user' },
      idempotencySeed: 'cm8report00000000000000001:att-1',
      resolveProvider: fakeProvider,
    });
    expect(capturedRequests.length).toBe(1);
    expect(capturedRequests[0]!.prompt).not.toMatch(/demo-user-123|class-765|sample-123|cm8abc|123e4567|secret-user|rust|wasm|deepseek/i);
    expect(capturedRequests[0]!.idempotencyKey).not.toContain('cm8report');

    // 验证过期补算任务不会覆盖新版 ready 子表，且报告 AI 请求 idempotencyKey 不含原始 reportId
    const fakeReportId = 'cm8report00000000000000099';
    const digestA = {
      courseKey: 'destroyer' as const,
      courseTitle: '055型驱逐舰',
      totalScore: 80,
      tierLabel: '手册基线达标（72–82）',
      completedSteps: 20,
      totalAttempts: 20,
      totalDurationS: 1200,
      bestFitPercent: 78,
      safetyViolationSteps: [],
      copySuspectSteps: [],
      konlingCalls: 1,
      controlChangesTotal: 2,
      radarAxes: [],
      stepHighlights: [],
      tradeoffSnapshot: [],
      studentConclusionExcerpts: { comparison: dirty, revision: '', conclusion: '' },
    };
    const digestB = { ...digestA, totalScore: 93 };
    const hashB = computeDigestHash(digestB);
    let updateManyCalls = 0;
    const fakeDb = {
      virtualSimulationReportAiAnalysis: {
        findUnique: async () => ({
          reportId: fakeReportId,
          digestHash: hashB,
          status: 'ready',
          personaTag: '新版画像',
          overallComment: '新版 ready 评语',
          strengths: ['新版亮点'],
          weaknesses: ['新版不足'],
          suggestions: ['新版建议'],
          model: 'm',
          provider: 'p',
          inputTokens: 10,
          outputTokens: 10,
          generatedAt: new Date(),
        }),
        updateMany: async () => {
          updateManyCalls += 1;
          return { count: 0 };
        },
      },
    } as never;

    const staleRes = await generateAndPersistCourseReportAiAnalysis(fakeDb, {
      reportId: fakeReportId,
      userId: 'u1',
      digest: digestA,
      requireCurrentDigest: true,
      allowAsyncBackfill: false,
      recordLedger: false,
      resolveProvider: fakeProvider,
    });
    expect(staleRes.stale).toBe(true);
    expect(staleRes.overallComment).toBe('新版 ready 评语');
    expect(updateManyCalls).toBe(0);
    expect(capturedRequests.length).toBe(1); // 过期任务甚至不调用 LLM

    // 验证新报告调用 LLM 时不泄漏原始 reportId 与脏文本
    const freshDb = {
      virtualSimulationReportAiAnalysis: {
        findUnique: async () => ({
          reportId: fakeReportId,
          digestHash: computeDigestHash(digestA),
          status: 'fallback',
          personaTag: 'old',
          overallComment: 'old',
          strengths: [],
          weaknesses: [],
          suggestions: [],
          model: null,
          provider: null,
          inputTokens: 0,
          outputTokens: 0,
          generatedAt: new Date(),
        }),
        updateMany: async () => ({ count: 1 }),
      },
    } as never;
    const freshRes = await generateAndPersistCourseReportAiAnalysis(freshDb, {
      reportId: fakeReportId,
      userId: 'u1',
      digest: digestA,
      requireCurrentDigest: true,
      allowAsyncBackfill: false,
      recordLedger: false,
      resolveProvider: fakeProvider,
    });
    expect(freshRes.status).toBe('ready');
    expect(capturedRequests.length).toBe(2);
    expect(capturedRequests[1]!.idempotencyKey).not.toContain(fakeReportId);
    expect(capturedRequests[1]!.prompt).not.toMatch(/demo-user-123|class-765|sample-123|cm8abc|123e4567|rust|wasm|deepseek/i);
  });

  it('封堵双审安全与评分边界回归：空预测不当作0、未完整1s运行不绕过越限封顶、最新尝试覆盖旧高分、预览不虚构成绩与元注释Base64免疫', () => {
    // 1) 空数值预测不能按 Number('')===0 给高分
    const blankTarget = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 10,
      outcome: 'submitted',
      answers: { predictionTarget: '', predictionRationale: '完整推理说明以验证不被空目标拉高。', interpretation: '实测超调 12%。' },
      runs: [],
      models: [],
      comparisons: [],
    });
    expect(blankTarget.flags).toContain('prediction_missing');
    expect(blankTarget.ratios.prediction).toBeLessThan(0.5);

    // 2) 驱逐舰第 17 步：越限完整运行后追加 1 秒未完整运行不得绕过 0.50 安全封顶
    const violatingFullRun: V2RunScoringSnapshot = {
      runRef: 'r-full',
      stepSequence: 17,
      status: 'completed',
      timeS: 600,
      metrics: { headingRmseDeg: 2.0, headingOvershootPercent: 6, rudderTotalVariationDeg: 200, maximumRollDeg: 9.2 },
      fineStepMetrics: { values: { maximumRollDeg: 9.2, rollWarningDurationS: 8, surfaceAngleViolationS: 0, shaftPowerViolationS: 0 } },
    };
    const shortUnfinishedRun: V2RunScoringSnapshot = {
      runRef: 'r-1s',
      stepSequence: 17,
      status: 'completed',
      stopReason: 'arrival',
      timeS: 1,
      metrics: { headingRmseDeg: 0.1, headingOvershootPercent: 0, rudderTotalVariationDeg: 0, maximumRollDeg: 0.1 },
      fineStepMetrics: { values: { maximumRollDeg: 0.1, rollWarningDurationS: 0, surfaceAngleViolationS: 0, shaftPowerViolationS: 0 } },
    };
    const antiBypass = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 17,
      outcome: 'submitted',
      answers: { interpretation: '横摇超限持续 8 秒。' },
      runs: [violatingFullRun, shortUnfinishedRun],
      models: [],
      comparisons: [],
    });
    expect(antiBypass.safetyViolation).toBe(true);
    expect(antiBypass.ratios.performance).toBeLessThanOrEqual(0.5);

    // 空运行集也不能获 0.68 默认高分
    const emptyPerf = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 17,
      outcome: 'submitted',
      answers: { interpretation: '未提交有效运行。' },
      runs: [],
      models: [],
      comparisons: [],
    });
    expect(emptyPerf.ratios.performance).toBeLessThanOrEqual(0.5);

    // 3) 未经服务端核验的 browser FIT 不能获得高 FIT 加分
    const unverifiedFit = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 5,
      outcome: 'submitted',
      answers: { predictionChoice: 'symmetric_valid_small_signal', interpretation: '独立验证完成。' },
      runs: [],
      models: [],
      comparisons: [{ id: 'c1', runRef: 'r5', mode: 'hull_model', purpose: 'validation', actualSampleCount: 200, fitPercent: 100, metricsVerified: false }],
    });
    const verifiedFit = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 5,
      outcome: 'submitted',
      answers: { predictionChoice: 'symmetric_valid_small_signal', interpretation: '独立验证完成。' },
      runs: [],
      models: [],
      comparisons: [{ id: 'c1', runRef: 'r5', mode: 'hull_model', purpose: 'validation', actualSampleCount: 200, fitPercent: 100, metricsVerified: true }],
    });
    expect(verifiedFit.ratios.operation).toBeGreaterThan(unverifiedFit.ratios.operation);
    // 未核验 FIT 亦不得通过数字引用池拉高解释分
    const interpWithLowUnverified = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 20,
      outcome: 'submitted',
      answers: { problem: 'A', identification: 'B', validation: 'C', comparison: 'D', revision: 'E', conclusion: '独立验证 FIT 为 91%，误差可控。' },
      runs: [],
      models: [],
      comparisons: [{ id: 'c1', runRef: 'r5', mode: 'hull_model', purpose: 'validation', actualSampleCount: 200, fitPercent: 10, metricsVerified: false }],
    });
    const interpWithHighUnverified = scoreVesselStepAttemptV2({
      courseKey: 'destroyer',
      stepSequence: 20,
      outcome: 'submitted',
      answers: { problem: 'A', identification: 'B', validation: 'C', comparison: 'D', revision: 'E', conclusion: '独立验证 FIT 为 91%，误差可控。' },
      runs: [],
      models: [],
      comparisons: [{ id: 'c1', runRef: 'r5', mode: 'hull_model', purpose: 'validation', actualSampleCount: 200, fitPercent: 91, metricsVerified: false }],
    });
    expect(interpWithHighUnverified.ratios.interpretation).toBe(interpWithLowUnverified.ratios.interpretation);

    // 破冰船第 17 步合法提前抵达北向 800 m（850 s）按完整运行正常评分，不误判为 0.45
    const iceArrivedEarly = scoreVesselStepAttemptV2({
      courseKey: 'icebreaker',
      stepSequence: 17,
      outcome: 'submitted',
      answers: { interpretation: '850 s 顺利抵达北向 800.2 m 终点。' },
      runs: [{
        runRef: 'r-ice-17',
        stepSequence: 17,
        status: 'completed',
        stopReason: 'arrival',
        timeS: 850,
        metrics: { finalNorthM: 800.2, iceTaskCompleted: 1, maximumCrossTrackM: 12, stallDurationS: 0, energyPerDistanceJPerM: 2.4e6 },
        fineStepMetrics: { values: { rollWarningDurationS: 0, systemPowerViolationS: 0 } },
      }],
      models: [],
      comparisons: [],
    });
    expect(iceArrivedEarly.ratios.performance).toBeGreaterThan(0.9);

    // 4) 重试或第 20 步重交：未终选时按最新 attemptSeq 取代表尝试，不保留旧高分
    const rep = selectRepresentativeStepAttempt([
      { attemptSeq: 1, status: 'submitted', selectedFinalAt: null, scoreResult: { v2Score: { version: 'v2-tiered-rubric', earnedPoints: 9 } } },
      { attemptSeq: 2, status: 'submitted', selectedFinalAt: null, scoreResult: { v2Score: { version: 'v2-tiered-rubric', earnedPoints: 6 } } },
    ]);
    expect(rep?.attemptSeq).toBe(2);

    // 5) 邮轮第 19 步策略矛盾解释扣分
    const cruiseContradict = scoreVesselStepAttemptV2({
      courseKey: 'cruise',
      stepSequence: 19,
      outcome: 'submitted',
      answers: { predictionChoice: 'slow', interpretation: '本次仿真没有降速且无故障发生，船体平稳。' },
      runs: [{
        runRef: 'rc19',
        stepSequence: 19,
        status: 'completed',
        timeS: 900,
        courseSettings: { faultStrategy: 'slow' },
        cruiseDerivedMetrics: { postFaultRollPeakDeg: 9.0, msiPercent: 25, momentSaturationPercent: 40 },
      }],
      models: [],
      comparisons: [],
    });
    expect(cruiseContradict.flags).toContain('strategy_explanation_contradiction');
    expect(cruiseContradict.ratios.prediction).toBeLessThanOrEqual(0.55);

    const cruiseKeepContradict = scoreVesselStepAttemptV2({
      courseKey: 'cruise',
      stepSequence: 19,
      outcome: 'submitted',
      answers: { predictionChoice: 'keep', interpretation: '全程无故障发生，双鳍完好。' },
      runs: [{
        runRef: 'rc19-keep',
        stepSequence: 19,
        status: 'completed',
        timeS: 900,
        courseSettings: { faultStrategy: 'keep' },
        cruiseDerivedMetrics: { postFaultRollPeakDeg: 4.0, msiPercent: 12, momentSaturationPercent: 20 },
      }],
      models: [],
      comparisons: [],
    });
    expect(cruiseKeepContradict.flags).toContain('strategy_explanation_contradiction');

    // 6) 预览对 failed 运行绝不虚构 78%/12% 得分、90s 耗时或“零硬越限”
    const preview = buildPreviewOverviewFromEvidence({
      runs: [{
        id: 'r-fail',
        stepSequence: 17,
        timeS: 10,
        status: 'failed',
        configuration: { vessel: 'destroyer-055', initialWaterSpeedMps: 8, environment: 'E1', noiseLevel: 'N1', seed: 17 },
        input: { controlMode: 'pid', pid: { kp: 1, ki: 0, kd: 10 }, targetHeadingDeg: 10, feedback: 'measurement', actuators: { shafts: [], surfaces: [] } },
      }],
      models: [],
      comparisons: [],
    });
    expect(preview.completedSteps).toBe(0);
    expect(preview.safetyViolationCount).toBeNull();
    expect(preview.stepTrajectory[16]?.status).toBe('failed');
    expect(preview.stepTrajectory[16]?.ratioPct).toBe(0);
    expect(preview.stepTrajectory[16]?.earnedPoints).toBe(0);
    expect(preview.stepTrajectory[16]?.durationS).toBe(0);
    const formalFallbackPreview = buildPreviewOverviewFromEvidence({ runs: [], models: [], comparisons: [] }, 88);
    expect(formalFallbackPreview.safetyViolationCount).toBeNull();
    expect(formalFallbackPreview.stepTrajectory[0]?.earnedPoints).toBe(0);

    // 7) Base64 元注释免疫 --!> 逃逸，且 read-time hydrate 无损升级 Section 00
    const hostileHtml = buildVesselCourseReportHtml(
      '055型驱逐舰',
      { problem: '--!><script>alert(1)</script>', identification: 'B', validation: 'C', comparison: 'D', revision: 'E', conclusion: 'F' },
      { runs: [], models: [], comparisons: [] },
      85,
      {
        ...preview,
        score: 85,
        safetyViolationCount: 0,
        aiCommentary: {
          status: 'fallback',
          personaTag: '测试--!><img src=x>',
          overallComment: '包含--!>的文本',
          strengths: ['a'],
          weaknesses: ['b'],
          suggestions: ['c'],
        },
      },
    );
    expect(hostileHtml).toContain('<!-- REPORT_OVERVIEW_META_B64:');
    expect(hostileHtml).not.toContain('<script>');
    expect(decodeOverviewMetaFromHtml(hostileHtml)?.score).toBe(85);
    const hydrated = hydrateReportHtmlWithAiAnalysis(hostileHtml, {
      status: 'ready',
      personaTag: '升级后画像',
      overallComment: '异步补算完成后的个性化评语。',
      strengths: ['优势1'],
      weaknesses: ['不足1'],
      suggestions: ['建议1'],
      generatedAt: new Date('2026-12-29T09:00:00Z'),
    });
    expect(hydrated).toContain('异步补算完成后的个性化评语');
    expect(decodeOverviewMetaFromHtml(hydrated)?.aiCommentary.status).toBe('ready');
  });
});
