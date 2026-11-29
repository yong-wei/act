import type { LiveDiagramSpec } from '@/features/interactive/live-diagrams/types';
import { VOL1_AND_2_1_DIAGRAMS } from './vol1-and-2-1';
import { VOL2_DIAGRAMS } from './vol2';
import { VOL3_DIAGRAMS } from './vol3';
import { VOL3B_DIAGRAMS } from './vol3b';
import { VOL3C_DIAGRAMS } from './vol3c';
import { VOL4A_DIAGRAMS } from './vol4a';
import { VOL4B_DIAGRAMS } from './vol4b';
import { VOL4C_DIAGRAMS } from './vol4c';
import { VOL5A_DIAGRAMS } from './vol5a';
import { VOL5B_DIAGRAMS } from './vol5b';

const LIVE_DIAGRAM_REGISTRY: Record<string, LiveDiagramSpec> = {
  ...VOL1_AND_2_1_DIAGRAMS,
  ...VOL2_DIAGRAMS,
  ...VOL3_DIAGRAMS,
  ...VOL3B_DIAGRAMS,
  ...VOL3C_DIAGRAMS,
  ...VOL4A_DIAGRAMS,
  ...VOL4B_DIAGRAMS,
  ...VOL4C_DIAGRAMS,
  ...VOL5A_DIAGRAMS,
  ...VOL5B_DIAGRAMS,
};

export function getLiveDiagramSpec(ref: string): LiveDiagramSpec | null {
  return LIVE_DIAGRAM_REGISTRY[ref] ?? null;
}

export function listAllLiveDiagramRefs(): string[] {
  return Object.keys(LIVE_DIAGRAM_REGISTRY);
}
