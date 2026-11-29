// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import type { Session } from 'next-auth';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const testMocks = vi.hoisted(() => ({
  sessionResult: {
    data: null as Session | null,
    status: 'unauthenticated' as 'loading' | 'authenticated' | 'unauthenticated',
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
  fetchCalls: [] as string[],
}));

vi.mock('next-auth/react', () => ({
  useSession: () => testMocks.sessionResult,
}));

vi.mock('@/components/providers/global-ai-provider', () => ({
  useOptionalGlobalAI: () => null,
}));

vi.mock('@/features/simulations/local-evidence-store', () => ({
  readExperimentDraft: testMocks.readExperimentDraft,
  readStepExperimentDraft: testMocks.readStepExperimentDraft,
  saveExperimentDraft: testMocks.saveExperimentDraft,
  listExperimentDrafts: testMocks.listExperimentDrafts,
  listRunEvidence: testMocks.listRunEvidence,
  readRunEvidence: testMocks.readRunEvidence,
  listFrozenStudentModels: testMocks.listFrozenStudentModels,
  saveFrozenStudentModel: testMocks.saveFrozenStudentModel,
  listModelComparisons: testMocks.listModelComparisons,
  saveModelComparison: testMocks.saveModelComparison,
  listLocalStepAttempts: testMocks.listLocalStepAttempts,
  saveLocalStepAttempt: testMocks.saveLocalStepAttempt,
}));

vi.mock('@/features/simulations/course-artifact-upload', () => ({
  fetchCourseSessionRecovery: testMocks.fetchCourseSessionRecovery,
  hydrateRecoveredCourseSession: testMocks.hydrateRecoveredCourseSession,
  hasRecoverableLocalDraft: testMocks.hasRecoverableLocalDraft,
  resumeVesselVerifications: testMocks.resumeVesselVerifications,
  uploadVesselCourseArtifacts: testMocks.uploadVesselCourseArtifacts,
  saveVesselCourseDraftToPlatform: testMocks.saveVesselCourseDraftToPlatform,
  saveVesselCourseReport: testMocks.saveVesselCourseReport,
  triggerCourseReportIlabUpload: testMocks.triggerCourseReportIlabUpload,
}));

vi.mock('@/features/simulations/course-workspace', () => ({
  VesselCourseWorkspace: {
    open: testMocks.workspaceOpen,
  },
}));

vi.mock('@/features/simulations/course-save-admission', () => ({
  hasPendingVesselCourseSave: () => false,
  withVesselCourseSaveAdmission: vi.fn(),
}));

vi.mock('@/features/simulations/course-report', () => ({
  buildVesselCourseReportHtml: () => '<html></html>',
}));

import { describeClientSessionError } from '@/lib/client-session-auth';
import { containerCourseAdapter } from '../experiments/container-course';
import { containerCourseExperiment } from '../experiments/container-experiment';
import {
  useVesselExperiment,
  type VesselExperimentController,
} from '../simulations/use-vessel-experiment';
import type { ContainerCourseSettings } from '../experiments/container-course';

let containerEl: HTMLDivElement | null = null;
let root: Root | null = null;
const controllerRef: { current: VesselExperimentController<ContainerCourseSettings> | null } = {
  current: null,
};

