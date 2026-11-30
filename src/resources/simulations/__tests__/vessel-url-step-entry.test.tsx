// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const entryMocks = vi.hoisted(() => ({
  sessionResult: {
    data: {
      user: { id: 'admin-user-1', name: '管理员', role: 'ADMIN' },
      expires: '2099-01-01T00:00:00.000Z',
    } as Session,
    status: 'authenticated' as 'loading' | 'authenticated' | 'unauthenticated',
    update: vi.fn().mockResolvedValue(null),
  },
  readExperimentDraft: vi.fn(),
  readStepExperimentDraft: vi.fn(),
  saveExperimentDraft: vi.fn(),
  listExperimentDrafts: vi.fn(),
  listRunEvidence: vi.fn(),
  readRunEvidence: vi.fn(),
  listFrozenStudentModels: vi.fn(),
  saveFrozenStudentModel: vi.fn(),
  listModelComparisons: vi.fn(),
  saveModelComparison: vi.fn(),
  listLocalStepAttempts: vi.fn(),
  saveLocalStepAttempt: vi.fn(),
  fetchCourseSessionRecovery: vi.fn(),
  hydrateRecoveredCourseSession: vi.fn(),
  resumeVesselVerifications: vi.fn(),
  hasRecoverableLocalDraft: vi.fn(),
  uploadVesselCourseArtifacts: vi.fn(),
  saveVesselCourseDraftToPlatform: vi.fn(),
  saveVesselCourseReport: vi.fn(),
  triggerCourseReportIlabUpload: vi.fn(),
  workspaceOpen: vi.fn(),
}));

vi.mock('next-auth/react', () => ({
  useSession: () => entryMocks.sessionResult,
}));

vi.mock('next/navigation', () => ({
  useSearchParams: () =>
    new URLSearchParams(typeof window !== 'undefined' ? window.location.search : ''),
}));

vi.mock('@/components/providers/global-ai-provider', () => ({
  useOptionalGlobalAI: () => null,
}));

vi.mock('@/features/simulations/local-evidence-store', () => ({
  readExperimentDraft: entryMocks.readExperimentDraft,
  readStepExperimentDraft: entryMocks.readStepExperimentDraft,
  saveExperimentDraft: entryMocks.saveExperimentDraft,
  listExperimentDrafts: entryMocks.listExperimentDrafts,
  listRunEvidence: entryMocks.listRunEvidence,
  readRunEvidence: entryMocks.readRunEvidence,
  listFrozenStudentModels: entryMocks.listFrozenStudentModels,
  saveFrozenStudentModel: entryMocks.saveFrozenStudentModel,
  listModelComparisons: entryMocks.listModelComparisons,
  saveModelComparison: entryMocks.saveModelComparison,
  listLocalStepAttempts: entryMocks.listLocalStepAttempts,
  saveLocalStepAttempt: entryMocks.saveLocalStepAttempt,
}));

vi.mock('@/features/simulations/course-artifact-upload', () => ({
  fetchCourseSessionRecovery: entryMocks.fetchCourseSessionRecovery,
  hydrateRecoveredCourseSession: entryMocks.hydrateRecoveredCourseSession,
  hasRecoverableLocalDraft: entryMocks.hasRecoverableLocalDraft,
  resumeVesselVerifications: entryMocks.resumeVesselVerifications,
  uploadVesselCourseArtifacts: entryMocks.uploadVesselCourseArtifacts,
  saveVesselCourseDraftToPlatform: entryMocks.saveVesselCourseDraftToPlatform,
  saveVesselCourseReport: entryMocks.saveVesselCourseReport,
  triggerCourseReportIlabUpload: entryMocks.triggerCourseReportIlabUpload,
}));

vi.mock('@/features/simulations/course-workspace', () => ({
  VesselCourseWorkspace: {
    open: entryMocks.workspaceOpen,
  },
}));

vi.mock('@/features/simulations/course-save-admission', () => ({
  hasPendingVesselCourseSave: () => false,
  withVesselCourseSaveAdmission: vi.fn(),
}));

vi.mock('@/features/simulations/course-report', () => ({
  buildVesselCourseReportHtml: () => '<html></html>',
}));

