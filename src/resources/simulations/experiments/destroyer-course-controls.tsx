'use client';

import { useEffect, useMemo } from 'react';
import { Activity, Compass, Navigation, Settings, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { cn } from '@/lib/utils';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';
import { DEFAULT_NOMOTO_PARAMS } from '../core/constants';
import {
  SimChip,
  SimField,
  SimLockedChip,
  SimNotice,
  SimPanelSection,
  SimPanelStack,
  SimReadout,
  SimReadoutGrid,
  SimRunControls,
  SimSegmented,
  SimStatusStrip,
} from '../components/simulation-panels';
import { simulationUi } from '../components/simulation-ui';
import { MeasurementWindow } from './measurement-window';
import { ModelComparisonCurve } from './model-comparison-curve';
import { DESTROYER_COURSE_STEPS, destroyerCourseVariants } from './destroyer-course';
import type { DestroyerCourseSettings } from './destroyer-course-adapter';
import type { VesselRunSummary } from '@/features/simulations/local-evidence-store';
import type { FrozenVesselStudentModel } from './student-analysis';
import { partitionFrozenModels, partitionModelComparisons } from './artifact-hygiene';
import { designStudentHeadingController } from './student-analysis';
import { headingControllerSignature } from './destroyer-evidence';
import { studentModelFormula } from './student-model-presentation';

export function DestroyerCourseControls({
  session,
  timeS,
}: {
  session: VesselExperimentController<DestroyerCourseSettings>;
  timeS: number;
}) {
  const course = session.course;
  const sequence = session.step.seq;
  const contract = DESTROYER_COURSE_STEPS[sequence - 1] ?? DESTROYER_COURSE_STEPS[0];
  const models = useMemo(() => course?.models ?? [], [course?.models]);
  const comparisons = useMemo(() => course?.comparisons ?? [], [course?.comparisons]);
  const designModelId = course?.designModelId ?? '';
  const predictionActuatorId = course?.settings.predictionActuatorId ?? '';

  const { activeModels } = useMemo(() => partitionFrozenModels(models), [models]);
  const { activeComparisons } = useMemo(
    () => partitionModelComparisons(comparisons, models),
    [comparisons, models],
  );

  const isHull8Model = (model: FrozenVesselStudentModel) =>
    model.channel === 'rudder-to-yaw' &&
    model.payload.structure.kind === 'nomoto1' &&
    Number(model.payload.operatingPoint.speedMps) === 8;

  const activeDesignModels = useMemo(() => activeModels.filter(isHull8Model), [activeModels]);
  const designModels = useMemo(() => {
    const selectedIfArchived = designModelId && !activeDesignModels.some((m) => m.id === designModelId)
      ? models.find((m) => m.id === designModelId && isHull8Model(m))
      : undefined;
    return selectedIfArchived ? [...activeDesignModels, selectedIfArchived] : activeDesignModels;
  }, [activeDesignModels, models, designModelId]);

  const hullModels = useMemo(() => {
    const activeHulls = activeModels.filter((model) => model.channel === 'rudder-to-yaw');
    if (designModelId && !activeHulls.some((m) => m.id === designModelId)) {
      const selected = models.find((m) => m.id === designModelId && m.channel === 'rudder-to-yaw');
      if (selected) return [...activeHulls, selected];
    }
    return activeHulls;
  }, [activeModels, models, designModelId]);
  const actuatorModels = useMemo(() => {
    const activeActuators = activeModels.filter((model) => model.channel === 'rudder-servo');
    if (predictionActuatorId && !activeActuators.some((m) => m.id === predictionActuatorId)) {
      const selected = models.find((m) => m.id === predictionActuatorId && m.channel === 'rudder-servo');
      if (selected) return [...activeActuators, selected];
    }
    return activeActuators;
  }, [activeModels, models, predictionActuatorId]);

  const setCourseDesignModelId = course?.setDesignModelId;
  useEffect(() => {
    if (sequence >= 9 && sequence < 18 && !designModelId && activeDesignModels.length > 0 && setCourseDesignModelId) {
      setCourseDesignModelId(activeDesignModels[activeDesignModels.length - 1]!.id);
    }
  }, [sequence, designModelId, activeDesignModels, setCourseDesignModelId]);

  const selectedDesignModel = useMemo(
    () => designModels.find((model) => model.id === designModelId) ?? null,
    [designModels, designModelId],
  );
  const activeHeadingDesign = useMemo(() => {
    if (!selectedDesignModel) return null;
    try {
      return designStudentHeadingController(selectedDesignModel);
    } catch {
      return null;
    }
  }, [selectedDesignModel]);

  const pidSettings = course?.settings.pid;
  const modeSettings = course?.settings.controlMode;
  const gainOutOfRange = useMemo(() => {
    if (sequence < 9 || !activeHeadingDesign || !pidSettings || !modeSettings) return '';
    const { kp, ki, kd } = pidSettings;
    if (
      kp < activeHeadingDesign.kpMinimum ||
      kp > activeHeadingDesign.kpMaximum ||
      (modeSettings !== 'p' && (kd < 0 || kd > activeHeadingDesign.kdMaximum)) ||
      (modeSettings === 'pid' && (ki < 0 || ki > kp / 30))
    ) {
      return `控制参数超出允许范围（Kp: ${activeHeadingDesign.kpMinimum.toFixed(3)}–${activeHeadingDesign.kpMaximum.toFixed(3)}，Kd: 0–${activeHeadingDesign.kdMaximum.toFixed(2)}，Ki ≤ Kp/30），请先调整参数后再开始运行。`;
    }
    return '';
  }, [sequence, activeHeadingDesign, pidSettings, modeSettings]);

  const tourActive = Boolean(session.tour?.active);
  const controlsEnabled = Boolean(
    course && contract.stepKind !== 'analysis' && course.ready && !session.busy && !tourActive,
  );
  const scriptedRudder = contract.events.some((event) => event.rudderDeg !== undefined);
  const manualMode = course?.settings.controlMode === 'manual';
  const courseCompleted = Boolean(course?.completed);
  const setCourseSettings = course?.setSettings;

  useEffect(() => {
    if (!controlsEnabled || !manualMode || scriptedRudder || courseCompleted || !setCourseSettings) {
      return;
    }
    const maxRudder = DEFAULT_NOMOTO_PARAMS.maxRudderDeg;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable ||
          target.getAttribute('role') === 'slider')
      ) {
        return;
      }
      const stepDeg = event.shiftKey ? 5 : 1;
      let delta: number | null = null;
      let resetToZero = false;
      if (event.key === 'ArrowLeft' || event.code === 'KeyA') delta = -stepDeg;
      else if (event.key === 'ArrowRight' || event.code === 'KeyD') delta = stepDeg;
      else if (event.key === '0' || event.key === 'Home') resetToZero = true;
      if (delta === null && !resetToZero) return;

      event.preventDefault();
      setCourseSettings((previous) => {
        const nextRudder = resetToZero
          ? 0
          : Math.max(-maxRudder, Math.min(maxRudder, Math.round(previous.manualRudderDeg + (delta ?? 0))));
        if (nextRudder === previous.manualRudderDeg) return previous;
        return { ...previous, manualRudderDeg: nextRudder };
      });
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [controlsEnabled, manualMode, scriptedRudder, courseCompleted, setCourseSettings]);

  if (!course) return null;

  const settings = course.settings;
  const locked = session.busy || course.running || timeS > 0 || tourActive;
  const variants = destroyerCourseVariants(sequence);

  const update = (patch: Partial<DestroyerCourseSettings>) => {
    course.setSettings((previous) => ({ ...previous, ...patch }));
  };

  const gainBounds = activeHeadingDesign
    ? {
        kp: { min: activeHeadingDesign.kpMinimum, max: activeHeadingDesign.kpMaximum, step: 0.001, digits: 3 },
        ki: { min: 0, max: settings.pid.kp / 30, step: 0.0001, digits: 4 },
        kd: { min: 0, max: activeHeadingDesign.kdMaximum, step: 0.01, digits: 2 },
      }
    : undefined;

  const gainSliders = [
    { id: 'kp' as const, label: 'Kp', max: 5, step: 0.1, digits: 1 },
    { id: 'kd' as const, label: 'Kd', max: 50, step: 1, digits: 0 },
    { id: 'ki' as const, label: 'Ki', max: 0.1, step: 0.001, digits: 3 },
  ]
    .map((gain) => ({ ...gain, min: 0, ...gainBounds?.[gain.id] }))
    .filter(
      (gain) =>
        contract.studentControls.some((control) => control.key === gain.id) &&
        (gain.id !== 'ki' || settings.controlMode === 'pid') &&
        (gain.id !== 'kd' || settings.controlMode === 'pd' || settings.controlMode === 'pid'),
    );

  const forecast = course.comparisons
    .filter((item) => item.purpose === 'forecast' && item.runId === course.plannedRunId)
    .at(-1);

  const currentRun = course.currentRun?.();

  if (contract.stepKind === 'analysis') {
    const finishedRuns = course.runs.filter((run) => run.stoppedAtMs !== null && run.sampleCount > 0);
    const activeHullList = activeModels.filter((m) => m.channel === 'rudder-to-yaw');
    const trainingRunIds = new Set(activeHullList.flatMap((m) => m.payload.trainingRuns.map((w) => w.runRef)));
    const validationRunIds = new Set(
      activeComparisons
        .filter((comp) => {
          if (comp.purpose === 'forecast' || comp.actual.length === 0) return false;
          const model = activeHullList.find((m) => m.id === comp.modelId);
          const run = finishedRuns.find((r) => r.id === comp.runId);
          return Boolean(
            model &&
              run &&
              model.createdAtMs < run.createdAtMs &&
              !model.payload.trainingRuns.some((w) => w.runRef === comp.runId),
          );
        })
        .map((c) => c.runId),
    );
    const runRoleTag = (run: VesselRunSummary): string => {
      if (trainingRunIds.has(run.id)) return '模型辨识';
      if (validationRunIds.has(run.id)) return '独立验证';
      if ([11, 12, 15, 16, 17].includes(run.stepSequence)) return '方案对照';
      if ([18, 19].includes(run.stepSequence)) return '边界验证';
      return '实测运行';
    };
    const pickRecommendedRunIds = (): string[] => {
      const picked: string[] = [];
      const add = (id?: string) => {
        if (id && !picked.includes(id)) picked.push(id);
      };
      const trainRun = finishedRuns.find((r) => trainingRunIds.has(r.id));
      add(trainRun?.id);
      const valRun = finishedRuns.find((r) => validationRunIds.has(r.id));
      add(valRun?.id);
      const controlled = finishedRuns.filter(
        (run) =>
          run.stopReason !== 'failure' &&
          run.initialInput.controlMode !== 'manual' &&
          run.lastTimeS + 1e-7 >= (DESTROYER_COURSE_STEPS[run.stepSequence - 1]?.runDurationS ?? Infinity),
      );
      let pairFound = false;
      for (let i = 0; i < controlled.length && !pairFound; i += 1) {
        const first = controlled[i]!;
        for (let j = i + 1; j < controlled.length; j += 1) {
          const second = controlled[j]!;
          if (
            first.durationS === second.durationS &&
            JSON.stringify(first.configuration) === JSON.stringify(second.configuration) &&
            JSON.stringify(DESTROYER_COURSE_STEPS[first.stepSequence - 1].events) ===
              JSON.stringify(DESTROYER_COURSE_STEPS[second.stepSequence - 1].events) &&
            headingControllerSignature(first.finalInput ?? first.initialInput) !==
              headingControllerSignature(second.finalInput ?? second.initialInput)
          ) {
            add(first.id);
            add(second.id);
            pairFound = true;
            break;
          }
        }
      }
      for (const run of finishedRuns) {
        if (picked.length >= 4) break;
        if (run.stopReason !== 'failure') add(run.id);
      }
      return picked;
    };
    return (
      <SimPanelStack>
        <p className="text-xs leading-5 text-platform-fg-secondary">
          请在评估页签选择已保存的量测，完成模型辨识、特征分析或报告证据整理。
        </p>
        {sequence === 20 ? (
          <SimPanelSection
            title="报告引用的本人运行"
            icon={Activity}
            aside={<SimChip tone={course.reportRunIds.length >= 4 ? 'success' : 'warning'}>已选 {course.reportRunIds.length} 次</SimChip>}
          >
            <div className="space-y-1.5">
              <Button
                type="button"
                size="sm"
                variant="outline"
                className={simulationUi.buttonOutline}
                data-destroyer-auto-select-report-runs
                disabled={finishedRuns.length === 0}
                onClick={() => course.setReportRunIds(pickRecommendedRunIds())}
              >
                一键补选推荐证据运行
              </Button>
              {finishedRuns.map((run) => (
                  <label key={run.id} className="flex items-center gap-2 py-0.5 text-xs text-platform-fg-secondary">
                    <input
                      type="checkbox"
                      checked={course.reportRunIds.includes(run.id)}
                      onChange={(event) => {
                        course.setReportRunIds((previous) =>
                          event.target.checked
                            ? [...previous, run.id]
                            : previous.filter((id) => id !== run.id),
                        );
                      }}
                    />
                    <span className="min-w-0 flex-1">
                      第{run.stepSequence}步 · {run.durationS.toFixed(1)}s · {new Date(run.createdAtMs).toLocaleTimeString('zh-CN')}
                    </span>
                    <span className="shrink-0 rounded bg-cyan-500/15 px-1.5 py-0.5 text-[10px] text-cyan-800 dark:text-cyan-200">
                      {runRoleTag(run)}
                    </span>
                  </label>
                ))}
            </div>
          </SimPanelSection>
        ) : null}
      </SimPanelStack>
    );
  }

  const preStartMissingReason =
    sequence >= 18 && !settings.controllerSourceRunId
      ? '请先在下方「已冻结的本人控制方案」选择第 16 或第 17 步保存的控制方案，再点击「开始」。'
      : sequence >= 9 && !selectedDesignModel
        ? '请先在下方「基于本人模型的控制设计」选择 8 m/s 本人一阶船体模型，再点击「开始」。'
        : '';

  return (
    <SimPanelStack>
      {gainOutOfRange ? (
        <SimNotice tone="danger" title="参数超出允许范围" data-settings-validation-error>
          {gainOutOfRange}
        </SimNotice>
      ) : null}

      {!course.running && timeS === 0 && !course.completed && preStartMissingReason ? (
        <SimNotice tone="warning" data-destroyer-prestart-warning>
          {preStartMissingReason}
        </SimNotice>
      ) : null}

      <SimRunControls
        running={course.running}
        primaryLabel={course.completed ? '已结束' : course.running ? '暂停' : '开始'}
        onPrimary={course.running ? () => void course.pause() : () => void course.start()}
        primarySoundStart={!course.running}
        onReset={() => void course.reset()}
        disabled={!controlsEnabled}
        primaryDisabled={!controlsEnabled || course.completed || (!course.running && timeS === 0 && Boolean(preStartMissingReason))}
        primaryDisabledReason={
          !course.ready
            ? '仿真引擎或实验进度仍在准备中，请稍候再点击「开始」。'
            : course.completed
              ? '本次仿真已到达终点。可直接继续完成下方观察配对与解释后提交，或点击右侧「重置」开始新一轮运行。'
              : !course.running && timeS === 0 && preStartMissingReason
                ? preStartMissingReason
                : undefined
        }
        onDisabledPrimaryClick={(reason) => session.notifyFeedback?.(reason, 'warning')}
      />

      {course.completed ? (
        <SimNotice tone="accent" data-run-completed-hint>
          本次运行已结束。仍可继续完成或修改下方观察配对并提交本步；如需重新采集数据请点击「重置」。
        </SimNotice>
      ) : null}

      <SimPanelSection title="控制模式" icon={Settings} aside={<SimLockedChip locked={!controlsEnabled} />}>
        <SimSegmented
          ariaLabel="控制模式"
          value={settings.controlMode}
          disabled={!controlsEnabled || [18, 19].includes(sequence)}
          onChange={(mode) => update({ controlMode: mode as DestroyerCourseSettings['controlMode'] })}
          options={(['manual', 'p', 'pd', 'pid'] as const).map((mode) => ({
            value: mode,
            label: mode,
            disabled: !contract.allowedModes.includes(mode),
          }))}
        />
      </SimPanelSection>

      {settings.controlMode === 'manual' ? (
        <SimPanelSection
          title="手操舵"
          icon={Navigation}
          aside={scriptedRudder ? <SimLockedChip locked>舵角锁定</SimLockedChip> : null}
        >
          <SimField label="手操舵角" value={`${settings.manualRudderDeg.toFixed(0)}°`}>
            <div data-destroyer-rudder-slider className="space-y-1.5">
              <Slider
                value={[settings.manualRudderDeg]}
                centeredOrigin={0}
                min={-DEFAULT_NOMOTO_PARAMS.maxRudderDeg}
                max={DEFAULT_NOMOTO_PARAMS.maxRudderDeg}
                step={1}
                disabled={!controlsEnabled || scriptedRudder}
                onValueChange={([value]) => update({ manualRudderDeg: value })}
                aria-label="手操舵角"
                className={simulationUi.slider}
              />
              <div className="flex items-center justify-between font-mono text-[10px] text-platform-fg-muted">
                <span>-{DEFAULT_NOMOTO_PARAMS.maxRudderDeg}° 左满舵</span>
                <span>0° 正舵</span>
                <span>+{DEFAULT_NOMOTO_PARAMS.maxRudderDeg}° 右满舵</span>
              </div>
              {!scriptedRudder ? (
                <div className="flex flex-wrap items-center justify-between gap-1.5 pt-0.5">
                  <div className="flex items-center gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(simulationUi.buttonOutline, 'h-6 px-2 text-[11px] font-mono')}
                      disabled={!controlsEnabled || course.completed}
                      onClick={() => update({
                        manualRudderDeg: Math.max(-DEFAULT_NOMOTO_PARAMS.maxRudderDeg, settings.manualRudderDeg - 5),
                      })}
                    >
                      -5°
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(simulationUi.buttonOutline, 'h-6 px-2 text-[11px]')}
                      disabled={!controlsEnabled || course.completed || settings.manualRudderDeg === 0}
                      onClick={() => update({ manualRudderDeg: 0 })}
                    >
                      回正 0°
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className={cn(simulationUi.buttonOutline, 'h-6 px-2 text-[11px] font-mono')}
                      disabled={!controlsEnabled || course.completed}
                      onClick={() => update({
                        manualRudderDeg: Math.min(DEFAULT_NOMOTO_PARAMS.maxRudderDeg, settings.manualRudderDeg + 5),
                      })}
                    >
                      +5°
                    </Button>
                  </div>
                  <span className="text-[10px] text-platform-fg-muted">键盘 ← / → 调舵 ±1°（Shift ±5°），0 键回正</span>
                </div>
              ) : null}
            </div>
          </SimField>
        </SimPanelSection>
      ) : null}

      {gainSliders.length > 0 ? (
        <SimPanelSection
          title="PID 参数整定"
          icon={SlidersHorizontal}
          aside={locked || [18, 19].includes(sequence) ? <SimLockedChip locked>参数锁定</SimLockedChip> : null}
        >
          <div className="space-y-3">
            {gainSliders.map((gain) => (
              <SimField key={gain.id} label={gain.label} value={settings.pid[gain.id].toFixed(gain.digits)}>
                <Slider
                  value={[settings.pid[gain.id]]}
                  min={gain.min}
                  max={gain.max}
                  step={gain.step}
                  disabled={!controlsEnabled || [18, 19].includes(sequence)}
                  onValueChange={([value]) => {
                    const nextPid = { ...settings.pid, [gain.id]: value };
                    nextPid.ki = Math.min(nextPid.ki, nextPid.kp / 30);
                    update({
                      pid: nextPid,
                      ...(gain.id === 'kp' ? { kpMultiplier: undefined } : {}),
                    });
                  }}
                  aria-label={gain.label}
                  className={simulationUi.slider}
                />
              </SimField>
            ))}
          </div>
        </SimPanelSection>
      ) : null}

      {sequence >= 9 && sequence < 18 ? (
        <SimPanelSection title="基于本人模型的控制设计" icon={Compass}>
          <div className="space-y-2">
            <select
              className="sim-hud-input"
              aria-label="用于控制设计的一阶船体模型"
              value={course.designModelId}
              disabled={locked}
              onChange={(event) => course.setDesignModelId(event.target.value)}
            >
              <option value="">选择8 m/s工况的本人一阶模型</option>
              {designModels.map((model, index) => (
                <option key={model.id} value={model.id}>
                  {model.label} · 版本{index + 1}
                </option>
              ))}
            </select>
            {designModels.length === 0 ? (
              <SimNotice tone="warning" data-destroyer-empty-design-model-hint>
                暂无可用的 8 m/s 本人一阶船体模型：请先在第 3 步完成 +5° 舵阶跃运行，并在第 4 步「评估」页签辨识并冻结 8 m/s 船体模型。
              </SimNotice>
            ) : null}
            {activeHeadingDesign && selectedDesignModel ? (
              <div className="space-y-2 text-xs text-platform-fg-secondary">
                <p>{studentModelFormula(selectedDesignModel.payload.structure, selectedDesignModel.payload.ioContract)}</p>
                <p>
                  阻尼比 ζ = {activeHeadingDesign.dampingRatio}，固有频率 ωₙ ={' '}
                  {activeHeadingDesign.naturalFrequencyRadS.toFixed(4)} rad/s
                </p>
                <p>
                  建议Kp = {activeHeadingDesign.kp >= 0.001 ? activeHeadingDesign.kp.toFixed(3) : activeHeadingDesign.kp.toExponential(2)}，Kd = {activeHeadingDesign.kd.toFixed(2)}。Kp可调为建议值的0.2–3倍，Ki上限为Kp/30。
                </p>
                {activeHeadingDesign.kp < 0.005 ? (
                  <SimNotice tone="warning" data-destroyer-abnormal-kp-warning>
                    当前选中的 8 m/s 船体模型建议 Kp 异常偏小（{activeHeadingDesign.kp.toExponential(2)}），通常是第 4 步模型增益异常偏大所致；请前往第 4 步「评估」页签将窗口覆盖舵阶跃过程（如 15–200 s）重新辨识并冻结 8 m/s 模型后再做本步。
                  </SimNotice>
                ) : null}
                {sequence === 16 || sequence === 17 ? (
                  <p className="rounded border border-platform-border/70 bg-platform-surface/60 px-2.5 py-1.5 text-[11px] leading-4 text-platform-fg-secondary" data-destroyer-autonomous-tuning-band>
                    综合设计阶段（第 {sequence} 步）关闭一键套用建议初值：请依据本人模型稳定参考区间（Kp ≈ {(activeHeadingDesign.kp * 0.5).toFixed(3)}–{(activeHeadingDesign.kp * 1.8).toFixed(3)}，Kd ≈ {(activeHeadingDesign.kd * 0.5).toFixed(1)}–{(activeHeadingDesign.kd * 1.8).toFixed(1)}），结合风浪流与噪声权衡自主整定。
                  </p>
                ) : (
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className={simulationUi.buttonOutline}
                    disabled={locked}
                    onClick={() => {
                      update({
                        kpMultiplier: 1,
                        pid: {
                          kp: activeHeadingDesign.kp,
                          ki: settings.controlMode === 'pid' ? activeHeadingDesign.ki : 0,
                          kd:
                            settings.controlMode === 'pd' || settings.controlMode === 'pid'
                              ? activeHeadingDesign.kd
                              : 0,
                        },
                      });
                    }}
                  >
                    应用建议初值
                  </Button>
                )}
                {sequence === 9 ? (
                  <SimSegmented
                    ariaLabel="比例增益相对建议值"
                    value={String(settings.kpMultiplier ?? (settings.pid.kp / activeHeadingDesign.kp))}
                    onChange={(value) => {
                      const mult = Number(value);
                      update({
                        kpMultiplier: mult,
                        pid: { kp: activeHeadingDesign.kp * mult, ki: 0, kd: 0 },
                      });
                    }}
                    disabled={locked}
                    options={[
                      { value: '0.5', label: '0.5倍' },
                      { value: '1', label: '1倍' },
                      { value: '2', label: '2倍' },
                    ]}
                  />
                ) : null}
              </div>
            ) : null}
          </div>
        </SimPanelSection>
      ) : null}

      {[18, 19].includes(sequence) ? (
        <SimField label="已冻结的本人控制方案">
          <select
            className="sim-hud-input"
            aria-label="已冻结的本人控制方案"
            value={settings.controllerSourceRunId}
            disabled={locked}
            onChange={(event) => {
              const source = course.runs.find((run) => run.id === event.target.value);
              if (!source) return;
              const savedInput = source.finalInput ?? source.initialInput;
              const fallbackModelId = activeDesignModels.at(-1)?.id ?? '';
              course.setDesignModelId(source.designStudentModelId || fallbackModelId);
              update({
                controllerSourceRunId: source.id,
                pid: savedInput.pid,
                controlMode: savedInput.controlMode,
                derivativeFilterTauS: (savedInput.derivativeFilterTauS ?? 0.2) as 0 | 0.2 | 1 | 3,
                integralTrackingEnabled: savedInput.headingIntegralTracking?.enabled ?? true,
                integralTrackingTimeS: savedInput.headingIntegralTracking?.timeS ?? 1,
              });
            }}
          >
            <option value="">选择第16或17步方案</option>
            {course.runs
              .filter((run) => [16, 17].includes(run.stepSequence) && run.lastTimeS >= 600 && run.stopReason !== 'failure')
              .map((run) => (
                <option key={run.id} value={run.id}>
                  第{run.stepSequence}步 · {new Date(run.createdAtMs).toLocaleTimeString('zh-CN')}
                </option>
              ))}
          </select>
        </SimField>
      ) : null}

      {variants.length > 0 ? (
        <SimField label="本次运行条件">
          <select
            className="sim-hud-input"
            aria-label="本次运行条件"
            value={settings.variant}
            disabled={locked}
            onChange={(event) => update({ variant: event.target.value })}
          >
            {variants.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </SimField>
      ) : null}

      {sequence >= 15 ? (
        <SimField label="微分滤波时间常数" value="s">
          <select
            className="sim-hud-input"
            aria-label="微分滤波时间常数"
            value={settings.derivativeFilterTauS}
            disabled={locked || [18, 19].includes(sequence)}
            onChange={(event) => update({ derivativeFilterTauS: Number(event.target.value) as 0 | 0.2 | 1 | 3 })}
          >
            {[0, 0.2, 1, 3].map((value) => (
              <option key={value} value={value}>
                {value === 0 ? '原始微分' : `${value} s`}
              </option>
            ))}
          </select>
        </SimField>
      ) : null}

      {sequence === 12 ? (
        <SimPanelSection title="积分抗饱和">
          <div className="space-y-2">
            <SimSegmented
              ariaLabel="积分抗饱和"
              value={settings.integralTrackingEnabled ? 'on' : 'off'}
              disabled={locked}
              onChange={(value) => update({ integralTrackingEnabled: value === 'on' })}
              options={[
                { value: 'off', label: '关闭' },
                { value: 'on', label: '开启' },
              ]}
            />
            <SimField label="积分回算时间" value="s">
              <input
                type="number"
                className="sim-hud-input"
                aria-label="积分回算时间"
                disabled={locked}
                min={0.05}
                max={100}
                step={0.05}
                value={settings.integralTrackingTimeS}
                onChange={(event) => {
                  const value = Number(event.target.value);
                  if (Number.isFinite(value) && value >= 0.05 && value <= 100) {
                    update({ integralTrackingTimeS: value });
                  }
                }}
              />
            </SimField>
          </div>
        </SimPanelSection>
      ) : null}

      {sequence === 10 ? (
        <SimPanelSection title="运行前的独立闭环预测">
          <div className="space-y-2">
            <select
              className="sim-hud-input"
              aria-label="预测采用的本人船体模型"
              value={course.designModelId}
              disabled={locked}
              onChange={(event) => course.setDesignModelId(event.target.value)}
            >
              <option value="">选择本人船体模型</option>
              {hullModels.map((model, index) => (
                <option key={model.id} value={model.id}>
                  {model.label} · 版本{index + 1}
                </option>
              ))}
            </select>
            <select
              className="sim-hud-input"
              aria-label="预测采用的本人舵机模型"
              value={settings.predictionActuatorId}
              disabled={locked}
              onChange={(event) => update({ predictionActuatorId: event.target.value })}
            >
              <option value="">选择本人舵机模型</option>
              {actuatorModels.map((model, index) => (
                <option key={model.id} value={model.id}>
                  {model.label} · 版本{index + 1}
                </option>
              ))}
            </select>
            {hullModels.length === 0 || actuatorModels.length === 0 ? (
              <SimNotice tone="warning" data-destroyer-empty-prediction-model-hint>
                {[
                  hullModels.length === 0 ? '缺少本人船体模型：请先在第 4 步（基于第 3 步阶跃）评估页签冻结 8 m/s 船体模型。' : '',
                  actuatorModels.length === 0 ? '缺少本人舵机模型：请先在第 2 步完成 ±5° 舵阶跃，并在评估页签选择「舵指令 → 实际舵角」冻结舵机模型。' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
              </SimNotice>
            ) : null}
            <Button
              type="button"
              size="sm"
              variant="outline"
              className={simulationUi.buttonOutline}
              disabled={locked || !course.ready}
              onClick={() => void course.freezePrediction()}
            >
              冻结独立闭环预测
            </Button>
            {forecast ? <ModelComparisonCurve comparison={forecast} /> : null}
          </div>
        </SimPanelSection>
      ) : null}

      {sequence === 2 && currentRun && currentRun.trace.length > 0 ? (
        <SimPanelSection title="量测窗口与两点依据">
          <MeasurementWindow
            run={currentRun}
            startS={Number(session.readings.measurementWindowStartS || 20)}
            endS={Number(session.readings.measurementWindowEndS || 23)}
            onSelect={({ start, end }) => {
              session.setReading('measurementWindowStartS', start.timeS.toFixed(2));
              session.setReading('measurementWindowEndS', end.timeS.toFixed(2));
              session.setReading(
                'measurementPoint1',
                `${start.timeS.toFixed(2)} s，${start.value?.toFixed(4) ?? '缺测'}°`,
              );
              session.setReading(
                'measurementPoint2',
                `${end.timeS.toFixed(2)} s，${end.value?.toFixed(4) ?? '缺测'}°`,
              );
            }}
          />
        </SimPanelSection>
      ) : null}
    </SimPanelStack>
  );
}

export function DestroyerStatusCard({
  heading,
  yawRate,
  rudder,
  manualRudder,
  speed,
  currentError,
  avgError,
  time,
  running,
  mode,
}: {
  heading: number;
  yawRate: number;
  rudder: number;
  manualRudder: number;
  speed: number;
  currentError: number;
  avgError: number;
  time: number;
  running: boolean;
  mode: string;
}) {
  const readout = (name: string) => ({ 'data-destroyer-readout': name });
  return (
    <SimPanelStack>
      <SimStatusStrip
        state={running ? 'running' : time > 0 ? 'paused' : 'idle'}
        time={<span {...readout('time')}>{`${time.toFixed(1)} s`}</span>}
      >
        <SimChip tone="accent" className="font-mono uppercase">{mode}</SimChip>
      </SimStatusStrip>
      <SimPanelSection title="导航状态" icon={Compass}>
        <SimReadoutGrid>
          <SimReadout label="航向" value={heading.toFixed(1)} unit="°" size="lg" valueProps={readout('heading')} />
          <SimReadout label="转艏速率" value={yawRate.toFixed(2)} unit="°/s" size="lg" valueProps={readout('yaw')} />
          <SimReadout label="舵角" value={rudder.toFixed(1)} unit="°" valueProps={readout('rudder')} />
          <SimReadout label="手操舵角" value={manualRudder.toFixed(1)} unit="°" valueProps={readout('manual-rudder')} />
          <SimReadout label="航速" value={speed.toFixed(1)} unit="m/s" span valueProps={readout('speed')} />
        </SimReadoutGrid>
      </SimPanelSection>
      <SimPanelSection title="航迹误差" icon={Activity}>
        <SimReadoutGrid>
          <SimReadout label="当前误差" value={currentError.toFixed(1)} unit="m" />
          <SimReadout label="平均误差" value={avgError.toFixed(1)} unit="m" />
        </SimReadoutGrid>
      </SimPanelSection>
    </SimPanelStack>
  );
}
