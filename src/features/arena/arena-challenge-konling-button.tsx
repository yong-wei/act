'use client';

import { useEffect, useMemo } from 'react';
import { Sparkles } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import { arenaMethodLabels } from './display-labels';
import type { ControllerMethod, ModelVisibility } from './types';

export interface ArenaChallengeKonlingButtonProps {
  taskId: string;
  taskTitle: string;
  taskGoal: string;
  visibility: ModelVisibility;
  allowedMethods: ControllerMethod[];
  publicationId?: string;
}

export function ArenaChallengeKonlingButton({
  taskId,
  taskTitle,
  taskGoal,
  visibility,
  allowedMethods,
  publicationId,
}: ArenaChallengeKonlingButtonProps) {
  const ai = useOptionalGlobalAI();
  const updateAiContext = ai?.updatePageContext;
  const clearAiContext = ai?.clearDynamicPageContext;
  const methodSummary = useMemo(
    () => allowedMethods.map((method) => arenaMethodLabels[method] ?? method).join('、'),
    [allowedMethods],
  );
  const routePath = `/arena/challenges/${taskId}`;

  useEffect(() => {
    if (!updateAiContext) return;
    updateAiContext({
      courseId: 'arena',
      courseTitle: '控制竞技场',
      pageType: 'workspace',
      stepId: routePath,
      url: publicationId ? `${routePath}?publication=${encodeURIComponent(publicationId)}` : routePath,
      topic: taskTitle,
      learningObjectives: [taskGoal],
      knowledgeType: 'C',
      quickQuestions: [
        {
          label: '如何拆解本题控制目标？',
          question: `针对挑战“${taskTitle}”，允许方法为 ${methodSummary}，应优先关注哪些动态与稳态指标？`,
        },
        {
          label: '硬约束失败如何排查？',
          question: `在“${taskTitle}”中，若闭环稳定性或超调硬约束未通过，通常应从哪些控制思路排查？`,
        },
      ],
      assistantEntryPoint: null,
      systemPromptExtension:
        visibility === 'black-box'
          ? '当前为竞技场黑箱挑战详情页：严禁推断、泄露或编造隐藏传递函数、物理常数或隐藏官方评测工况，仅提供实验与辨识思路启发。'
          : '当前为竞技场挑战详情页：请围绕评价指标权衡与方法选择给出启发式建议，不替代学生完成正式提交或直接代答最终数值。',
    });
  }, [methodSummary, publicationId, routePath, taskGoal, taskTitle, updateAiContext, visibility]);

  useEffect(
    () => () => {
      clearAiContext?.();
    },
    [clearAiContext],
  );

  if (!ai) {
    return null;
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => ai.openSidebar()}
      className="gap-1.5"
    >
      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
      问控灵解题思路
    </Button>
  );
}
