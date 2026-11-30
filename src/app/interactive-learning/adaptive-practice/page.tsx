import { redirect } from 'next/navigation';

import { AdaptivePracticeWorkspace } from '@/features/assessment/adaptive-practice-workspace';
import { InteractiveLearningShell } from '@/features/interactive/interactive-learning-shell';
import { getServerAuthSession } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function InteractiveAdaptivePracticePage() {
  const session = await getServerAuthSession();
  if (!session?.user?.id) {
    redirect('/login?callbackUrl=%2Finteractive-learning%2Fadaptive-practice');
  }

  return (
    <InteractiveLearningShell
      activeHref="/interactive-learning/adaptive-practice"
      title="自适应练习"
      subtitle="Adaptive Practice"
    >
      <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
        <AdaptivePracticeWorkspace />
      </div>
    </InteractiveLearningShell>
  );
}
