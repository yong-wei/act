'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import { Button } from '@/components/ui/button';
import { VESSEL_COURSES } from '@/resources/simulations/experiments/course-catalog';
import { VESSEL_REPORT_SECTION_LABELS } from './course-artifact-contract';
import {
  computeProvisionalStepDimensionPrefill,
  extractStepV2Score,
  selectRepresentativeStepAttempt,
  type ObjectiveAttemptLike,
} from './course-provisional-score';
import { VESSEL_REPORT_STATUSES, summarizeVesselReview, vesselCourseStepReviewLimits, type VesselStepReview } from './course-report-review-contract';
import { ModelComparisonCurve } from '@/resources/simulations/experiments/model-comparison-curve';
import type { VesselModelComparison } from '@/resources/simulations/experiments/student-analysis';
import type { readVesselReportEvidence } from './course-report-review';
import type { VesselSessionFrame } from '@/lib/control-engine/vessel-session';

type Evidence = Awaited<ReturnType<typeof readVesselReportEvidence>>;
interface ReportRow {id:string;title:string;studentName:string|null;status:string;classId:string|null;score:number|null;maxScore:number}
const inputClass = 'rounded-md border border-platform-border bg-platform-surface px-3 py-2 text-sm text-platform-fg-primary';
const statusLabel = (status:string) => VESSEL_REPORT_STATUSES[status as keyof typeof VESSEL_REPORT_STATUSES] ?? status;
const attemptStatusLabels:Record<string,string> = {submitted:'已提交',invalid_run:'运行证据无效',model_mismatch:'模型或必要证据待补充',below_target:'性能目标尚未达到',scored:'已评分'};

async function readJson<T>(url:string, init?:RequestInit):Promise<T> {
  const response = await fetch(url,init);
  const result = await response.json() as T & {error?:string};
  if (!response.ok) throw new Error(result.error ?? '暂时无法读取实验记录。');
  return result;
}

export type ReviewPanelAttemptLike = ObjectiveAttemptLike & { id: string; stepKey: string };

export function resolveStepSelectedAttempt<TAttempt extends ReviewPanelAttemptLike>(
  stepAttempts: readonly TAttempt[],
  selectedAttemptId: string,
): TAttempt | null {
  return stepAttempts.find((attempt) => attempt.id === selectedAttemptId) ?? selectRepresentativeStepAttempt(stepAttempts);
}

export function buildInitialReviewSteps(input: {
  courseKey: string;
  attempts: readonly ReviewPanelAttemptLike[];
  savedSteps?: readonly VesselStepReview[] | null;
}): VesselStepReview[] {
  return Array.from({ length: 20 }, (_, index) => {
    const seq = index + 1;
    const seqAttempts = input.attempts.filter((attempt) => attempt.stepKey.endsWith(`-step-${seq}`));
    const existing = input.savedSteps?.find((step) => step.stepSequence === seq);
    const existingValid = existing && seqAttempts.some((attempt) => attempt.id === existing.attemptId);
    if (existingValid) return existing;
    const representative = selectRepresentativeStepAttempt(seqAttempts);
    return {
      stepSequence: seq,
      attemptId: representative?.id ?? '',
      prediction: null,
      operation: null,
      performance: vesselCourseStepReviewLimits(input.courseKey, seq).performance === 0 ? 0 : null,
      interpretation: null,
      feedback: '',
    };
  });
}

export function applyProvisionalPrefillToSteps(input: {
  courseKey: string;
  attempts: readonly ReviewPanelAttemptLike[];
  steps: readonly VesselStepReview[];
}): { nextSteps: VesselStepReview[]; usedV2Count: number } {
  let usedV2Count = 0;
  const nextSteps = input.steps.map((step) => {
    const stepAttempts = input.attempts.filter((attempt) => attempt.stepKey.endsWith(`-step-${step.stepSequence}`));
    const selected = resolveStepSelectedAttempt(stepAttempts, step.attemptId);
    if (!selected) return step;
    const limits = vesselCourseStepReviewLimits(input.courseKey, step.stepSequence);
    const prefill = computeProvisionalStepDimensionPrefill(selected, limits);
    if (prefill.usedV2) {
      usedV2Count += 1;
    }
    return {
      ...step,
      attemptId: step.attemptId || selected.id,
      prediction: step.prediction ?? prefill.prediction,
      operation: step.operation ?? prefill.operation,
      performance: step.performance ?? prefill.performance,
      interpretation: step.interpretation ?? prefill.interpretation,
      feedback: step.feedback || prefill.feedback,
    };
  });
  return { nextSteps, usedV2Count };
}

