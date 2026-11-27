import { InteractiveLearningShell } from '@/features/interactive/interactive-learning-shell';
import { HandoutBookHub } from '@/features/interactive/handout-reader/handout-book-hub';
import { loadInteractiveHandoutBookIndex } from '@/lib/interactive-handout/loader';

export const dynamic = 'force-dynamic';

export default async function InteractiveHandoutsBookPage() {
  const bookIndex = await loadInteractiveHandoutBookIndex();

  return (
    <InteractiveLearningShell
      activeHref="/interactive-learning/handouts"
      title="互动讲义"
      subtitle="Interactive Handouts"
    >
      <HandoutBookHub bookIndex={bookIndex} />
    </InteractiveLearningShell>
  );
}
