import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockPrisma, mockVerifyRun } = vi.hoisted(() => ({
  mockPrisma: {
    studentProfile: { findUnique: vi.fn(async () => ({ classId: 'class-1' })) },
    virtualSimulationReport: {
      upsert: vi.fn(),
      findUnique: vi.fn(),
    },
    stepSubmissionAttempt: { findUnique: vi.fn() },
    simulationRun: { findMany: vi.fn() },
    evidenceOutbox: { findUnique: vi.fn(), createMany: vi.fn() },
    $transaction: vi.fn(),
  },
  mockVerifyRun: vi.fn(),
}));

vi.mock('@/lib/prisma', () => ({ prisma: mockPrisma }));
vi.mock('../course-evidence-chunks', () => ({
  hasVerifiedVesselEvidence: () => false,
  verifyVesselEvidenceRun: mockVerifyRun,
}));

import { VESSEL_COURSE_VERSION } from '@/resources/simulations/experiments/destroyer-course';
import { saveVesselCourseArtifact } from '../course-artifact-service';
import { enqueueCourseVerification } from '../adapters/course-verification-queue';

const submittedReport = {
  id: 'rep-submitted-1',
  userId: 'owner-1',
  clientRef: '11111111-1111-4111-8111-111111111111',
  experimentKey: 'destroyer',
  experimentVersion: VESSEL_COURSE_VERSION,
  status: 'submitted',
  title: '055型驱逐舰',
  score: 100,
  maxScore: 100,
};

const attemptInput = {
  reportClientRef: submittedReport.clientRef,
  courseKey: 'destroyer' as const,
  courseVersion: VESSEL_COURSE_VERSION,
  attempt: {
    clientRef: '22222222-2222-4222-8222-222222222222',
    stepSequence: 20,
    runRefs: ['33333333-3333-4333-8333-333333333333'],
    modelClientRefs: [],
    comparisonClientRefs: [],
    answers: { summary: 'test' },
    validationFeedback: null,
    outcome: 'submitted' as const,
  },
};

describe('submitted report guard for duplicate step attempts', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrisma.virtualSimulationReport.upsert.mockResolvedValue(submittedReport);
    mockPrisma.virtualSimulationReport.findUnique.mockResolvedValue(submittedReport);
    mockPrisma.stepSubmissionAttempt.findUnique.mockResolvedValue(null);
    mockPrisma.evidenceOutbox.findUnique.mockResolvedValue(null);
  });

  it('rejects saveVesselCourseArtifact before verifying pending runs on an already submitted report', async () => {
    await expect(saveVesselCourseArtifact('owner-1', attemptInput)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('报告已提交复核'),
    });
    expect(mockVerifyRun).not.toHaveBeenCalled();
    expect(mockPrisma.simulationRun.findMany).not.toHaveBeenCalled();
  });

  it('rejects enqueueCourseVerification immediately without writing an EvidenceOutbox row on an already submitted report', async () => {
    await expect(enqueueCourseVerification('owner-1', attemptInput)).rejects.toMatchObject({
      status: 409,
      message: expect.stringContaining('报告已提交复核'),
    });
    expect(mockPrisma.evidenceOutbox.createMany).not.toHaveBeenCalled();
  });
});
