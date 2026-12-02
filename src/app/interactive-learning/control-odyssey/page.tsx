'use client';

/**
 * Control Odyssey 游戏独立入口页面
 */

import { Suspense } from 'react';
import dynamic from 'next/dynamic';

import { AppShell } from '@/components/platform/app-shell';
import { OdysseyArenaBridgeShell } from '@/features/arena/odyssey/odyssey-arena-bridge-shell';
import { JourneyCompanionBar } from '@/features/learning-path-v2/components/journey-companion-bar';

const ControlOdysseyGame = dynamic(
  () => import('@/resources/interactive-learning/control-odyssey').then((mod) => mod.ControlOdysseyGame),
  {
    ssr: false,
    loading: () => (
      <div className="flex min-h-[70vh] items-center justify-center bg-platform-canvas text-foreground">
        <div className="text-center">
          <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-b-2 border-t-2 border-primary" />
          <p className="text-sm text-subtle">初始化控制系统...</p>
        </div>
      </div>
    ),
  },
);

export default function ControlOdysseyPage() {
  return (
    <AppShell
      viewerRole="student"
      title="控制奥德赛"
      subtitle="闭环控制系统闯关实验"
      activeHref="/interactive-learning/control-odyssey"
      sidebarMode="collapsible"
      journeyControl={<JourneyCompanionBar />}
      breadcrumbs={[
        { label: '首页', href: '/' },
        { label: '互动学习', href: '/interactive-learning' },
        { label: '控制奥德赛' },
      ]}
      className="bg-platform-canvas"
    >
      <div
        className="min-h-[80vh] bg-platform-canvas text-foreground"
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
          <div className="flex w-full items-center justify-center">
            <ControlOdysseyGame
              initialLevelId="level-1"
              showEducation={true}
            />
          </div>
        </Suspense>
        <div className="sr-only" data-task-workspace-zone="floating-dock-safe-area">
          全局浮动控件避让主画布、控制工具条与关卡通关操作区。
        </div>
      </div>
    </AppShell>
  );
}