import { destroyerCourseAdapter, type DestroyerCourseSettings } from '../experiments/destroyer-course-adapter';
import { destroyerCourseExperiment } from '../experiments/destroyer-experiment';
import {
  readUrlStepParam,
  useVesselExperiment,
  type VesselExperimentController,
} from '../simulations/use-vessel-experiment';

let containerEl: HTMLDivElement | null = null;
let root: Root | null = null;
const controllerRef: { current: VesselExperimentController<DestroyerCourseSettings> | null } = {
  current: null,
};

function EntryHarness({
  onController,
}: {
  onController: (controller: VesselExperimentController<DestroyerCourseSettings>) => void;
}) {
  const controller = useVesselExperiment<DestroyerCourseSettings>(
    destroyerCourseExperiment,
    '',
    destroyerCourseAdapter,
  );
  React.useEffect(() => {
    onController(controller);
  }, [controller, onController]);
  return null;
}

async function flushEffects(rounds = 8) {
  for (let i = 0; i < rounds; i += 1) {
    await act(async () => {
      await Promise.resolve();
      await new Promise((resolve) => window.setTimeout(resolve, 10));
    });
  }
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear: () => store.clear(),
    getItem: (key: string) => store.get(key) ?? null,
    key: (index: number) => [...store.keys()][index] ?? null,
    removeItem: (key: string) => {
      store.delete(key);
    },
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
  };
}