function Harness({
  onController,
}: {
  onController: (controller: VesselExperimentController<ContainerCourseSettings>) => void;
}) {
  const controller = useVesselExperiment<ContainerCourseSettings>(
    containerCourseExperiment,
    '',
    containerCourseAdapter,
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
      await new Promise((resolve) => setTimeout(resolve, 10));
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

beforeEach(() => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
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
  testMocks.fetchCalls = [];
  testMocks.sessionResult.update = vi.fn().mockResolvedValue(null);
  testMocks.readExperimentDraft.mockReset().mockResolvedValue(undefined);
  testMocks.readStepExperimentDraft.mockReset().mockResolvedValue(undefined);
  testMocks.saveExperimentDraft.mockReset().mockResolvedValue(undefined);
  testMocks.listExperimentDrafts.mockReset().mockResolvedValue([]);
  testMocks.listRunEvidence.mockReset().mockResolvedValue([]);
  testMocks.readRunEvidence.mockReset().mockResolvedValue(undefined);
  testMocks.listFrozenStudentModels.mockReset().mockResolvedValue([]);
  testMocks.saveFrozenStudentModel.mockReset().mockResolvedValue(undefined);
  testMocks.listModelComparisons.mockReset().mockResolvedValue([]);
  testMocks.saveModelComparison.mockReset().mockResolvedValue(undefined);
  testMocks.listLocalStepAttempts.mockReset().mockResolvedValue([]);
  testMocks.saveLocalStepAttempt.mockReset().mockResolvedValue(undefined);
  testMocks.fetchCourseSessionRecovery.mockReset();
  testMocks.hydrateRecoveredCourseSession.mockReset().mockResolvedValue({ hydratedCount: 0 });
  testMocks.resumeVesselVerifications.mockReset().mockResolvedValue(undefined);
  testMocks.hasRecoverableLocalDraft.mockReset().mockResolvedValue(false);
  testMocks.workspaceOpen.mockReset().mockImplementation(async (plan) => ({
    plan,
    running: false,
    read: () => ({
      timeS: 0,
      input: { mode: 'speed', targetHeadingDeg: 0 },
      parameters: {},
      parameterHash: 'hash-1',
    }),
    run: () => null,
    pause: vi.fn().mockResolvedValue(undefined),
    dispose: vi.fn().mockResolvedValue(undefined),
  }));

  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input);
    testMocks.fetchCalls.push(url);
    if (url.includes('/api/ilab/vessel/session')) {
      return {
        ok: true,
        status: 200,
        json: async () => ({ connected: false }),
      } as Response;
    }
    return {
      ok: false,
      status: 401,
      json: async () => ({ error: 'unauthorized' }),
    } as Response;
  }));

  containerEl = document.createElement('div');
  document.body.appendChild(containerEl);
  root = createRoot(containerEl);
  controllerRef.current = null;
});

afterEach(async () => {
  if (root) {
    await act(async () => {
      root?.unmount();
    });
    root = null;
  }
  containerEl?.remove();
  containerEl = null;
  vi.unstubAllGlobals();
});

describe('useVesselExperiment 中央会话失效降级与恢复失败暴露', () => {
  it('场景 A：ACT_ACCESS_DENIED 空 user 会话安全降级为本机可启动状态，不请求云端恢复与报告', async () => {
    const deniedSession = {
      expires: '2099-01-01',
      error: 'ACT_ACCESS_DENIED',
    } as unknown as Session;
    testMocks.sessionResult.status = 'authenticated';
    testMocks.sessionResult.data = deniedSession;

    await act(async () => {
      root?.render(<Harness onController={(controller) => { controllerRef.current = controller; }} />);
    });
    await flushEffects();

    expect(testMocks.fetchCourseSessionRecovery).not.toHaveBeenCalled();
    expect(testMocks.fetchCalls.some((url) => url.includes('/api/ilab/experiment-reports'))).toBe(false);
    expect(testMocks.workspaceOpen).toHaveBeenCalledTimes(1);
    expect(controllerRef.current?.course?.ready).toBe(true);
    expect(controllerRef.current?.course?.recoveryFailed).toBe(false);
    expect(controllerRef.current?.course?.canSaveToPlatform).toBe(false);
    expect(controllerRef.current?.signedIn).toBe(false);
    expect(controllerRef.current?.message).toBe(describeClientSessionError(deniedSession));
  });

  it('场景 B：真实已登录用户遇云端恢复返回 authenticated:false 时标记 recoveryFailed 并暴露 danger 提示', async () => {
    testMocks.sessionResult.status = 'authenticated';
    testMocks.sessionResult.data = {
      expires: '2099-01-01',
      user: { id: 'student-u-1', role: 'STUDENT', name: '同学甲' },
    } as Session;
    testMocks.fetchCourseSessionRecovery.mockResolvedValue({
      authenticated: false,
      userId: null,
      recovery: null,
    });

    await act(async () => {
      root?.render(<Harness onController={(controller) => { controllerRef.current = controller; }} />);
    });
    await flushEffects();

    expect(testMocks.fetchCourseSessionRecovery).toHaveBeenCalledTimes(1);
    expect(testMocks.workspaceOpen).not.toHaveBeenCalled();
    expect(controllerRef.current?.course?.recoveryFailed).toBe(true);
    expect(controllerRef.current?.course?.ready).toBe(false);
    expect(controllerRef.current?.feedbackTone).toBe('danger');
    expect(controllerRef.current?.alertMessage).toBe('账号或云端进度暂时无法恢复，请刷新重试。已保存的实验记录将继续保留。');
  });
});
