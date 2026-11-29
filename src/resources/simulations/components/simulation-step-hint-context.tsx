'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { VesselCourseKey } from '../experiments/course-catalog';
import { getCuratedStepHint } from './simulation-step-hint-catalog';

export interface SimulationStepHintSummary {
  readonly stepKey: string;
  readonly seq: number;
  readonly total: number;
  readonly title: string;
  readonly taskSummary: string;
  readonly foolproofTip?: string;
}

interface SimulationStepHintContextValue {
  readonly summary: SimulationStepHintSummary | null;
  readonly setSummary: (next: SimulationStepHintSummary | null) => void;
}

const SimulationStepHintContext = createContext<SimulationStepHintContextValue | null>(null);

function normalizeText(value?: string | null): string {
  return (value ?? '').replace(/\s+/g, ' ').trim();
}

function stripTrailingPunctuation(value: string): string {
  return value.replace(/[。；;，,！!]+$/u, '');
}

const ROUTINE_PREDICTION_ACTION_RE = /运行前.*预测|在预测区|填写预[测估]|先在下方完成纯分析预测题/u;

/**
 * 将课程步组织为面向学生的简明操作要点与防呆提示。
 * 默认优先返回全 7 船 × 20 步精简要点目录；传统非课程步仅回退过滤掉例行预测语句后的核心操作。
 */
export function buildStepTaskHintSummary(args: {
  readonly courseKey: VesselCourseKey;
  readonly seq: number;
  readonly total: number;
  readonly title: string;
  readonly goal: string;
  readonly actionSteps?: readonly string[];
  readonly watch?: string;
  readonly suggestion?: string;
  readonly useCuratedCatalog?: boolean;
}): SimulationStepHintSummary {
  const title = normalizeText(args.title) || `第 ${args.seq} 步`;
  if (args.useCuratedCatalog !== false) {
    const curated = getCuratedStepHint(args.courseKey, args.seq);
    if (curated) {
      return {
        stepKey: `${args.courseKey}:${args.seq}`,
        seq: args.seq,
        total: args.total,
        title,
        taskSummary: curated.summary,
        foolproofTip: curated.tip,
      };
    }
  }

  const goal = normalizeText(args.goal);
  const nonRoutineAction = (args.actionSteps ?? [])
    .map((item) => normalizeText(item))
    .find((item) => Boolean(item) && !ROUTINE_PREDICTION_ACTION_RE.test(item));
  const watch = normalizeText(args.watch);

  const summaryText = nonRoutineAction || goal || watch;
  const taskSummary = summaryText
    ? `${stripTrailingPunctuation(summaryText)}。`
    : `${title}：按右侧步骤完成本步运行与观察。`;

  const foolproofRaw = normalizeText(args.suggestion);
  const foolproofTip = foolproofRaw
    ? `${stripTrailingPunctuation(foolproofRaw)}。`
    : undefined;

  return {
    stepKey: `${args.courseKey}:${args.seq}`,
    seq: args.seq,
    total: args.total,
    title,
    taskSummary,
    foolproofTip,
  };
}

export function SimulationStepHintProvider({ children }: { readonly children: ReactNode }) {
  const [summary, setSummaryState] = useState<SimulationStepHintSummary | null>(null);
  const setSummary = useCallback((next: SimulationStepHintSummary | null) => {
    setSummaryState((prev) => {
      if (prev === next) return prev;
      if (
        prev &&
        next &&
        prev.stepKey === next.stepKey &&
        prev.seq === next.seq &&
        prev.total === next.total &&
        prev.title === next.title &&
        prev.taskSummary === next.taskSummary &&
        prev.foolproofTip === next.foolproofTip
      ) {
        return prev;
      }
      return next;
    });
  }, []);

  const value = useMemo<SimulationStepHintContextValue>(
    () => ({ summary, setSummary }),
    [summary, setSummary],
  );

  return (
    <SimulationStepHintContext.Provider value={value}>
      {children}
    </SimulationStepHintContext.Provider>
  );
}

export function useSimulationStepHint(): SimulationStepHintSummary | null {
  return useContext(SimulationStepHintContext)?.summary ?? null;
}

export function usePublishSimulationStepHint(summary: SimulationStepHintSummary | null): void {
  const ctx = useContext(SimulationStepHintContext);
  const setSummary = ctx?.setSummary;
  const stepKey = summary?.stepKey ?? '';
  const seq = summary?.seq ?? 0;
  const total = summary?.total ?? 0;
  const title = summary?.title ?? '';
  const taskSummary = summary?.taskSummary ?? '';
  const foolproofTip = summary?.foolproofTip;

  useEffect(() => {
    if (!setSummary) return;
    if (!stepKey) {
      setSummary(null);
      return;
    }
    setSummary({ stepKey, seq, total, title, taskSummary, foolproofTip });
  }, [setSummary, stepKey, seq, total, title, taskSummary, foolproofTip]);

  useEffect(() => {
    return () => {
      setSummary?.(null);
    };
  }, [setSummary]);
}
