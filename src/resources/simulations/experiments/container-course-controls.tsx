'use client';

import { useEffect, useMemo, useState } from 'react';
import { Gauge, Navigation, SlidersHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { VesselExperimentController } from '../simulations/use-vessel-experiment';
import {
  SimChip, SimField, SimLockedChip, SimNotice, SimPanelSection, SimPanelStack,
  SimRunControls, SimSwitchInput, SimToggleRow,
} from '../components/simulation-panels';
import { simulationUi } from '../components/simulation-ui';
import { ModelComparisonCurve } from './model-comparison-curve';
import { ContainerVoyageTradeoff } from './container-voyage-tradeoff';
import { CONTAINER_COURSE_STEPS, CONTAINER_STEP12_PLANS, isUsableContainerSpeedModel, validateContainerCourseSettings, type ContainerCourseSettings } from './container-course';
import {
  collectDistinctContainerOpModels, completeContainerBankForPrimary, CONTAINER_SCHEME_DIFF_FIELDS,
  CONTAINER_STEP_SPECS, diffContainerSchemeDimensions, formatContainerModelTag, hasValidContainerModelBank,
  missingContainerModelSteps, resolveContainerPriorStepSettings,
} from './container-step-specs';
import type { FrozenVesselStudentModel } from './student-analysis';
import { formatStudentModelOptionLabels } from './student-model-presentation';

function BaselineReadOnlyDetails({ summary, settings, models, includeVoyage = false, defaultOpen = false }: {
  summary: string; settings: ContainerCourseSettings; models: FrozenVesselStudentModel[]; includeVoyage?: boolean; defaultOpen?: boolean;
}) {
  const primary = models.find((m) => m.id === settings.modelIds[1]);
  return (
    <details open={defaultOpen} className="rounded-lg border border-platform-fg-primary/15 bg-platform-canvas/40 px-2.5 py-2 text-xs">
      <summary className="flex cursor-pointer select-none items-center justify-between gap-2 font-medium text-platform-fg-primary">
        <span>{summary}</span><SimLockedChip locked>只读基线</SimLockedChip>
      </summary>
      <div className="mt-2 space-y-1 text-[11px] leading-5 text-platform-fg-secondary">
        <p>主工作点模型：{formatContainerModelTag(primary)}</p>
        <p>PI 倍率：Kp {settings.kpMultiplier.toFixed(1)}× · Ti {settings.tiMultiplier.toFixed(1)}× · 调度 {settings.schedulingEnabled ? '开启' : '关闭'} · 无扰 {settings.bumpless ? '开启' : '关闭'} · 抗饱和 {settings.antiWindup ? '开启' : '关闭'}</p>
        {includeVoyage ? (
          <p>四段航速：{settings.segmentSpeedsMps.map((v) => v.toFixed(1)).join(' / ')} m/s · 滤波 {settings.filterTauS} s · 前视 {settings.losLookaheadM} m · 反馈 {settings.feedback === 'ground' ? '低频对地' : '对水计程仪'}</p>
        ) : null}
      </div>
    </details>
  );
}

function Step18DiffBanner({ baselineEtaS, changedDims }: {
  baselineEtaS: number;
  changedDims: Array<{ key: keyof ContainerCourseSettings; label: string }>;
}) {
  const tone = changedDims.length === 1
    ? 'border-emerald-500/45 bg-emerald-500/12 text-emerald-800 dark:text-emerald-200'
    : changedDims.length === 0
      ? 'border-amber-500/45 bg-amber-500/10 text-amber-800 dark:text-amber-200'
      : 'border-rose-500/45 bg-rose-500/12 text-rose-800 dark:text-rose-200';
  return (
    <div data-step18-diff-counter className={`rounded-md border px-2.5 py-2 text-xs ${tone}`}>
      <div className="flex items-center justify-between font-semibold">
        <span>已修改维度：{changedDims.length}/1</span>
        <span className="font-mono">{changedDims.length === 1 ? '合规' : '待调整'}</span>
      </div>
      <p className="mt-0.5 text-[11px]">
        {changedDims.length === 1 ? `当前仅修改「${changedDims[0].label}」（第 17 步 ETA ${baselineEtaS.toFixed(1)}s）`
          : changedDims.length === 0 ? `请恰好修改 1 个设计维度（第 17 步 ETA ${baselineEtaS.toFixed(1)}s）`
            : `同时改动了 ${changedDims.map((d) => d.label).join('、')}，请缩减至仅保留 1 个维度差异`}
      </p>
    </div>
  );
}

export function ContainerCourseControls({ session, timeS }: { session: VesselExperimentController<ContainerCourseSettings>; timeS: number }) {
  const course = session.course;
  const seq = session.activeSeq;
  const settings = course?.settings;
  const [resetting, setResetting] = useState(false);
  const locked = resetting || session.busy || Boolean(course?.running) || !course?.ready || timeS > 0;
  const [selectedStep17Id, setSelectedStep17Id] = useState('');
  const [selectedBlindSchemeId, setSelectedBlindSchemeId] = useState('');

  const allModels = course?.models;
  const models = useMemo(() => (allModels ?? []).filter(isUsableContainerSpeedModel), [allModels]);
  const modelOptionLabels = useMemo(() => formatStudentModelOptionLabels(models), [models]);
  const hasInvalidSelection = settings?.modelIds.some((id) => allModels?.some((model) =>
    model.id === id && !isUsableContainerSpeedModel(model))) ?? false;
  const distinctOpModels = useMemo(() => collectDistinctContainerOpModels(models), [models]);
  const missingSteps = useMemo(() => missingContainerModelSteps(models), [models]);
  const completedRuns = useMemo(() => (course?.runs ?? []).filter((r) => r.stoppedAtMs !== null), [course?.runs]);
  const step17Runs = useMemo(() => completedRuns.filter((r) => r.stepSequence === 17), [completedRuns]);
  const frozen17Or18Runs = useMemo(() => completedRuns.filter((r) => r.stepSequence === 17 || r.stepSequence === 18), [completedRuns]);
  const step2CompletedLoads = useMemo(() => {
    if (seq !== 2) return [] as number[];
    const ratios = completedRuns
      .filter((r) => r.stepSequence === 2 && typeof r.configuration.loadingRatio === 'number')
      .map((r) => Number(r.configuration.loadingRatio!.toFixed(2)));
    return [...new Set(ratios)];
  }, [seq, completedRuns]);
  const step2MissingLoads = useMemo(
    () => (seq === 2 ? ([0.2, 0.6, 0.9] as const).filter((v) => !step2CompletedLoads.includes(v)) : []),
    [seq, step2CompletedLoads],
  );

  useEffect(() => {
    if (!course || !settings || locked || hasInvalidSelection || seq < 7 || seq > 19) return;
    const inherited = resolveContainerPriorStepSettings(seq, settings, completedRuns, models, distinctOpModels);
    if (inherited) {
      if (seq === 18 && inherited.sourceRunId) setSelectedStep17Id(inherited.sourceRunId);
      if (seq === 19 && inherited.sourceRunId) setSelectedBlindSchemeId(inherited.sourceRunId);
      course.setSettings(inherited.settings);
      course.setDesignModelId(inherited.designModelId);
      return;
    }
    if (settings.modelIds[1] && models.some((m) => m.id === settings.modelIds[1]) && course.designModelId !== settings.modelIds[1]) {
      course.setDesignModelId(settings.modelIds[1]);
    }
  }, [course, settings, locked, hasInvalidSelection, seq, models, distinctOpModels, completedRuns]);

  useEffect(() => {
    if (seq === 18 && !selectedStep17Id && step17Runs[0]) setSelectedStep17Id(step17Runs[0].id);
  }, [seq, selectedStep17Id, step17Runs]);

  useEffect(() => {
    if (seq !== 19 || selectedBlindSchemeId || frozen17Or18Runs.length === 0 || !settings) return;
    const match = frozen17Or18Runs.find((run) => {
      const cfg = run.courseSettings as Partial<ContainerCourseSettings> | undefined;
      return cfg && CONTAINER_SCHEME_DIFF_FIELDS.every((f) => JSON.stringify(cfg[f.key]) === JSON.stringify(settings[f.key]));
    });
    if (match) setSelectedBlindSchemeId(match.id);
  }, [seq, selectedBlindSchemeId, frozen17Or18Runs, settings]);

  if (!course || !settings) return null;
  const step = CONTAINER_COURSE_STEPS[seq - 1];
  const liveFrame = course.read();
  const livePowerW = liveFrame
    ? liveFrame.truth.actuator_states.motor_torques_nm.reduce((sum, t, i) => sum + t * (liveFrame.truth.actuator_states.propeller_shaft_speed_rad_s[i] ?? 0), 0)
    : 0;
  const update = (patch: Partial<ContainerCourseSettings>) => course.setSettings((prev) => ({ ...prev, ...patch }));
  const modelWarning = hasInvalidSelection ? '上次保存的三点表含非正增益或非正时间常数模型。可采用本人已冻结的有效正增益方案；缺少工作点时，请返回辨识步骤重跑有调速余量的阶跃，再用同一套方案完成本步对照。' : null;
  const repairedBank = hasInvalidSelection
    ? resolveContainerPriorStepSettings(seq, settings, completedRuns, models, distinctOpModels)
    : null;
  const forecast = course.comparisons.filter((item) => item.purpose === 'forecast' && item.runId === course.plannedRunId).at(-1);

  const baselineRun17 = step17Runs.find((r) => r.id === selectedStep17Id) ?? step17Runs[0];
  const changedDims18 = diffContainerSchemeDimensions(baselineRun17?.courseSettings as Partial<ContainerCourseSettings> | undefined, settings);
  const blindSchemeLocked = seq === 19 && (frozen17Or18Runs.some((r) => r.id === selectedBlindSchemeId) || hasValidContainerModelBank(settings.modelIds, models));

  const applyFrozenRun = (runId: string, onSelectId: (id: string) => void) => {
    onSelectId(runId);
    const source = course.runs.find((run) => run.id === runId);
    if (!source?.courseSettings) return;
    const frozen = source.courseSettings as unknown as ContainerCourseSettings;
    course.setSettings({ ...frozen, validationSeed: settings.validationSeed });
    course.setDesignModelId(source.designStudentModelId ?? frozen.modelIds?.[1] ?? '');
  };

  const renderToggle = (id: string, label: string, key: 'schedulingEnabled' | 'bumpless' | 'antiWindup' | 'meanWaveResistanceEnabled') => (
    <div key={id} className="space-y-1">
      <SimToggleRow label={label} htmlFor={id} control={<SimSwitchInput id={id} checked={Boolean(settings[key])} disabled={locked} onChange={() => update({ [key]: !settings[key] })} />} />
      {locked && selectLockedReason ? (
        <p className="text-[11px] leading-4 text-amber-700 dark:text-amber-300" data-toggle-locked-reason={key}>
          {selectLockedReason}
        </p>
      ) : null}
    </div>
  );

  const renderThreePointSchedule = (withTable = false) => (
    <div className="space-y-2.5">
      {distinctOpModels.length < 3 ? <SimNotice tone="warning" title="三点模型数量不足">还缺{missingSteps.join('、')}冻结模型，请先前往第 3/5/6 步冻结。</SimNotice> : null}
      {(['工作点1（轻载端）', '工作点2（中载基准）', '工作点3（重载端）'] as const).map((label, index) => (
        <SimField key={index} label={label}>
          <select className="sim-hud-input" aria-label={`调度工作点${index + 1}`} disabled={locked} value={settings.modelIds[index]} onChange={(event) => {
            const ids: ContainerCourseSettings['modelIds'] = [...settings.modelIds];
            ids[index] = event.target.value;
            update({ modelIds: ids });
            if (index === 1) course.setDesignModelId(event.target.value);
          }}>
            <option value="">选择本人冻结模型</option>
            {models.map((m) => <option key={m.id} value={m.id}>{modelOptionLabels.get(m.id) ?? formatContainerModelTag(m)}</option>)}
          </select>
        </SimField>
      ))}
      {withTable ? (
        <div className="overflow-x-auto rounded-md border border-platform-fg-primary/10 bg-platform-canvas/40 p-2 text-[11px]">
          <table className="w-full text-left tabular-nums text-platform-fg-secondary">
            <thead><tr className="text-platform-fg-primary"><th>点位</th><th>装载/航速</th><th>K / ((m/s)/(r/min))</th><th>T / s</th><th>L / s</th></tr></thead>
            <tbody>{settings.modelIds.map((id, idx) => {
              const m = models.find((item) => item.id === id);
              const s = m?.payload.structure.kind === 'fopdt' ? m.payload.structure : null;
              return <tr key={idx}><td>点 {idx + 1}</td><td>{m ? `${Number(m.payload.operatingPoint.loadingRatio ?? 0).toFixed(2)} / ${Number(m.payload.operatingPoint.speedMps ?? 0).toFixed(1)}` : '未选'}</td><td>{s ? s.k.toFixed(4) : '—'}</td><td>{s ? s.t_s.toFixed(1) : '—'}</td><td>{s ? s.delay_s.toFixed(1) : '—'}</td></tr>;
            })}</tbody>
          </table>
        </div>
      ) : null}
    </div>
  );

  const renderPiInputs = () =>
    ([['kpMultiplier', 'Kp相对IMC建议值', 0.2, 3], ['tiMultiplier', 'Ti相对IMC建议值', 0.3, 3]] as const).map(([key, label, min, max]) => (
      <SimField key={key} label={label}>
        <input className="sim-hud-input" type="number" aria-label={label} min={min} max={max} step={0.1} disabled={locked} value={settings[key]}
          onChange={(event) => update({ [key]: Number(event.target.value) })} />
      </SimField>
    ));

  const numericSelects: Array<{
    key: 'loadingRatio' | 'initialSpeedMps' | 'excitationPercent' | 'filterTauS';
    label: string;
    visible: boolean;
    options: Array<{ value: number; label: string }>;
  }> = [
    { key: 'loadingRatio', label: '装载率', visible: [2, 5, 8, 9, 14].includes(seq), options: (seq === 2 ? [0.2, 0.6, 0.9] : [0.2, 0.9]).map((v) => ({ value: v, label: `${v.toFixed(1)}（${v === 0.2 ? '轻载' : v === 0.6 ? '中载' : '重载'}）` })) },
    { key: 'initialSpeedMps', label: '初始航速 / m/s', visible: seq === 6, options: [{ value: 6, label: '6 m/s（低速工作点）' }, { value: 10, label: '10 m/s（高速工作点）' }] },
    { key: 'excitationPercent', label: '轴速参考阶跃 / %', visible: [5, 6].includes(seq), options: [{ value: 5, label: '+5%' }, { value: -5, label: '-5%' }] },
    { key: 'filterTauS', label: '量测滤波 / s', visible: [16, 17, 18].includes(seq), options: [0.2, 1, 3].map((v) => ({ value: v, label: `${v} s` })) },
  ];
  const aux0 = models.find((m) => m.id === settings.modelIds[0]);
  const aux2 = models.find((m) => m.id === settings.modelIds[2]);
  const settingsError = validateContainerCourseSettings(settings);
  const predictionKind = CONTAINER_STEP_SPECS[seq]?.predictionSpec?.kind;
  const missingPrediction = step.requiredArtifacts.includes('prediction')
    && !session.readings?.prediction?.trim()
    && !course.running
    && !course.completed
    && timeS === 0;
  const missingPredictionMessage = predictionKind === 'ranking'
    ? '尚未完成上方的「运行前预测」：请调整排序，或直接点击「确认以上排序作为预估」采用当前顺序，再点击「开始」。'
    : predictionKind === 'choice'
      ? '尚未选择上方的「运行前预测」：请先选中预估结论，再点击「开始」。'
      : '尚未完成上方的「运行前预测」：请先在上方填写或提交预估，再点击「开始」。';
  const primaryDisabledReason = !course.ready
    ? course.recoveryFailed
      ? '实验进度恢复失败，请刷新页面或前往登录页重新登录后重试。'
      : '仿真初态正在加载，请稍候再点击「开始」。'
    : modelWarning && !course.running
      ? modelWarning
      : step.stepKind === 'analysis'
      ? '本步为离线分析步骤，无需运行新仿真。'
      : course.completed
        ? '本次运行已结束，请先点击右侧「重置」按钮后再开始新一轮独立运行。'
        : undefined;

  const currentLoadDone = seq === 2 && step2CompletedLoads.includes(Number(settings.loadingRatio.toFixed(2)));
  const isResettingWait = resetting || (session.busy && !course.running) || !course.ready;
  const selectLockedReason = isResettingWait
    ? '正在重置并重建仿真初态，完成后即可切换参数…'
    : course.running
      ? '运行中已锁定，请先暂停或重置后再切换。'
      : timeS > 0
        ? `当前工况已产生记录（t=${timeS.toFixed(0)} s），请先点击「重置」后再切换下一档。`
        : null;

  return (
    <SimPanelStack>
      {modelWarning ? (
        <SimNotice tone="danger" title="历史辨识模型不可用于航速闭环">
          <p>{modelWarning}</p>
          {repairedBank ? (
            <Button type="button" size="sm" variant="outline" disabled={locked} className="mt-2" onClick={() => {
              course.setSettings(repairedBank.settings);
              course.setDesignModelId(repairedBank.designModelId);
            }}>采用本人正增益方案</Button>
          ) : null}
        </SimNotice>
      ) : null}
      {seq !== 20 ? (
        <>
          <SimRunControls running={course.running} primaryLabel={course.completed ? '已结束' : course.running ? '暂停' : '开始'}
            resetLabel={resetting ? '重置中…' : '重置'}
            disabled={session.busy || resetting} primaryDisabled={!course.ready || course.completed || step.stepKind === 'analysis' || (hasInvalidSelection && !course.running)}
            primaryDisabledReason={primaryDisabledReason}
            onDisabledPrimaryClick={(reason) => session.notifyFeedback?.(reason, 'warning')}
            onPrimary={() => { void (course.running ? course.pause() : course.start()); }}
            onReset={() => {
              if (resetting) return;
              setResetting(true);
              void course.reset().finally(() => setResetting(false));
            }} />
          {missingPrediction ? (
            <SimNotice tone="warning" data-missing-prediction-hint>
              {missingPredictionMessage}
            </SimNotice>
          ) : null}
          {isResettingWait ? (
            <SimNotice tone="accent" data-resetting-hint>
              正在重置并重建仿真初态，请稍候完成后再切换装载率或点击「开始」…
            </SimNotice>
          ) : null}
          {settingsError ? (
            <SimNotice tone="danger" title="参数超出允许范围" data-settings-validation-error>
              {settingsError}
            </SimNotice>
          ) : null}
          {course.completed ? (
            <SimNotice tone="accent" data-run-completed-hint>
              本次运行已结束。如需调整参数或再测一组工况，请先点击右侧「重置」。
            </SimNotice>
          ) : null}
        </>
      ) : null}

      {seq === 1 ? <SimNotice tone="neutral" title="静水匀速直航观测">本步参数锁定（60% 中载 · 8.0 m/s · 60 s），请直接点击「开始」观察瞬时功率与累计燃油曲线差异。</SimNotice> : null}
      {[3, 4].includes(seq) ? (
        <SimNotice tone="neutral" title={seq === 3 ? '自动 +5% 轴速小阶跃激励' : '自动 −4% 轴速减速验证阶跃'}>
          {seq === 3 ? '初始航速 8.0 m/s（60% 中载），t=30 s 自动施加 +5% 轴速阶跃，600 s 结束后前往「评估」页签冻结模型。'
            : '初始航速 8.0 m/s（60% 中载），t=30 s 自动施加 −4% 轴速阶跃，600 s 结束后前往「评估」页签以第 3 步模型执行独立对照。'}
        </SimNotice>
      ) : null}

      {numericSelects.filter((item) => item.visible).map((item) => (
        <div key={item.key} className="space-y-1">
          <SimField label={item.label}>
            <select className="sim-hud-input" aria-label={item.label} disabled={locked} value={settings[item.key]}
              onChange={(event) => {
                const nextValue = Number(event.target.value);
                if (seq === 5 && item.key === 'loadingRatio') {
                  const nextLoading = nextValue as ContainerCourseSettings['loadingRatio'];
                  update({
                    loadingRatio: nextLoading,
                    excitationPercent: nextLoading === 0.9 ? -5 : 5,
                  });
                  return;
                }
                update({ [item.key]: nextValue } as Partial<ContainerCourseSettings>);
              }}>
              {item.options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
            </select>
          </SimField>
          {locked && selectLockedReason ? (
            <p className="text-[11px] leading-4 text-amber-700 dark:text-amber-300" data-select-locked-reason={item.key}>
              {selectLockedReason}
            </p>
          ) : null}
          {seq === 5 && item.key === 'loadingRatio' ? (
            <SimNotice tone="neutral" title="知识点：0.9 重载 65 MW 主机功率墙与非线性限幅" data-step5-power-wall-hint>
              0.9 重载（288 千吨、吃水 16.81 m）在 8.0 m/s 航速下所需推力与功率已贴近主机 65 MW 额定功率上限。若在 0.9 重载施加 +5% 正向阶跃，主机会持续顶在 65 MW 功率墙上触发扭矩限制与掉速、导致辨识增益失真为负；切换至 0.9 重载时系统已默认推荐 −5% 反向阶跃，使运行脱离重非线性饱和区。
            </SimNotice>
          ) : null}
          {seq === 5 && item.key === 'excitationPercent' && settings.loadingRatio === 0.9 && settings.excitationPercent > 0 ? (
            <SimNotice tone="warning" title="当前组合将触发 65 MW 功率饱和" data-step5-positive-step-warning>
              0.9 重载 + 8.0 m/s 下选择 +5% 正向阶跃会顶在 65 MW 功率墙上导致航速倒降与负增益失真；若需辨识可用局部模型，请改选 −5% 反向阶跃（对比正向饱和现象后务必以 −5% 冻结模型）。
            </SimNotice>
          ) : null}
          {item.key === 'loadingRatio' && seq === 2 ? (
            <div className="space-y-2">
              {!isResettingWait && currentLoadDone && step2MissingLoads.length > 0 ? (
                <SimNotice tone="warning" title="防止误重跑提醒" data-step2-repeat-warning>
                  当前装载率 {settings.loadingRatio.toFixed(1)} 已保留 20 s 完整运行；尚缺 {step2MissingLoads.map((v) => v.toFixed(1)).join('、')}，请先切换至下一档装载率再点击「开始」。
                </SimNotice>
              ) : !isResettingWait && step2MissingLoads.length === 0 ? (
                <p className="text-[11px] leading-4 text-emerald-700 dark:text-emerald-300" data-step2-all-loads-done>
                  三档装载（0.2、0.6、0.9）均已留存 20 s 记录，请前往下方「一键提取本工况读数」。
                </p>
              ) : null}
              <SimNotice tone="neutral" title="横稳心高（GM）变化机理说明" data-step2-gm-explainer>
                基于稳性公式 GM = KB + BM − KG：0.2 轻载需注入约 54 千吨底舱压载水压低重心（KG≈18.2 m），同时吃水浅、宽水线面带来大稳心半径（BM≈30.8 m），故 GM 高达约 18.7 m；0.6 中载排出底舱压载并在甲板高处大量堆箱，重心升至 KG≈30.1 m、BM 降至约 24.9 m，GM 骤降至约 2.0 m；0.9 重载甲板箱层已满、新增货重集中于较低舱内（KG≈26.7 m），但排水体积继续增大令 BM 回落至约 18.7 m，GM 缓降至约 1.16 m。
              </SimNotice>
            </div>
          ) : null}
        </div>
      ))}

      {seq === 7 ? (
        <SimPanelSection title="单模型固定 PI 设计" icon={SlidersHorizontal}>
          <div className="space-y-3">
            {distinctOpModels.length < 3 ? <SimNotice tone="warning" title="工作点模型尚不完整">还缺{missingSteps.join('、')}冻结模型，请先前往第 3/5/6 步完成辨识并冻结（当前 {distinctOpModels.length}/3 个不同工况模型）。</SimNotice> : null}
            <SimField label="主工作点模型（固定控制器基准，默认中载）">
              <select className="sim-hud-input" aria-label="调度工作点2" disabled={locked} value={settings.modelIds[1]} onChange={(event) => {
                const primaryId = event.target.value;
                const bank = completeContainerBankForPrimary(models, distinctOpModels, primaryId);
                update({ modelIds: bank ?? [settings.modelIds[0], primaryId, settings.modelIds[2]] });
                course.setDesignModelId(primaryId);
              }}>
                <option value="">选择本人冻结主模型</option>
                {models.map((m) => <option key={m.id} value={m.id}>{modelOptionLabels.get(m.id) ?? formatContainerModelTag(m)}</option>)}
              </select>
            </SimField>
            {aux0 && aux2 ? <p className="rounded-md border border-platform-fg-primary/10 bg-platform-canvas/40 px-2 py-1 text-[11px] text-platform-fg-secondary">已自动配齐辅助工作点：{formatContainerModelTag(aux0)} ｜ {formatContainerModelTag(aux2)}</p> : null}
            {renderPiInputs()}
          </div>
        </SimPanelSection>
      ) : null}

      {seq === 8 ? <BaselineReadOnlyDetails summary="沿用第 7 步固定增益与主模型" settings={settings} models={models} defaultOpen /> : null}

      {seq === 9 ? (
        <SimPanelSection title="三点工作点调度表（轻/中/重）" icon={SlidersHorizontal}>
          <div className="space-y-3">
            {renderThreePointSchedule(true)}
            {renderToggle('container-schedule', '三点线性增益调度', 'schedulingEnabled')}
            <BaselineReadOnlyDetails summary="PI 相对倍率基线" settings={settings} models={models} />
          </div>
        </SimPanelSection>
      ) : null}

      {seq === 10 ? (
        <SimPanelSection title="无扰积分切换对比" icon={SlidersHorizontal}>
          <div className="space-y-3">
            {renderToggle('container-bumpless', '无扰积分跟踪', 'bumpless')}
            <BaselineReadOnlyDetails summary="已固定的模型、Kp/Ti 与抗饱和参数" settings={settings} models={models} />
          </div>
        </SimPanelSection>
      ) : null}

      {seq === 15 ? (
        <SimPanelSection title="教学平均附加阻力">
          <div className="space-y-2">
            {renderToggle('container-mean-resistance', '启用教学平均附加阻力', 'meanWaveResistanceEnabled')}
            <p className="text-xs leading-5 text-platform-fg-secondary">短波反射教学近似参考范围为航速 6–12 m/s、有效波高不超过 1.5 m、谱峰波长不超过半船长；标称值的 0.5–1.5 倍为假设敏感性范围。</p>
          </div>
        </SimPanelSection>
      ) : null}

      {[17, 18].includes(seq) ? (
        <SimPanelSection title="本人航速控制方案" icon={SlidersHorizontal}>
          <div className="space-y-3">
            {seq === 18 ? (
              <div className="space-y-2">
                <SimField label="已冻结的综合方案（第 17 步基准）">
                  <select className="sim-hud-input" aria-label="引用综合航次方案" disabled={locked} value={selectedStep17Id}
                    onChange={(event) => applyFrozenRun(event.target.value, setSelectedStep17Id)}>
                    <option value="">选择第 17 步方案</option>
                    {step17Runs.map((run) => <option key={run.id} value={run.id}>第17步 · {run.lastTimeS.toFixed(1)}s · {new Date(run.createdAtMs).toLocaleTimeString('zh-CN')}</option>)}
                  </select>
                </SimField>
                {baselineRun17 ? <Step18DiffBanner baselineEtaS={baselineRun17.lastTimeS} changedDims={changedDims18} />
                  : <SimNotice tone="warning">请先完成第 17 步综合航次，再导入基线形成单维对比方案。</SimNotice>}
              </div>
            ) : null}
            {renderThreePointSchedule()}{renderPiInputs()}
            {renderToggle('container-schedule', '三点线性增益调度', 'schedulingEnabled')}
            {renderToggle('container-bumpless', '无扰积分跟踪', 'bumpless')}
            {renderToggle('container-aw', '积分抗饱和回算', 'antiWindup')}
          </div>
        </SimPanelSection>
      ) : null}

      {seq === 19 ? (
        <SimPanelSection title="未知工况盲测设置" icon={SlidersHorizontal}>
          <div className="space-y-3">
            <SimField label="未见工况">
              <select className="sim-hud-input" aria-label="未见工况" disabled={locked} value={settings.validationSeed}
                onChange={(event) => update({ validationSeed: Number(event.target.value) as 17 | 29 })}>
                <option value={17}>0.35 轻载盲测</option><option value={29}>0.80 重载盲测</option>
              </select>
            </SimField>
            <SimField label="已冻结的综合方案（第 17/18 步）">
              <select className="sim-hud-input" aria-label="引用综合航次方案" disabled={locked} value={selectedBlindSchemeId}
                onChange={(event) => applyFrozenRun(event.target.value, setSelectedBlindSchemeId)}>
                <option value="">选择第 17/18 步冻结方案</option>
                {frozen17Or18Runs.map((run) => <option key={run.id} value={run.id}>第{run.stepSequence}步 · {run.lastTimeS.toFixed(1)}s · {new Date(run.createdAtMs).toLocaleTimeString('zh-CN')}</option>)}
              </select>
            </SimField>
            {blindSchemeLocked
              ? <BaselineReadOnlyDetails summary="已锁定冻结方案全部控制与航速参数" settings={settings} models={models} includeVoyage defaultOpen />
              : <SimNotice tone="warning">请先完成第 17 或第 18 步并在此选定冻结方案，选中后将自动只读锁定全套参数。</SimNotice>}
          </div>
        </SimPanelSection>
      ) : null}

      {step.voyageTask ? (
        <SimPanelSection title="6000m四段航次" icon={Navigation}>
          <div className="space-y-2.5">
            {seq === 11 ? (
              <div className="flex items-center justify-between rounded-md border border-platform-fg-primary/15 bg-platform-canvas/40 px-2.5 py-2 text-xs">
                <span className="text-platform-fg-secondary">四段航速计划</span>
                <span className="font-mono font-semibold text-platform-fg-primary">8.0 / 8.0 / 8.0 / 8.0 m/s（锁定）</span>
              </div>
            ) : null}
            {seq === 12 ? (
              <div className="flex flex-wrap gap-2" aria-label="第 12 步参考航速方案">
                <Button size="sm" variant="outline" disabled={locked} onClick={() =>
                  update({ segmentSpeedsMps: [...CONTAINER_STEP12_PLANS.steady] })}>采用方案一 · 近匀速</Button>
                <Button size="sm" variant="outline" disabled={locked} onClick={() =>
                  update({ segmentSpeedsMps: [...CONTAINER_STEP12_PLANS.variable] })}>采用方案二 · 分段变速</Button>
              </div>
            ) : null}
            {[12, 17, 18].includes(seq) ? settings.segmentSpeedsMps.map((speed, index) => (
              <SimField key={index} label={`第${index + 1}段航速 / m/s`}>
                <input className="sim-hud-input" type="number" aria-label={`第${index + 1}段航速`} min={6} max={12} step={0.1}
                  disabled={locked} value={speed} onChange={(event) => {
                    const speeds: ContainerCourseSettings['segmentSpeedsMps'] = [...settings.segmentSpeedsMps];
                    speeds[index] = Number(event.target.value);
                    update({ segmentSpeedsMps: speeds });
                  }} />
              </SimField>
            )) : null}
            {seq === 13 ? (
              <SimField label="航速反馈">
                <select className="sim-hud-input" aria-label="航速反馈" disabled={locked} value={settings.feedback}
                  onChange={(event) => update({ feedback: event.target.value as 'water' | 'ground' })}>
                  <option value="water">对水计程仪</option><option value="ground">低频对地航速估计</option>
                </select>
              </SimField>
            ) : null}
            {[13, 16, 17, 18].includes(seq) ? (
              <SimField label="LOS前视距离 / m">
                <input className="sim-hud-input" type="number" aria-label="LOS前视距离" min={200} max={800} step={50} disabled={locked}
                  value={settings.losLookaheadM} onChange={(event) => update({ losLookaheadM: Number(event.target.value) })} />
              </SimField>
            ) : null}
            {seq === 13 ? <p className="text-xs leading-5 text-platform-fg-secondary">
              首轮对照建议两组均用默认 400 m 前视距，仅切换速度反馈。另选前视距时，两组都需重跑后再比较。
            </p> : null}
            {[11, 12, 13, 14, 15, 16].includes(seq) ? (
              <BaselineReadOnlyDetails summary="已固定的控制与航次基线参数" settings={settings} models={models} includeVoyage={seq >= 13} />
            ) : null}
            <p className="text-xs leading-5 text-platform-fg-secondary">每段 1500 m，参考斜率上限 0.05 m/s²。实际到达时限 900 s，运行最长 1200 s，燃油比较须核对末速 8±0.3 m/s 与横偏。</p>
            <ContainerVoyageTradeoff timeS={timeS} positionX={liveFrame?.truth.position_ned[0] ?? 0}
              speedMps={liveFrame?.waterVelocityBody[0] ?? settings.segmentSpeedsMps[0] ?? 8} powerW={livePowerW}
              fuelKg={liveFrame?.teachingFuel?.state.fuel_kg ?? 0}
              rudderDeg={((liveFrame?.truth.actuator_states.control_surface_angles_rad[0] ?? 0) * 180) / Math.PI}
              voyage={liveFrame?.containerVoyage} compact />
          </div>
        </SimPanelSection>
      ) : null}

      {[7, 11].includes(seq) ? (
        <div className="space-y-2">
          {(() => {
            const freezeDisabled = locked || !course.ready || !course.designModelId || hasInvalidSelection;
            const freezeReason = modelWarning ?? (!course.designModelId
              ? '请先选择本人冻结的局部模型并配齐工作点，再点击「冻结理想速度与航次预测」。'
              : timeS > 0 || course.running
                ? '本次运行已开始，请先点击「重置」回到 0 s 后再冻结预测。'
                : !course.ready
                  ? course.recoveryFailed
                    ? '实验进度恢复失败，请刷新页面或前往登录页重新登录后重试。'
                    : '仿真初态正在加载，请稍候。'
                  : '');
            const btn = (
              <Button
                size="sm"
                variant="outline"
                className={freezeDisabled && freezeReason ? `${simulationUi.buttonOutline} disabled:pointer-events-none` : simulationUi.buttonOutline}
                disabled={freezeDisabled}
                onClick={() => { void course.freezePrediction(); }}
              >
                冻结理想速度与航次预测
              </Button>
            );
            return freezeDisabled && freezeReason ? (
              <div className="inline-block cursor-not-allowed" onClick={() => session.notifyFeedback?.(freezeReason, 'warning')}>
                {btn}
              </div>
            ) : btn;
          })()}
          {forecast ? (
            <>
              <ModelComparisonCurve comparison={forecast} />
              {step.voyageTask ? (
                <p className="text-xs leading-5 text-platform-fg-secondary">
                  理想到达时间 {forecast.metrics.ideal_arrival_s == null ? '窗口内未到达' : `${forecast.metrics.ideal_arrival_s.toFixed(1)}s`}，
                  理想燃油 {forecast.metrics.ideal_fuel_kg == null ? '缺少工作点' : `${forecast.metrics.ideal_fuel_kg.toFixed(1)}kg`}。
                  采用固定工作点速度立方近似与教学发动机曲线，实际燃油由轴功率积分。
                  参考对水航速为 8.0 m/s。预测曲线给出本人模型的对水航速，受控制器偏差和局部模型性质影响。
                </p>
              ) : null}
            </>
          ) : null}
        </div>
      ) : null}

      {seq === 20 ? (
        <SimPanelSection title="报告引用的本人运行" icon={Gauge}
          aside={<SimChip tone={course.reportRunIds.length >= 5 ? 'success' : 'warning'}>已选 {course.reportRunIds.length} 次</SimChip>}>
          {completedRuns.length === 0 ? (
            <p className="text-xs text-platform-fg-secondary">尚无已完成的本人运行记录，请先完成前序步骤仿真运行。</p>
          ) : (
            <div className="space-y-1.5">
              {completedRuns.map((run) => (
                <label key={run.id} className="flex items-center gap-2 text-xs text-platform-fg-secondary">
                  <input type="checkbox" checked={course.reportRunIds.includes(run.id)} onChange={(event) =>
                    course.setReportRunIds((prev) => event.target.checked ? [...prev, run.id] : prev.filter((id) => id !== run.id))} />
                  第{run.stepSequence}步 · {run.lastTimeS.toFixed(1)}s · {new Date(run.createdAtMs).toLocaleTimeString('zh-CN')}
                </label>
              ))}
            </div>
          )}
        </SimPanelSection>
      ) : null}
    </SimPanelStack>
  );
}
