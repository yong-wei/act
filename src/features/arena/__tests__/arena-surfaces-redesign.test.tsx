// @vitest-environment jsdom

import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const aiMockState = vi.hoisted(() => ({
  context: null as null | {
    updatePageContext: ReturnType<typeof vi.fn>;
    clearDynamicPageContext: ReturnType<typeof vi.fn>;
    openAssistantEntryPoint: ReturnType<typeof vi.fn>;
    openSidebar: ReturnType<typeof vi.fn>;
  },
}));

vi.mock('server-only', () => ({}));

vi.mock('@/components/providers/global-ai-provider', () => ({
  useOptionalGlobalAI: () => aiMockState.context,
  useGlobalAI: () => {
    if (!aiMockState.context) throw new Error('No AI provider in test');
    return aiMockState.context;
  },
}));

vi.mock('@/lib/platform-role-navigation', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/platform-role-navigation')>();
  return actual;
});

import { resolveAIContext, resolveRegisteredAIContextFromPath } from '@/lib/ai-context-resolver';
import { resolveKonlingContextEventScope } from '@/lib/konling-conversation-library';
import { ArenaHall } from '../arena-hall';
import { ArenaChallengeKonlingButton } from '../arena-challenge-konling-button';
import { ChallengeLeaderboardBrowser } from '../challenge-leaderboard-browser';
import { getChallengeLeaderboardBrowserData } from '../leaderboards/leaderboard-service';
import { TeacherArenaConfig } from '../teacher/teacher-arena-config';
import type { ArenaSubmissionRecord } from '../submissions/submission-service';

function makeSubmission(id: string, studentLabel: string, score: number, protocol: string): ArenaSubmissionRecord {
  return {
    id,
    taskId: 'task-second-order-lead-pid',
    userId: `user-${id}`,
    studentLabel,
    studentNumber: `2026${id}`,
    artifactHash: `hash-${id}`,
    artifact: {
      id: `art-${id}`,
      taskId: 'task-second-order-lead-pid',
      method: 'pid',
      params: { kp: 2, ki: 0.4, kd: 0.5 },
      createdAt: '2026-06-01T10:00:00.000Z',
    },
    evaluation: {
      taskId: 'task-second-order-lead-pid',
      artifact: {
        id: `art-${id}`,
        taskId: 'task-second-order-lead-pid',
        method: 'pid',
        params: { kp: 2, ki: 0.4, kd: 0.5 },
        createdAt: '2026-06-01T10:00:00.000Z',
      },
      valid: true,
      score,
      metrics: { settlingTime: 2.1, overshoot: 5.2, steadyStateError: 0.01, controlEnergy: 6.4 },
      satisfaction: { settlingTime: 0.9, overshoot: 0.85 },
      hardConstraintResults: [{ id: 'closed_loop_stable', label: '闭环稳定', passed: true }],
      penalties: [],
      explanation: [],
    },
    evaluationProtocolVersion: protocol,
    submittedAt: '2026-06-01T10:05:00.000Z',
    reusedEvaluation: false,
  };
}

