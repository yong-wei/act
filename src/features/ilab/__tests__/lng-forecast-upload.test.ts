import { beforeEach, describe, expect, it, vi } from 'vitest';
import { prisma } from '@/lib/prisma';
import { readSimulationTraceChunk, writeSimulationTraceChunk } from '@/lib/data-governance/simulation-trace-cas';
import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { saveVesselCourseArtifact } from '../course-artifact-service';
import { vesselCourseArtifactSchema } from '../course-artifact-contract';

vi.mock('@/lib/prisma', () => ({
  prisma: {
    $transaction: vi.fn(),
    studentProfile: { findUnique: vi.fn() },
    virtualSimulationReport: { upsert: vi.fn(), findUniqueOrThrow: vi.fn(), update: vi.fn() },
    simulationRun: { findMany: vi.fn(), findFirst: vi.fn() },
    studentModelArtifact: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    comparisonArtifact: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn() },
    stepSubmissionAttempt: { findUnique: vi.fn(), findFirst: vi.fn(), findMany: vi.fn(), create: vi.fn() },
  },
}));

vi.mock('@/lib/data-governance/simulation-trace-cas', () => ({
  readSimulationTraceChunk: vi.fn(),
  writeSimulationTraceChunk: vi.fn(),
}));

const casStore = new Map<string, unknown>();

describe('LNG 第7步无物理 run 先上传 forecast 并保存第7步尝试', () => {
  beforeEach(() => {
    vi.resetAllMocks();
    casStore.clear();
    let seq = 0;
    vi.mocked(writeSimulationTraceChunk).mockImplementation(async (data) => {
      const uri = `cas://test/${++seq}`;
      casStore.set(uri, structuredClone(data));
      return { uri, checksum: `chk-${seq}` } as never;
    });
    vi.mocked(readSimulationTraceChunk).mockImplementation(async (uri) => structuredClone(casStore.get(uri)) as never);
    vi.mocked(prisma.studentProfile.findUnique).mockResolvedValue({ classId: null } as never);
    vi.mocked(prisma.virtualSimulationReport.upsert).mockResolvedValue({
      id: 'report-1',
      clientRef: '00000000-0000-4000-8000-000000000901',
      userId: 'stu-1',
      experimentKey: 'lng',
      experimentVersion: VESSEL_COURSE_VERSION,
      status: 'draft',
      title: 'LNG',
      score: 0,
      maxScore: 100,
    } as never);
    vi.mocked(prisma.$transaction).mockImplementation(async (fn) => {
      const tx = {
        $queryRaw: vi.fn().mockResolvedValue([]),
        virtualSimulationReport: {
          findUniqueOrThrow: vi.fn().mockResolvedValue({
            id: 'report-1',
            clientRef: '00000000-0000-4000-8000-000000000901',
            userId: 'stu-1',
            experimentKey: 'lng',
            experimentVersion: VESSEL_COURSE_VERSION,
            status: 'draft',
          }),
        },
        simulationRun: { findFirst: prisma.simulationRun.findFirst, findMany: prisma.simulationRun.findMany },
        studentModelArtifact: { findUnique: prisma.studentModelArtifact.findUnique, findFirst: prisma.studentModelArtifact.findFirst, findMany: prisma.studentModelArtifact.findMany },
        comparisonArtifact: { findUnique: prisma.comparisonArtifact.findUnique, findMany: prisma.comparisonArtifact.findMany, create: prisma.comparisonArtifact.create },
        stepSubmissionAttempt: { findUnique: prisma.stepSubmissionAttempt.findUnique, findFirst: prisma.stepSubmissionAttempt.findFirst, create: prisma.stepSubmissionAttempt.create },
      };
      return fn(tx as never);
    });
  });

  it('允许在 SimulationRun 尚不存在时保存 forecast 对照，但仍拦截不存在物理运行的 validation 对照', async () => {
    const modelRef = '00000000-0000-4000-8000-000000000101';
    const futureRunRef = '00000000-0000-4000-8000-000000000401';
    const cmpRef = '00000000-0000-4000-8000-000000000301';

    vi.mocked(prisma.simulationRun.findFirst).mockResolvedValue(null);
    vi.mocked(prisma.comparisonArtifact.findUnique).mockResolvedValue(null);
    vi.mocked(prisma.studentModelArtifact.findFirst).mockResolvedValue({
      id: 'db-model-1',
      clientRef: modelRef,
      userId: 'stu-1',
      experimentKey: 'lng:00000000-0000-4000-8000-000000000901',
      structure: { kind: 'fopdt', k: 0.05, t_s: 100, delay_s: 2 },
      ioContract: { inputChannel: 'ShaftReference0', outputChannel: 'SpeedLog', inputUnit: 'r/min', outputUnit: 'm/s' },
      trainingRuns: [{ runRef: '00000000-0000-4000-8000-000000000201', startS: 10, endS: 580 }],
    } as never);
    vi.mocked(prisma.comparisonArtifact.create).mockResolvedValue({ id: 'db-cmp-1' } as never);

    const baseComparison = {
      clientRef: cmpRef,
      modelClientRef: modelRef,
      actuatorModelClientRef: null,
      runRef: futureRunRef,
      mode: 'independent_closed_loop' as const,
      startS: 0,
      endS: 1200,
      stepSequence: 7,
      timeS: [0, 600, 1200],
      actual: [],
      predicted: [4, 2, 0.1],
      measuredInput: [],
      predictedInput: [50, 10, 0],
      predictedBowClearanceM: [1500, 600, 40],
      metrics: {},
      outputUnit: 'm/s',
      outputChannel: 'SpeedLog',
      controllerInput: {
        controlMode: 'pd',
        pid: { kp: 1.5, ki: 0, kd: 20 },
        targetHeadingDeg: 0,
        feedback: 'measurement',
        longitudinal: {
          localModel: { structure: { kind: 'fopdt', k: 0.05, t_s: 100, delay_s: 2 }, speedMps: 4, shaftReferenceRpm: 50 },
          referenceMps: 4,
          kpMultiplier: 1,
          tiMultiplier: 1,
          antiWindup: true,
          smithEnabled: false,
          filterTauS: 0.2,
          additionalCommandDelayS: 0,
        },
        actuators: { shafts: [], surfaces: [] },
      },
      createdAtMs: 2000,
    };

    const res = await saveVesselCourseArtifact(
      'stu-1',
      vesselCourseArtifactSchema.parse({
        reportClientRef: '00000000-0000-4000-8000-000000000901',
        courseKey: 'lng',
        courseVersion: VESSEL_COURSE_VERSION,
        comparison: { ...baseComparison, purpose: 'forecast' },
      }),
    );
    expect(res).toEqual({ kind: 'comparison', id: 'db-cmp-1' });
    expect(vi.mocked(prisma.comparisonArtifact.create)).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          stepKey: 'lng-step-7',
          physicalRunRef: futureRunRef,
        }),
      }),
    );

    await expect(
      saveVesselCourseArtifact(
        'stu-1',
        vesselCourseArtifactSchema.parse({
          reportClientRef: '00000000-0000-4000-8000-000000000901',
          courseKey: 'lng',
          courseVersion: VESSEL_COURSE_VERSION,
          comparison: {
            ...baseComparison,
            clientRef: '00000000-0000-4000-8000-000000000302',
            purpose: 'validation',
            actual: [4, 2, 0.2],
          },
        }),
      ),
    ).rejects.toThrow('引用的运行记录不属于本次实验');
  });
});
