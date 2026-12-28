'use client';

/**
 * Control Odyssey 游戏独立入口页面
 */

import { Suspense } from 'react';
import dynamic from 'next/dynamic';
import { useSearchParams } from 'next/navigation';

import { AppShell } from '@/components/platform/app-shell';
import { OdysseyArenaBridgeShell } from '@/features/arena/odyssey/odyssey-arena-bridge-shell';
import { useArenaPathSubmissionCompletion } from '@/features/arena/arena-path-journey-control';
import { JourneyCompanionBar } from '@/features/learning-path-v2/components/journey-companion-bar';

const ControlOdysseyGame = dynamic(
  () => import('@/resources/interactive-learning/control-odyssey').then((mod) => mod.ControlOdysseyGame),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70vh] items-center justify-center bg-platform-canvas text-foreground">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-primary" />
          <p className="text-sm text-subtle">初始化深海控制系统...</p>
        </div>
      </div>
    ),
  },
);

function ControlOdysseyLaunch() {
  const searchParams = useSearchParams();
  const arenaTaskId = searchParams.get('arenaTask')?.trim() || undefined;
  const publicationId = searchParams.get('publicationId')?.trim() || undefined;
  const completeArenaPath = useArenaPathSubmissionCompletion(arenaTaskId ?? '');

  return (
    <div className="flex min-h-0 w-full flex-1 flex-col">
      <ControlOdysseyGame
        initialLevelId="level-1"
        showEducation={true}
        arenaTaskId={arenaTaskId}
        publicationId={publicationId}
        searchParams={searchParams}
        completeArenaPath={arenaTaskId ? completeArenaPath : undefined}
      />
    </div>
  );
}

export default function ControlOdysseyPage() {
  return (
    <AppShell
      viewerRole="student"
      title="控制奥德赛"
      subtitle="深海潜航闭环控制系统闯关实验"
      activeHref="/interactive-learning/control-odyssey"
      sidebarMode="collapsible"
      fillViewport={true}
      journeyControl={<JourneyCompanionBar />}
      breadcrumbs={[
        { label: '首页', href: '/' },
        { label: '互动学习', href: '/interactive-learning' },
        { label: '控制奥德赛' },
      ]}
      className="bg-platform-canvas"
    >
      <div
        className="flex min-h-0 flex-1 flex-col bg-platform-canvas text-foreground"
        data-task-workspace-archetype="immersive-scene"
        data-launch-provenance="standalone"
      >
        <Suspense
          fallback={
            <div className="flex min-h-[70vh] items-center justify-center bg-platform-canvas text-sm text-subtle">
              正在准备控制奥德赛会话…
            </div>
          }
        >
          <OdysseyArenaBridgeShell />
          <ControlOdysseyLaunch />
        </Suspense>
        <div className="sr-only" data-task-workspace-zone="floating-dock-safe-area">
          全局浮动控件避让主画布、控制工具条与关卡通关操作区。
        </div>
      </div>
    </AppShell>
  );
}