describe('useVesselExperiment URL ?step= 精确入场定位', () => {
  beforeEach(() => {
    (globalThis as Record<string, unknown>).IS_REACT_ACT_ENVIRONMENT = true;
    Object.defineProperty(window, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
    Object.defineProperty(window, 'sessionStorage', {
      value: createMemoryStorage(),
      configurable: true,
      writable: true,
    });
    window.history.replaceState(null, '', '/simulations/destroyer?step=1&pathId=lp1&pathNodeId=sim%3Adestroyer%3Astep-01');
    controllerRef.current = null;

    entryMocks.saveExperimentDraft.mockResolvedValue(undefined);
    entryMocks.listExperimentDrafts.mockResolvedValue([]);
    entryMocks.listRunEvidence.mockResolvedValue([]);
    entryMocks.readRunEvidence.mockResolvedValue(undefined);
    entryMocks.listFrozenStudentModels.mockResolvedValue([]);
    entryMocks.saveFrozenStudentModel.mockResolvedValue(undefined);
    entryMocks.listModelComparisons.mockResolvedValue([]);
    entryMocks.saveModelComparison.mockResolvedValue(undefined);
    entryMocks.listLocalStepAttempts.mockResolvedValue([]);
    entryMocks.saveLocalStepAttempt.mockResolvedValue(undefined);
    entryMocks.hasRecoverableLocalDraft.mockResolvedValue(true);
    entryMocks.hydrateRecoveredCourseSession.mockResolvedValue({ hydratedCount: 0 });
    entryMocks.resumeVesselVerifications.mockResolvedValue(undefined);

    entryMocks.readExperimentDraft.mockResolvedValue({
      scopeKey: 'account:admin-user-1:destroyer-course:seven-vessel-2026.11.14',
      stepSequence: 2,
      activeRunId: null,
      prediction: 'Step 2 stale prediction',
      explanation: 'Step 2 stale explanation',
      durationS: 60,
      checkpoint: null,
      runConfiguration: null,
      completedSteps: [1],
      updatedAtMs: Date.now(),
      answers: { prediction: 'Step 2 stale answer', manualRudderDeg: '20' },
      reportClientRef: 'ref-step-entry-test',
      originId: 'dds_step2_draft',
      plannedRunId: 'plan-step-2',
      designStudentModelId: 'model-from-step-2',
      reportRunIds: ['run-1'],
    });

    entryMocks.readStepExperimentDraft.mockImplementation(async (_scope: string, seq: number) => {
      if (seq === 1) {
        return {
          scopeKey: 'account:admin-user-1:destroyer-course:seven-vessel-2026.11.14',
          stepSequence: 1,
          activeRunId: null,
          prediction: 'Step 1 own prediction',
          explanation: '',
          durationS: 60,
          checkpoint: null,
          runConfiguration: null,
          completedSteps: [],
          updatedAtMs: Date.now(),
          answers: { prediction: 'Step 1 own answer' },
          reportClientRef: 'ref-step-entry-test',
          originId: 'dds_step2_draft',
          plannedRunId: 'plan-step-1',
          designStudentModelId: '',
          reportRunIds: ['run-1'],
        };
      }
      return undefined;
    });

    entryMocks.fetchCourseSessionRecovery.mockResolvedValue({
      authenticated: true,
      userId: 'admin-user-1',
      recovery: {
        report: null,
        reportClientRef: 'ref-step-entry-test',
        runs: [],
        models: [],
        comparisons: [],
        attempts: [],
        ilabRun: {
          originId: 'dds_step2_draft',
          status: 2,
          uploadStatus: 'local-only',
          retryableUpload: false,
          stepDrafts: {
            '1': { prediction: 'Step 1 cloud answer' },
            '2': { prediction: 'Step 2 cloud answer' },
          },
          draftActiveSeq: 2,
          courseState: { reportClientRef: 'ref-step-entry-test' },
          updatedAtMs: Date.now(),
        },
      },
    });

    entryMocks.workspaceOpen.mockImplementation(async (plan: { stepSequence: number; courseSettings?: Record<string, unknown> }) => ({
      plan: { ...plan, configuration: {} },
      initialInput: {},
      read: () => ({ timeS: 0, parameters: {}, dredger: null }),
      run: () => null,
      pause: vi.fn().mockResolvedValue(undefined),
      dispose: vi.fn().mockResolvedValue(undefined),
      previewInput: () => ({}),
    }));

    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input);
        if (url === '/api/ilab/destroyer/session') {
          return new Response(
            JSON.stringify({
              connected: true,
              userId: 'admin-user-1',
              originId: 'dds_step2_draft',
              experimentVersion: 'seven-vessel-2026.11.14',
              uploadMode: 'local-only',
              status: 2,
              currentSeq: 2,
              draftActiveSeq: 2,
              stepDrafts: {
                '1': { prediction: 'Step 1 own answer' },
                '2': { prediction: 'Step 2 stale answer' },
              },
              steps: [],
            }),
            { status: 200, headers: { 'content-type': 'application/json' } },
          );
        }
        return new Response(JSON.stringify({ reports: [] }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        });
      }),
    );
  });

  afterEach(async () => {
    await act(async () => {
      root?.unmount();
    });
    containerEl?.remove();
    root = null;
    containerEl = null;
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('readUrlStepParam 正确解析有效步号并忽略越界或非整数参数', () => {
    expect(readUrlStepParam('?step=1&pathId=abc', 20)).toBe(1);
    expect(readUrlStepParam('?step=20', 20)).toBe(20);
    expect(readUrlStepParam('?step=0', 20)).toBeNull();
    expect(readUrlStepParam('?step=21', 20)).toBeNull();
    expect(readUrlStepParam('?step=1.5', 20)).toBeNull();
    expect(readUrlStepParam('?step=abc', 20)).toBeNull();
    expect(readUrlStepParam('', 20)).toBeNull();
  });

  it('当云端与本地草稿停留在 Step 2 时，带 ?step=1 进入 055 仍准确激活 Step 1 且不串入 Step 2 作答', async () => {
    containerEl = document.createElement('div');
    document.body.appendChild(containerEl);
    root = createRoot(containerEl);

    await act(async () => {
      root!.render(
        <EntryHarness
          onController={(ctrl) => {
            controllerRef.current = ctrl;
          }}
        />,
      );
    });
    await flushEffects();

    expect(entryMocks.readStepExperimentDraft).toHaveBeenCalledWith(
      'account:admin-user-1:destroyer-course:seven-vessel-2026.11.14',
      1,
    );
    expect(entryMocks.workspaceOpen).toHaveBeenCalledWith(
      expect.objectContaining({
        courseKey: 'destroyer',
        stepSequence: 1,
      }),
      undefined,
    );
    expect(controllerRef.current?.activeSeq).toBe(1);
    expect(controllerRef.current?.viewSeq).toBe(1);
    expect(controllerRef.current?.step.seq).toBe(1);
    expect(controllerRef.current?.readings.prediction).toBe('Step 1 own answer');
    expect(controllerRef.current?.course?.designModelId).toBe('');
  });
});