describe('arena student and teacher surfaces redesign', () => {
  let container: HTMLDivElement;
  let root: Root;

  beforeEach(() => {
    (globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      configurable: true,
      value: vi.fn().mockImplementation((query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      })),
    });
    aiMockState.context = null;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => root.unmount());
    container.remove();
    vi.restoreAllMocks();
  });

  it('shows active filter count and resets cleanly when quick filters are clicked in ArenaHall', async () => {
    await act(async () => {
      root.render(<ArenaHall taskStats={{}} studentPublications={[]} />);
    });

    expect(container.textContent).toContain('现行统一控制引擎评测');
    expect(container.textContent).not.toContain('重置筛选 (');

    const quickNav = container.querySelector('[aria-label="快捷训练阶段"]')!;
    const blackboxBtn = Array.from(quickNav.querySelectorAll('button')).find((b) => b.textContent === '黑箱项目');
    expect(blackboxBtn).toBeTruthy();

    await act(async () => {
      blackboxBtn!.click();
    });

    expect(container.textContent).toContain('重置筛选 (1)');
    expect(container.textContent).toContain('邮轮黑箱辨识与闭环控制挑战');

    const capButton = Array.from(container.querySelectorAll('aside button')).find((b) =>
      b.textContent?.includes('黑箱辨识'),
    );
    expect(capButton).toBeTruthy();
    await act(async () => {
      capButton!.click();
    });
    expect(capButton!.getAttribute('aria-pressed')).toBe('true');

    const resetBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('重置筛选 (2)'),
    );
    await act(async () => {
      resetBtn!.click();
    });
    expect(container.textContent).not.toContain('重置筛选 (');

    const visibilityQuickNav = container.querySelector('[aria-label="快捷公开程度"]')!;
    expect(visibilityQuickNav).toBeTruthy();
    const grayBoxBtn = Array.from(visibilityQuickNav.querySelectorAll('button')).find((b) => b.textContent === '灰箱模型');
    expect(grayBoxBtn).toBeTruthy();
    await act(async () => {
      grayBoxBtn!.click();
    });
    expect(container.textContent).toContain('重置筛选 (1)');
  });

  it('keeps active protocol rankings separated from opt-in legacy archives in ChallengeLeaderboardBrowser', async () => {
    const v2Browser = getChallengeLeaderboardBrowserData({
      taskId: 'task-second-order-lead-pid',
      submissions: [makeSubmission('v2-1', '现行学生', 91.5, 'analysis-whitebox-v2')],
      leaderboardPolicyId: 'leaderboard-whitebox-default',
    });
    const legacyBrowser = getChallengeLeaderboardBrowserData({
      taskId: 'task-second-order-lead-pid',
      submissions: [makeSubmission('v1-1', '旧协议学生', 84.0, 'analysis-whitebox-v1')],
      leaderboardPolicyId: 'leaderboard-whitebox-default',
    });

    await act(async () => {
      root.render(
        <ChallengeLeaderboardBrowser
          browser={v2Browser}
          legacyBrowser={legacyBrowser}
          legacySubmissionCount={1}
        />,
      );
    });

    expect(container.textContent).toContain('现行评测口径');
    expect(container.textContent).toContain('现行学生');
    expect(container.textContent).not.toContain('旧协议学生');

    const toggleBtn = container.querySelector('[data-arena-legacy-leaderboard-toggle="true"]') as HTMLButtonElement;
    expect(toggleBtn.textContent).toContain('查看历史协议归档成绩 (1)');

    await act(async () => {
      toggleBtn.click();
    });

    expect(container.textContent).toContain('历史协议归档');
    expect(container.textContent).toContain('当前正在查看历史旧协议归档记录');
    expect(container.textContent).toContain('旧协议学生');
    expect(container.textContent).not.toContain('现行学生');

    await act(async () => {
      toggleBtn.click();
    });
    expect(container.textContent).toContain('现行评测口径');
    expect(container.textContent).toContain('现行学生');
  });

  it('registers /arena/challenges/[taskId] for Konling sessions and opens sidebar without 400/409 entryPoint override', async () => {
    const resolved = resolveAIContext('/arena/challenges/task-second-order-lead-pid');
    expect(resolved.enabled).toBe(true);
    expect(resolved.pageContext?.courseId).toBe('arena');
    expect(resolveRegisteredAIContextFromPath('/arena/challenges/task-second-order-lead-pid')).toEqual(
      expect.objectContaining({
        courseId: 'arena',
        stepId: '/arena/challenges/task-second-order-lead-pid',
      }),
    );

    const sessionScope = await resolveKonlingContextEventScope({} as never, {
      authenticatedUserId: 'stu-1',
      role: 'student',
      courseId: 'arena',
      pageId: '/arena/challenges/task-second-order-lead-pid',
    });
    expect(sessionScope).toEqual(
      expect.objectContaining({
        courseId: 'arena',
        pageId: '/arena/challenges/task-second-order-lead-pid',
      }),
    );

    await act(async () => {
      root.render(
        <ArenaChallengeKonlingButton
          taskId="task-cruise-roll-blackbox-identification"
          taskTitle="邮轮横摇黑箱辨识与减摇控制"
          taskGoal="通过实验辨识建立名义模型"
          visibility="black-box"
          allowedMethods={['black-box-control']}
        />,
      );
    });
    expect(container.innerHTML).toBe('');

    const updatePageContext = vi.fn();
    const clearDynamicPageContext = vi.fn();
    const openAssistantEntryPoint = vi.fn();
    const openSidebar = vi.fn();
    aiMockState.context = { updatePageContext, clearDynamicPageContext, openAssistantEntryPoint, openSidebar };

    await act(async () => {
      root.render(
        <ArenaChallengeKonlingButton
          taskId="task-cruise-roll-blackbox-identification"
          taskTitle="邮轮横摇黑箱辨识与减摇控制"
          taskGoal="通过实验辨识建立名义模型"
          visibility="black-box"
          allowedMethods={['black-box-control']}
          publicationId="pub-1"
        />,
      );
    });

    expect(container.textContent).toContain('问控灵解题思路');
    expect(updatePageContext).toHaveBeenCalledWith(
      expect.objectContaining({
        courseId: 'arena',
        courseTitle: '控制竞技场',
        stepId: '/arena/challenges/task-cruise-roll-blackbox-identification',
        topic: '邮轮横摇黑箱辨识与减摇控制',
        systemPromptExtension: expect.stringContaining('黑箱挑战详情页'),
        assistantEntryPoint: null,
      }),
    );

    const button = container.querySelector('button')!;
    await act(async () => {
      button.click();
    });
    expect(openSidebar).toHaveBeenCalledTimes(1);
    expect(openAssistantEntryPoint).not.toHaveBeenCalled();

    await act(async () => root.unmount());
    expect(clearDynamicPageContext).toHaveBeenCalledTimes(1);
    root = createRoot(container);
  });

  it('renders TeacherArenaConfig with Chinese localization, status counts, and status filter tabs', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(
          JSON.stringify({
            publications: [
              {
                id: 'pub-active',
                taskId: 'task-integrator-low-frequency-balance',
                classId: 'class-a',
                visibility: 'class',
                studentVisibility: 'class',
                status: 'active',
                deadline: '2099-06-01T08:00:00.000Z',
                leaderboardPolicyId: 'leaderboard-class-homework',
                homeworkBinding: true,
                templateId: 'template-pid-tuning',
                targetSignal: '单位阶跃',
                disturbance: '无',
                initialCondition: '零初始',
                allowedMethods: ['pid'],
                hardConstraints: [],
                scoringMetricWeights: { settlingTime: 0.4 },
                paretoEnabled: false,
                hiddenTestEnabled: false,
                gradeBinding: true,
                publicLeaderboard: false,
                telemetryLevel: 'L1',
              },
              {
                id: 'pub-paused',
                taskId: 'task-second-order-lead-pid',
                classId: 'class-b',
                visibility: 'course',
                studentVisibility: 'course',
                status: 'paused',
                deadline: '2099-06-01T08:00:00.000Z',
                leaderboardPolicyId: 'leaderboard-whitebox-default',
                homeworkBinding: false,
                templateId: 'template-serial-compensation-basic',
                targetSignal: '单位阶跃',
                disturbance: '无',
                initialCondition: '零初始',
                allowedMethods: ['serial-compensator', 'pid'],
                hardConstraints: [],
                scoringMetricWeights: { settlingTime: 0.4 },
                paretoEnabled: false,
                hiddenTestEnabled: false,
                gradeBinding: false,
                publicLeaderboard: true,
                telemetryLevel: 'L1',
              },
            ],
          }),
          { status: 200 },
        ),
      ),
    );

    await act(async () => {
      root.render(<TeacherArenaConfig />);
    });

    expect(container.textContent).toContain('1. 模板与挑战任务');
    expect(container.textContent).toContain('2. 班级范围与发布策略');
    expect(container.textContent).toContain('3. 评测信号、方法与约束配置');
    expect(container.textContent).toContain('进行中');
    expect(container.textContent).toContain('已暂停');
    expect(container.textContent).toContain('串联校正');
    expect(container.textContent).toContain('稳态误差 35% · 调节时间 25%');
    expect(container.textContent).not.toContain('方法：PID、serial-compensator');
    expect(container.querySelector('aside')?.textContent).not.toContain('steadyStateError:');
    expect(container.textContent).not.toContain('class-a · active');

    const pausedFilterBtn = Array.from(container.querySelectorAll('button')).find(
      (b) => b.textContent === '已暂停',
    );
    expect(pausedFilterBtn).toBeTruthy();
    await act(async () => {
      pausedFilterBtn!.click();
    });

    expect(container.textContent).toContain('class-b');
    expect(container.textContent).not.toContain('class-a');
  });
});
