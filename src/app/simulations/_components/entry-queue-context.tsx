'use client';

import { createContext, useContext, type ReactNode } from 'react';

// Fail closed: default to true when rendered outside the dynamic /simulations layout.
const SimulationEntryQueueContext = createContext<boolean>(true);

export function SimulationEntryQueueProvider({
  enabled,
  children,
}: {
  enabled: boolean;
  children: ReactNode;
}) {
  return (
    <SimulationEntryQueueContext.Provider value={enabled}>
      {children}
    </SimulationEntryQueueContext.Provider>
  );
}

export function useSimulationEntryQueueEnabled(): boolean {
  return useContext(SimulationEntryQueueContext);
}
