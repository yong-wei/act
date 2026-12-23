import type { ReactNode } from 'react';
import { SimulationEntryQueueProvider } from './_components/entry-queue-context';

export const dynamic = 'force-dynamic';

export default function SimulationsLayout({ children }: { children: ReactNode }) {
  return (
    <SimulationEntryQueueProvider enabled={process.env.SIMULATION_ENTRY_QUEUE === '1'}>
      {children}
    </SimulationEntryQueueProvider>
  );
}
