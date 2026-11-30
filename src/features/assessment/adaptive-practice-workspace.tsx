'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Sparkles,
  XCircle,
} from 'lucide-react';

import { cn } from '@/lib/utils';

interface DiagnosticSummary {
  knowledgeDimensions: {
    computational: number;
    crossDomain: number;
    design: number;
  };
  weakAreas: string[];
  recommendedFocus: string[];
}

interface QuestionItem {
  id: string;
  stem: string;
  domains: string[];
  type: string;
  difficulty: number;
  knowledgeTags: string[];
  options: Array<{ label: string; text: string; explanation?: string }>;
}

interface NextQuestionPayload {
  question: QuestionItem;
  estimatedAbility: number;
  confidenceInterval: [number, number];
}

interface SubmitPayload {
  isCorrect: boolean;
  correctOption: string;
  explanation: string;
  estimatedAbility: number;
  recommendedFocus: string[];
}

export function AdaptivePracticeWorkspace() {
  const [sessionId] = useState(() => `ap-${Date.now().toString(36)}`);
  const [diagnostic, setDiagnostic] = useState<DiagnosticSummary | null>(null);
  const [questionState, setQuestionState] = useState<NextQuestionPayload | null>(null);
  const [selectedOption, setSelectedOption] = useState('');
  const [feedback, setFeedback] = useState<SubmitPayload | null>(null);
  const [questionStartAt, setQuestionStartAt] = useState(Date.now());
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadDiagnostic = useCallback(async () => {
    const res = await fetch('/api/assessment/diagnostic', { cache: 'no-store' });
    if (!res.ok) return;
    setDiagnostic((await res.json()) as DiagnosticSummary);
  }, []);

  const loadNextQuestion = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/assessment/next-question', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ sessionId }),
      });
      if (!res.ok) throw new Error('暂时无法获取推荐题目，请稍后重试');
      const data = (await res.json()) as NextQuestionPayload;
      setQuestionState(data);
      setSelectedOption('');
      setFeedback(null);
      setQuestionStartAt(Date.now());
    } catch (err) {
      setError(err instanceof Error ? err.message : '加载题目失败');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void Promise.all([loadDiagnostic(), loadNextQuestion()]);
  }, [loadDiagnostic, loadNextQuestion]);

  const handleSubmit = async () => {
    if (!questionState || !selectedOption || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/assessment/submit-answer', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          questionId: questionState.question.id,
          selectedOption,
          timeSpent: Math.max(1, Math.round((Date.now() - questionStartAt) / 1000)),
        }),
      });
      if (!res.ok) throw new Error('提交作答失败，请重试');
      const data = (await res.json()) as SubmitPayload;
      setFeedback(data);
      await loadDiagnostic();
    } catch (err) {
      setError(err instanceof Error ? err.message : '提交失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGenerateTargeted = async () => {
    if (submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await fetch('/api/assessment/generate-question', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          targetKnowledgeTags: diagnostic?.weakAreas ?? [],
          difficultyTarget: 0.6,
          domains: ['time', 'frequency', 'complex'],
        }),
      });
      await loadNextQuestion();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6" data-adaptive-practice-workspace="true">
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-platform-border bg-platform-surface p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-medium text-primary">
            <BrainCircuit className="h-4 w-4" />
            互动学习 · 自适应智能刷题
          </div>
          <h1 className="text-xl font-bold text-foreground">自适应练习与薄弱点诊断</h1>
          <p className="text-xs text-platform-fg-secondary">
            实时根据作答准确度动态调题；所有答题表现会自动沉淀，用于优化你的学习路径推荐。
          </p>
        </div>
        <Link
          href="/learning-path"
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3.5 py-2 text-xs font-medium text-primary hover:bg-primary/20"
        >
          去学习路径查看个性化安排
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </section>

      {diagnostic ? (
        <section className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-platform-border bg-platform-surface p-4">
            <p className="text-xs text-platform-fg-secondary">计算推导 [C]</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {Math.round(diagnostic.knowledgeDimensions.computational)}%
            </p>
          </div>
          <div className="rounded-xl border border-platform-border bg-platform-surface p-4">
            <p className="text-xs text-platform-fg-secondary">跨域迁移 [X]</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {Math.round(diagnostic.knowledgeDimensions.crossDomain)}%
            </p>
          </div>
          <div className="rounded-xl border border-platform-border bg-platform-surface p-4">
            <p className="text-xs text-platform-fg-secondary">工程设计 [D]</p>
            <p className="mt-1 text-2xl font-bold text-foreground tabular-nums">
              {Math.round(diagnostic.knowledgeDimensions.design)}%
            </p>
          </div>
        </section>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-xs text-destructive">
          {error}
        </div>
      ) : null}

      <section className="rounded-xl border border-platform-border bg-platform-surface p-5">
        {loading ? (
          <div className="flex items-center gap-2 py-12 text-sm text-platform-fg-secondary">
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            正在为你挑选匹配当前水平的问题...
          </div>
        ) : questionState ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-platform-fg-secondary">
              <div className="flex flex-wrap gap-1.5">
                {questionState.question.knowledgeTags.slice(0, 4).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-platform-border bg-platform-canvas-muted px-2.5 py-0.5"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <span>难度 {Math.round(questionState.question.difficulty * 100)}%</span>
            </div>

            <h2 className="text-base font-medium leading-7 text-foreground">
              {questionState.question.stem}
            </h2>

            <div className="space-y-2">
              {questionState.question.options.map((opt) => {
                const chosen = selectedOption === opt.label;
                const isAnswer = feedback?.correctOption === opt.label;
                return (
                  <button
                    key={opt.label}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(opt.label)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-left text-sm transition',
                      feedback && isAnswer
                        ? 'border-emerald-500 bg-emerald-500/15 text-foreground'
                        : feedback && chosen && !feedback.isCorrect
                          ? 'border-destructive bg-destructive/15 text-foreground'
                          : chosen
                            ? 'border-primary bg-primary/10 text-foreground'
                            : 'border-platform-border bg-platform-canvas-muted text-platform-fg-secondary hover:border-primary/50 hover:text-foreground',
                    )}
                  >
                    <span className="font-semibold text-primary">{opt.label}.</span>
                    <span>{opt.text}</span>
                  </button>
                );
              })}
            </div>

            {feedback ? (
              <div
                className={cn(
                  'rounded-lg border p-4 text-xs leading-6',
                  feedback.isCorrect
                    ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-200',
                )}
              >
                <div className="flex items-center gap-1.5 font-semibold">
                  {feedback.isCorrect ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <XCircle className="h-4 w-4 text-amber-400" />
                  )}
                  {feedback.isCorrect
                    ? '回答正确！当前能力评估稳步提升'
                    : `回答有偏差（参考选项：${feedback.correctOption}）`}
                </div>
                <p className="mt-1.5">{feedback.explanation}</p>
              </div>
            ) : null}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!feedback ? (
                <button
                  type="button"
                  disabled={!selectedOption || submitting}
                  data-testid="practice-submit-btn"
                  onClick={() => void handleSubmit()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-medium text-primary-foreground disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : null}
                  提交答案
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="practice-next-btn"
                  onClick={() => void loadNextQuestion()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-5 py-2 text-xs font-medium text-primary-foreground"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  下一题
                </button>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleGenerateTargeted()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-platform-border bg-platform-canvas-muted px-4 py-2 text-xs text-platform-fg-secondary hover:border-primary/40 hover:text-foreground"
              >
                <Sparkles className="h-3.5 w-3.5 text-primary" />
                按薄弱点生成靶向新题
              </button>
            </div>
          </div>
        ) : null}
      </section>
    </div>
  );
}
