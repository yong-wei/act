import { redirect } from 'next/navigation';
import { Suspense } from 'react';

import { AppShell } from '@/components/platform/app-shell';
import { LearningPathWorkspace } from '@/features/learning-path-v2/components/learning-path-workspace';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function LearningPathPage() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=%2Flearning-path');
  }

  const viewerRole =
    session.user.role === 'ADMIN'
      ? 'admin'
      : session.user.role === 'TEACHER'
        ? 'teacher'
        : 'student';

  return (
    <AppShell
      viewerRole={viewerRole}
      activeHref="/learning-path"
      sidebarMode="collapsible"
      title="学习路径"
      subtitle="以船带学 · 讲义、互动课与 20 步实船融合路线"
      breadcrumbs={[
        { label: '首页', href: '/' },
        { label: '学习路径' },
      ]}
    >
      <Suspense fallback={<div className="h-48 animate-pulse rounded-xl bg-platform-surface" />}>
        <LearningPathWorkspace />
      </Suspense>
    </AppShell>
  );
}