export function VesselCourseReportReviewPanel() {
  const [classes,setClasses] = useState<Array<{id:string;name:string}>>([]);
  const [classId,setClassId] = useState('');
  const [courseKey,setCourseKey] = useState('');
  const [status,setStatus] = useState('');
  const [reports,setReports] = useState<ReportRow[]>([]);
  const [nextCursor,setNextCursor] = useState<string|null>(null);
  const [evidence,setEvidence] = useState<Evidence|null>(null);
  const [steps,setSteps] = useState<VesselStepReview[]>([]);
  const [feedback,setFeedback] = useState('');
  const [work,setWork] = useState<{answers?:Record<string,string>;validationFeedback?:string|null;outcome?:string}|null>(null);
  const [comparison,setComparison] = useState<VesselModelComparison|null>(null);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [reportPreviewOpen,setReportPreviewOpen] = useState(false);

  const reload = useCallback(async (cursor?:string) => {
    const query = new URLSearchParams({classId,courseKey,status,...(cursor ? {cursor} : {})});
    const result = await readJson<{classes:typeof classes;reports:ReportRow[];nextCursor:string|null}>(`/api/teacher/experiment-reports?${query}`);
    setClasses(result.classes); setNextCursor(result.nextCursor);
    setReports((previous)=>cursor ? [...previous,...result.reports.filter((row)=>!previous.some((item)=>item.id === row.id))] : result.reports);
  },[classId,courseKey,status]);
  useEffect(()=>{void reload().catch((error:unknown)=>setMessage(error instanceof Error ? error.message : '报告列表读取失败。'));},[reload]);

  async function openReport(id:string) {
    setBusy(true); setMessage(''); setWork(null); setComparison(null); setReportPreviewOpen(false);
    try {
      const result = await readJson<Evidence>(`/api/ilab/experiment-reports/${id}`);
      setEvidence(result); setFeedback(result.report.teacherFeedback ?? '');
      const saved = (result.report.rubric as {steps?:VesselStepReview[]}|null)?.steps;
      setSteps(buildInitialReviewSteps({
        courseKey: result.report.courseKey,
        attempts: result.attempts,
        savedSteps: saved,
      }));
    } catch (error) {setMessage(error instanceof Error ? error.message : '报告读取失败。');}
    finally {setBusy(false);}
  }

  async function review(action:'start'|'review'|'return'|'finalize') {
    if (!evidence) return;
    setBusy(true); setMessage('');
    try {
      const response = await readJson<{report?:{ilabSync?:{uploaded:boolean;uploadMode:string;message:string}}}>(`/api/ilab/experiment-reports/${evidence.report.id}`,{method:'PATCH',headers:{'content-type':'application/json'},
        body:JSON.stringify({expectedRevision:evidence.report.revision,action,feedback,steps})});
      await openReport(evidence.report.id); await reload();
      if (action === 'return') {
        setMessage('报告已退回，原始尝试与教师意见已保留。');
      } else if (action === 'finalize') {
        const syncMessage = response.report?.ilabSync?.message;
        setMessage(syncMessage ? `最终成绩已确认。${syncMessage}` : '最终成绩已确认。');
      } else {
        setMessage('教师复核状态已保存。');
      }
    } catch (error) {setMessage(error instanceof Error ? error.message : '复核保存失败。');}
    finally {setBusy(false);}
  }

  function prefillFromProvisional() {
    if (!evidence) return;
    const { nextSteps, usedV2Count } = applyProvisionalPrefillToSteps({
      courseKey: evidence.report.courseKey,
      attempts: evidence.attempts,
      steps,
    });
    setSteps(nextSteps);
    setMessage(usedV2Count > 0
      ? `已按 v2 四维客观初评精确预填空白评分项（覆盖 ${usedV2Count} 步），请重点核查高亮越限或低分步骤后确认。`
      : '已按客观初评比例预填空白评分项，请逐项核对后保存并确认。');
  }

  function openFullReportHtmlPreview() {
    if (!evidence?.reportHtml) {
      setMessage('当前报告尚未生成完整 HTML 预览。');
      return;
    }
    setReportPreviewOpen(true);
  }

  async function syncFinalizedToIlab() {
    if (!evidence) return;
    setBusy(true); setMessage('');
    try {
      const result = await readJson<{message?:string}>(`/api/ilab/experiment-reports/${evidence.report.id}/ilab-upload`,{
        method:'POST',
        headers:{'content-type':'application/json'},
        body:JSON.stringify({}),
      });
      setMessage(result.message ?? '已处理实验空间同步请求。');
    } catch (error) {setMessage(error instanceof Error ? error.message : '同步终审成绩至实验空间失败。');}
    finally {setBusy(false);}
  }

  async function openWork(kind:'attempt'|'comparison'|'trace',id:string) {
    if (!evidence) return;
    try {
      const raw = await readJson<Record<string,unknown>>(`/api/ilab/experiment-reports/${evidence.report.id}?kind=${kind}&workId=${encodeURIComponent(id)}`);
      if (kind === 'attempt') setWork(raw as {answers:Record<string,string>});
      else if (kind === 'comparison') setComparison({...raw,id:raw.clientRef,scopeKey:'review',modelId:raw.modelClientRef,
        actuatorModelId:raw.actuatorModelClientRef,runId:raw.runRef,serverId:id} as unknown as VesselModelComparison);
      else {
        const url = URL.createObjectURL(new Blob([JSON.stringify(raw)],{type:'application/json'}));
        const link = document.createElement('a'); link.href = url; link.download = '实验原始采样.json'; link.click();
        window.setTimeout(()=>URL.revokeObjectURL(url),1000);
      }
    } catch (error) {setMessage(error instanceof Error ? error.message : '原始证据读取失败。');}
  }

  const reviewSummary = summarizeVesselReview(steps);
  return <main className="space-y-6 px-6 py-8">
    <h1 className="text-2xl font-semibold text-platform-fg-primary">仿真实验复核</h1>
    <div className="flex flex-wrap gap-3">
      <select aria-label="筛选班级" className={inputClass} value={classId} onChange={(event)=>setClassId(event.target.value)}><option value="">全部班级</option>{classes.map((item)=><option key={item.id} value={item.id}>{item.name}</option>)}</select>
      <select aria-label="筛选实验" className={inputClass} value={courseKey} onChange={(event)=>setCourseKey(event.target.value)}><option value="">全部实验</option>{Object.values(VESSEL_COURSES).map((course)=><option key={course.key} value={course.key}>{course.title}</option>)}</select>
      <select aria-label="筛选复核状态" className={inputClass} value={status} onChange={(event)=>setStatus(event.target.value)}><option value="">全部状态</option>{Object.entries(VESSEL_REPORT_STATUSES).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select>
      <Button variant="outline" disabled={busy} onClick={()=>{void reload().catch((error:unknown)=>setMessage(String(error)));}}>刷新报告</Button>
    </div>
    {message ? <p role="status" className="text-sm text-platform-fg-secondary">{message}</p> : null}
    <div className="grid gap-6 xl:grid-cols-[20rem_minmax(0,1fr)]">
      <section className="space-y-2" aria-label="实验报告列表">
        {reports.map((report)=><button type="button" key={report.id} onClick={()=>{void openReport(report.id);}}
          className="block w-full rounded-lg border border-platform-border bg-platform-surface p-3 text-left text-sm">
          <span className="block font-medium text-platform-fg-primary">{report.studentName ?? '未填写姓名'} · {report.title}</span>
          <span className="text-platform-fg-secondary">{statusLabel(report.status)}{report.score !== null ? ` · ${report.score}/${report.maxScore}分` : ' · 待评分'}</span>
        </button>)}
        {!reports.length ? <p className="text-sm text-platform-fg-secondary">当前筛选下暂无实验报告。</p> : null}
        {nextCursor ? <Button variant="outline" onClick={()=>{void reload(nextCursor).catch((error:unknown)=>setMessage(String(error)));}}>加载更多</Button> : null}
      </section>
      {evidence ? <article className="min-w-0 space-y-5 rounded-xl border border-platform-border p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">{evidence.report.title} · {statusLabel(evidence.report.status)}</h2>
            <p className="text-xs text-platform-fg-secondary">
              当前得分：{evidence.report.score !== null ? `${evidence.report.score} / ${evidence.report.maxScore} 分` : '待核算'} · 提交尝试 {evidence.attempts.length} 次
            </p>
          </div>
          {evidence.reportHtml ? (
            <Button type="button" size="sm" variant="outline" onClick={openFullReportHtmlPreview}>
              {reportPreviewOpen ? '隐藏完整学生报告预览' : '查看完整学生报告（含置顶三图与学情评语）'}
            </Button>
          ) : null}
        </div>
        {reportPreviewOpen && evidence.reportHtml ? (
          <section className="space-y-2 rounded-lg border border-platform-border bg-platform-surface p-3" aria-label="完整学生报告隔离预览">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-platform-fg-primary">完整学生实验报告（沙箱只读预览，脚本执行已完全禁用）</span>
              <Button type="button" size="sm" variant="outline" onClick={() => setReportPreviewOpen(false)}>关闭预览</Button>
            </div>
            <iframe
              title="完整学生实验报告只读预览"
              sandbox=""
              srcDoc={evidence.reportHtml}
              className="h-[680px] w-full rounded-md border border-platform-border bg-white"
            />
          </section>
        ) : null}
        {evidence.aiAnalysis ? (
          <section className="space-y-2 rounded-lg border border-sky-500/30 bg-sky-500/5 p-4 text-sm" aria-label="AI 全过程学情分析摘要">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-platform-fg-primary">AI 全过程学情分析摘要</span>
              <span className="rounded-full border border-sky-500/40 bg-sky-500/10 px-2.5 py-0.5 text-xs font-medium text-sky-700 dark:text-sky-300">
                {evidence.aiAnalysis.personaTag}
              </span>
            </div>
            <p className="leading-6 text-platform-fg-secondary">{evidence.aiAnalysis.overallComment}</p>
            <div className="grid gap-3 md:grid-cols-3 text-xs">
              <div>
                <p className="mb-1 font-medium text-emerald-700 dark:text-emerald-300">亮点</p>
                <ul className="list-disc space-y-1 pl-4 text-platform-fg-secondary">
                  {evidence.aiAnalysis.strengths.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>
              <div>
                <p className="mb-1 font-medium text-amber-700 dark:text-amber-300">薄弱环节</p>
                <ul className="list-disc space-y-1 pl-4 text-platform-fg-secondary">
                  {evidence.aiAnalysis.weaknesses.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>
              <div>
                <p className="mb-1 font-medium text-sky-700 dark:text-sky-300">优化建议</p>
                <ul className="list-disc space-y-1 pl-4 text-platform-fg-secondary">
                  {evidence.aiAnalysis.suggestions.map((item, idx) => <li key={idx}>{item}</li>)}
                </ul>
              </div>
            </div>
          </section>
        ) : null}
        {Object.entries(VESSEL_REPORT_SECTION_LABELS).map(([key,label])=><section key={key}>
          <h3 className="font-medium">{label}</h3><p className="whitespace-pre-wrap text-sm text-platform-fg-secondary">{(evidence.report.sections as Record<string,string>)?.[key] || '尚未填写'}</p>
        </section>)}
        <details><summary>运行与确定性指标</summary><div className="space-y-3 py-3">
          {evidence.runs.map((run)=>{
            const metrics = (run.summary as {metrics?:Record<string,number|null>}).metrics;
            const fine = (run.summary as {fineStepMetrics?:VesselSessionFrame['fineStepMetrics']}).fineStepMetrics;
            const voyage = (run.summary as {voyage?:NonNullable<VesselSessionFrame['containerVoyage']>['progress']}).voyage;
            const fuelKg = (run.summary as {fuelKg?:number}).fuelKg;
            const comfort=(run.summary as {cruiseComfort?:VesselSessionFrame['cruiseComfort']}).cruiseComfort;
            return <section key={run.runRef} className="rounded border border-platform-border p-3 text-sm">
              <h4>第{run.stepSequence}步 · {run.timeS.toFixed(1)}s · {run.status === 'failed' ? '数值运行中断' : run.status === 'running' ? '采集中' : '已结束'}</h4>
              <p>20Hz航向RMSE {metrics?.headingRmseDeg?.toFixed(3) ?? '缺少有效量测'}° · 末120s平均绝对误差 {metrics?.final120sHeadingMaeDeg?.toFixed(3) ?? '不适用'}°</p>
              <p>调节时间 {metrics?.settlingTimeS === null || metrics?.settlingTimeS === undefined ? '末段尚未持续保持60s' : `${metrics.settlingTimeS.toFixed(2)}s`} · 20Hz最大横摇 {metrics?.maximumRollDeg?.toFixed(2) ?? '待核验'}°</p>
              {metrics?.positionRmsM !== undefined ? <p>末180s位置RMS {metrics.positionRmsM?.toFixed(3) ?? '—'}m ·
                航向RMS {metrics.headingRmsDeg?.toFixed(3) ?? '—'}° · 最大位置误差 {metrics.maximumPositionErrorM?.toFixed(3) ?? '—'}m ·
                归一化分配残差RMS {metrics.normalizedAllocationResidualRms?.toFixed(5) ?? '—'}</p> : null}
              {voyage ? <p>实际航程 {voyage.northM.toFixed(2)}m · 最大横偏 {voyage.maximumCrossTrackM.toFixed(3)}m ·
                {voyage.termination?.reason === 'arrived' ? '已实际到达' : voyage.termination?.reason === 'time_limit' ? '达到运行时限' : '采集中'} ·
                结束航速 {voyage.termination?.finalWaterSpeedMps.toFixed(3) ?? '—'}m/s · 教学估计燃油 {fuelKg?.toFixed(3) ?? '—'}kg</p> : null}
              {comfort ? <div className="space-y-1">
                <p>教学舒适性代理，120Hz统计窗{comfort.statisticsWindowS.join('至')}s，已覆盖{comfort.durationS.toFixed(2)}s。</p>
                <p>横摇RMS/峰值 {comfort.rollRmsDeg?.toFixed(3) ?? '—'}/{comfort.rollPeakDeg.toFixed(3)}° ·
                  主推进正功{(comfort.positivePropulsionWorkJ/1e6).toFixed(3)}MJ · 鳍伺服电能{(comfort.finServoElectricWorkJ/1e6).toFixed(3)}MJ</p>
                {comfort.passengers.map((point,index)=><p key={index}>乘客点{index+1}，水平加速度RMS/峰值
                  {point.horizontalAccelerationRmsMps2?.toFixed(4) ?? '—'}/{point.horizontalAccelerationPeakMps2.toFixed(4)}m/s²，
                  jerk RMS {point.jerkRmsMps3?.toFixed(4) ?? '—'}m/s³</p>)}
              </div> : null}
              {fine ? <div className="space-y-1">
                <p>120Hz物理细步最大横摇 {fine.values.maximumRollDeg.toFixed(3)}° · 超过{fine.rollWarningDeg}°累计 {fine.values.rollWarningDurationS.toFixed(3)}s</p>
                <p>最大操纵面速率 {fine.values.maximumSurfaceRateDegS.toFixed(3)}°/s · 单轴功率峰值 {(fine.values.maximumShaftPowerW/1e6).toFixed(3)}MW · 正机械功 {(fine.values.positiveMotorWorkJ/1e6).toFixed(3)}MJ</p>
                <p>约束违反持续时间，操纵面角 {fine.values.surfaceAngleViolationS.toFixed(4)}s，操纵面速率 {fine.values.surfaceRateViolationS.toFixed(4)}s，轴速 {fine.values.shaftSpeedViolationS.toFixed(4)}s，单轴功率 {fine.values.shaftPowerViolationS.toFixed(4)}s，系统功率 {fine.values.systemPowerViolationS.toFixed(4)}s</p>
                <p>原始分块含事件前后各1s的120Hz窗口，重叠区间合并保留。</p>
                {fine.values.lng ? <>
                  <p>120Hz液面角点峰值 {fine.values.lng.maximumCornerHeightM.toFixed(3)}m · 超出小幅适用域 {fine.values.lng.outsideLiquidDomainDurationS.toFixed(4)}s</p>
                  <p>结束时船艏距离 {fine.values.lng.finalBowClearanceM?.toFixed(3) ?? '本步无靠泊停止线'}m · 北向对地航速 {fine.values.lng.finalNorthGroundSpeedMps.toFixed(3)}m/s · 航向 {fine.values.lng.finalHeadingDeg.toFixed(3)}°</p>
                  <p>末{fine.values.lng.lateralWindowDurationS.toFixed(1)}s横偏峰值 {fine.values.lng.final60sLateralMaximumM.toFixed(3)}m</p>
                </> : null}
              </div> : null}
              <details><summary>原始采样分块</summary>{run.traces.map((trace)=><Button key={trace.id} size="sm" variant="outline" onClick={()=>{void openWork('trace',trace.id);}}>下载第{(trace.chunkIndex ?? 0)+1}段 · {trace.sampleCount}个控制样本</Button>)}</details>
            </section>;
          })}
        </div></details>
        <details><summary>冻结模型与独立对照</summary><div className="space-y-2 py-3">
          {evidence.models.map((model)=><pre key={model.id} className="overflow-x-auto rounded bg-platform-surface p-2 text-xs">{model.lineageKey} · 版本{model.version}{'\n'}{JSON.stringify(model.structure,null,2)}{'\n'}训练窗口 {JSON.stringify(model.trainingRuns)}</pre>)}
          {evidence.comparisons.map((item,index)=><Button key={item.id} size="sm" variant="outline" onClick={()=>{void openWork('comparison',item.id);}}>查看独立对照 {index+1}</Button>)}
          {comparison ? <ModelComparisonCurve comparison={comparison} /> : null}
        </div></details>
        <details><summary>全部尝试与原始作品</summary><div className="flex flex-wrap gap-2 py-3">
          {evidence.attempts.map((attempt)=><Button key={attempt.id} size="sm" variant="outline" onClick={()=>{void openWork('attempt',attempt.id);}}>第{attempt.stepKey.split('-step-').at(-1)}步 · 第{attempt.attemptSeq}次</Button>)}
        </div>{work ? <div className="space-y-2">
          <p className="text-sm">本次证据状态 {attemptStatusLabels[work.outcome ?? 'submitted'] ?? '待复核'}</p>
          {work.validationFeedback ? <p>{work.validationFeedback}</p> : null}
          {Object.entries(work.answers ?? {}).map(([key,value])=>key === 'sketchImage'
            ? <Image key={key} src={value} alt="学生保存的原始手绘" width={800} height={480} unoptimized className="h-auto max-w-full" />
            : <p key={key} className="whitespace-pre-wrap text-sm text-platform-fg-secondary">{value}</p>)}
        </div> : null}</details>
        <section className="space-y-3">
          <h3 className="font-medium">固定量规评分</h3>
          <p className="text-sm text-platform-fg-secondary">已评 {reviewSummary.earned}分 · {reviewSummary.complete ? '全部评分项已填写' : '仍有待评分项'}</p>
          <div className="overflow-x-auto"><table className="w-full text-left text-xs"><thead><tr><th>步骤与选定尝试</th><th>预测／模型</th><th>证据／验证</th><th>性能／比较</th><th>解释／边界</th><th>评语</th></tr></thead><tbody>
            {steps.map((step,index)=>{
              const limits = vesselCourseStepReviewLimits(evidence.report.courseKey, step.stepSequence);
              const stepAttempts = evidence.attempts.filter((attempt)=>attempt.stepKey.endsWith(`-step-${step.stepSequence}`));
              const selectedAttempt = resolveStepSelectedAttempt(stepAttempts, step.attemptId);
              const v2 = selectedAttempt ? extractStepV2Score(selectedAttempt.scoreResult) : null;
              const lowRatio = Boolean(v2 && v2.maxPoints > 0 && v2.earnedPoints / v2.maxPoints < 0.7);
              const rowHighlight = v2?.safetyViolation
                ? 'bg-red-500/8'
                : v2?.copySuspect || lowRatio
                  ? 'bg-amber-500/8'
                  : '';
              return <tr key={step.stepSequence} className={rowHighlight}><td className="py-2"><select aria-label={`第${step.stepSequence}步选定尝试`} className={inputClass} value={step.attemptId} onChange={(event)=>setSteps((previous)=>previous.map((item,i)=>i === index ? {...item,attemptId:event.target.value} : item))}>
                <option value="">选择第{step.stepSequence}步尝试</option>{stepAttempts.map((attempt)=><option key={attempt.id} value={attempt.id}>第{step.stepSequence}步 · 第{attempt.attemptSeq}次</option>)}
              </select>
              {v2 ? (
                <div className="mt-1 flex flex-wrap gap-1 text-[11px]">
                  <span className="rounded bg-platform-surface px-1.5 py-0.5 font-mono text-platform-fg-secondary">初评 {v2.earnedPoints}/{v2.maxPoints}</span>
                  {v2.safetyViolation ? <span className="rounded bg-red-500/15 px-1.5 py-0.5 font-medium text-red-700 dark:text-red-300">越限封顶</span> : null}
                  {v2.copySuspect ? <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-medium text-amber-800 dark:text-amber-200">疑似照抄</span> : null}
                  {v2.aiRubricMode === 'hybrid-60-40' && v2.aiRubricTier !== undefined ? <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-700 dark:text-sky-300">AI量规 {v2.aiRubricTier}</span> : null}
                </div>
              ) : null}</td>{(['prediction','operation','performance','interpretation'] as const).map((key)=><td key={key}><input type="number" aria-label={`第${step.stepSequence}步${key}评分`} min={0} max={limits[key]} step={.01} className={`${inputClass} w-24`} value={step[key] ?? ''} placeholder={`待评/${limits[key]}`} disabled={busy || evidence.report.status === 'finalized'}
                onChange={(event)=>{const value = event.target.value === '' ? null : Number(event.target.value);setSteps((previous)=>previous.map((item,i)=>i === index ? {...item,[key]:value} : item));}} /></td>)}<td><input aria-label={`第${step.stepSequence}步评语`} className={inputClass} value={step.feedback} onChange={(event)=>setSteps((previous)=>previous.map((item,i)=>i === index ? {...item,feedback:event.target.value} : item))} /></td></tr>;
            })}
          </tbody></table></div>
          <label className="block space-y-1 text-sm">综合评语与证据标注<textarea aria-label="教师综合评语" className={`${inputClass} block w-full`} rows={4} value={feedback} onChange={(event)=>setFeedback(event.target.value)} /></label>
          <div className="flex flex-wrap gap-2">
            {evidence.report.status === 'submitted' ? <Button disabled={busy} onClick={()=>{void review('start');}}>开始复核</Button> : null}
            {['submitted','pending-review','reviewed'].includes(evidence.report.status) ? <Button variant="outline" disabled={busy} onClick={prefillFromProvisional}>按客观初评预填待评项</Button> : null}
            <Button disabled={busy || !['submitted','pending-review','reviewed'].includes(evidence.report.status)} onClick={()=>{void review('review');}}>保存已评部分</Button>
            <Button variant="outline" disabled={busy || !['submitted','pending-review','reviewed'].includes(evidence.report.status)} onClick={()=>{void review('return');}}>退回修改</Button>
            <Button disabled={busy || evidence.report.status !== 'reviewed'} onClick={()=>{void review('finalize');}}>确认最终成绩</Button>
            {evidence.report.status === 'finalized' ? <Button variant="outline" disabled={busy} onClick={()=>{void syncFinalizedToIlab();}}>同步终审成绩至实验空间</Button> : null}
          </div>
        </section>
      </article> : <p className="text-sm text-platform-fg-secondary">选择报告以查看原始证据并复核。</p>}
    </div>
  </main>;
}
