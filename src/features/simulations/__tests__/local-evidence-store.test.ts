import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  __resetLocalEvidenceStoreForTest,
  isLocalEvidenceDegraded,
  listFrozenStudentModels,
  listRunEvidence,
  readExperimentDraft,
  readRunEvidence,
  saveExperimentDraft,
  saveFrozenStudentModel,
  saveRunEvidence,
  subscribeLocalEvidenceDegraded,
} from '../local-evidence-store';
import type { VesselRunEvidence } from '../run-evidence';
import type { FrozenVesselStudentModel } from '@/resources/simulations/experiments/student-analysis';

function makeRun(id: string, scopeKey = 'destroyer:user-1'): VesselRunEvidence {
  return {
    id,
    scopeKey,
    courseKey: 'destroyer',
    courseVersion: 'course-v1',
    stepSequence: 1,
    createdAtMs: 1_000,
    stoppedAtMs: 2_000,
    lastTimeS: 60,
    stopReason: 'duration',
    failure: null,
    durationS: 60,
    parameterHash: 'hash-1',
    checkpoint: 'cp-1',
    configuration: { initialWaterSpeedMps: 8, environment: 'P0', noiseLevel: 'N0', seed: 1 } as never,
    parameters: {} as never,
    initialInput: {
      controlMode: 'manual',
      pid: { kp: 0, ki: 0, kd: 0 },
      targetHeadingDeg: 0,
      feedback: 'measurement',
      actuators: { shafts: [], surfaces: [] },
    },
    trace: [],
    nativeSensorSamples: [],
    changes: [],
  };
}

describe('local-evidence-store self-healing & memory fallback', () => {
  beforeEach(() => {
    __resetLocalEvidenceStoreForTest();
    vi.restoreAllMocks();
  });

  it('reconnects and retries once when IndexedDB throws InvalidStateError (connection closing)', async () => {
    let openCount = 0;
    let draftStore: Record<string, unknown> = {};
    let throwClosingOnce = true;

    const makeDb = () => ({
      objectStoreNames: { contains: () => true },
      onversionchange: null,
      onclose: null,
      close: vi.fn(),
      transaction: () => {
        if (throwClosingOnce) {
          throwClosingOnce = false;
          const err = new Error('Failed to execute \'transaction\' on \'IDBDatabase\': The database connection is closing.');
          err.name = 'InvalidStateError';
          throw err;
        }
        return {
          objectStore: (name: string) => ({
            put: (val: { scopeKey: string }) => {
              if (name === 'drafts') draftStore[val.scopeKey] = val;
            },
            get: (key: string) => {
              const req: { result?: unknown; onsuccess: (() => void) | null; onerror: (() => void) | null } = {
                result: name === 'drafts' ? draftStore[key] : undefined,
                onsuccess: null,
                onerror: null,
              };
              queueMicrotask(() => req.onsuccess?.());
              return req;
            },
          }),
          oncomplete: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onabort: null as (() => void) | null,
          get completeTrigger() {
            return undefined;
          },
        };
      },
    });

    vi.stubGlobal('indexedDB', {
      open: () => {
        openCount += 1;
        const db = makeDb();
        const origTx = db.transaction;
        db.transaction = () => {
          const tx = origTx() as ReturnType<typeof origTx> & {
            oncomplete: (() => void) | null;
          };
          queueMicrotask(() => tx.oncomplete?.());
          return tx;
        };
        const req = {
          result: db,
          onupgradeneeded: null as (() => void) | null,
          onsuccess: null as (() => void) | null,
          onerror: null as (() => void) | null,
          onblocked: null as (() => void) | null,
        };
        queueMicrotask(() => req.onsuccess?.());
        return req;
      },
    });

    await saveExperimentDraft({
      scopeKey: 'cruise:user-1',
      stepSequence: 1,
      activeRunId: null,
      prediction: 'p',
      explanation: 'e',
      durationS: 0,
      checkpoint: null,
      runConfiguration: null,
      completedSteps: [],
      updatedAtMs: 123,
    });
    const loaded = await readExperimentDraft('cruise:user-1');

    expect(openCount).toBe(2);
    expect(isLocalEvidenceDegraded()).toBe(false);
    expect(loaded?.prediction).toBe('p');
  });

  it('degrades to in-memory session storage and notifies listeners when IndexedDB stays unavailable', async () => {
    vi.stubGlobal('indexedDB', {
      open: () => {
        const err = new Error('The database connection is closing.');
        err.name = 'InvalidStateError';
        throw err;
      },
    });

    const listener = vi.fn();
    const unsubscribe = subscribeLocalEvidenceDegraded(listener);

    const rev = await saveRunEvidence(makeRun('run-mem-1'), 0);
    expect(rev).toBe(1);
    expect(isLocalEvidenceDegraded()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    const loadedRun = await readRunEvidence('run-mem-1');
    expect(loadedRun?.id).toBe('run-mem-1');
    const runs = await listRunEvidence('destroyer:user-1');
    expect(runs.map((r) => r.id)).toEqual(['run-mem-1']);

    await saveFrozenStudentModel({
      id: 'model-mem-1',
      scopeKey: 'destroyer:user-1',
      courseVersion: 'course-v1',
      channel: 'rudder-to-yaw',
      label: 'mem model',
      createdAtMs: 2_000,
      payload: {} as FrozenVesselStudentModel['payload'],
    });
    const models = await listFrozenStudentModels('destroyer:user-1');
    expect(models.map((m) => m.id)).toEqual(['model-mem-1']);

    unsubscribe();
  });
});
