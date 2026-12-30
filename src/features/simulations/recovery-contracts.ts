import type { VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { LngCourseSettings } from '@/resources/simulations/experiments/lng-course';
import type { FrozenVesselStudentModel, VesselModelComparison } from '@/resources/simulations/experiments/student-analysis';
import type {
  CourseRecoveredRun,
  CourseRunRecovery,
  CourseRunRecoveryHeader,
  VesselEvidenceProgress,
  VesselLocalStepAttempt,
  VesselRunEvidence,
} from './run-evidence';

export type { CourseRecoveredRun, CourseRunRecovery, CourseRunRecoveryHeader };

export interface VesselReportProgressSections {
  problem: string;
  identification: string;
  validation: string;
  comparison: string;
  revision: string;
  conclusion: string;
}

export interface VesselReportProgress {
  id: string;
  clientRef: string;
  status: string;
  revision: number;
  score: number | null;
  maxScore: number;
  teacherFeedback: string | null;
  sections: VesselReportProgressSections;
  hasReportHtml?: boolean;
  reviewProgress?: { earned: number; complete: boolean; finalScore: number | null } | null;
}

export interface VesselExperimentDraft {
  scopeKey: string;
  stepSequence: number;
  activeRunId: string | null;
  prediction: string;
  explanation: string;
  durationS: number;
  checkpoint: string | null;
  runConfiguration: unknown;
  completedSteps: number[];
  updatedAtMs: number;
  answers?: Record<string, string>;
  plannedRunId?: string;
  reportRunIds?: string[];
  reportClientRef?: string;
  originId?: string;
  lngSettings?: LngCourseSettings;
  courseSettings?: Record<string, unknown>;
  designStudentModelId?: string;
  controls?: {
    mode: VesselSessionInput['controlMode'];
    pid: VesselSessionInput['pid'];
    manualRudderDeg: number;
    derivativeFilterTauS: number;
    integralTrackingEnabled: boolean;
    integralTrackingTimeS: number;
    variants: Record<number, string>;
    controllerSourceRunId?: string;
    designStudentModelId?: string;
  };
}

export interface VesselRunSummary extends Pick<
  VesselRunEvidence,
  | 'id'
  | 'scopeKey'
  | 'courseVersion'
  | 'stepSequence'
  | 'createdAtMs'
  | 'stoppedAtMs'
  | 'lastTimeS'
  | 'configuration'
  | 'parameters'
  | 'initialInput'
  | 'stopReason'
  | 'controllerSourceRunId'
  | 'designStudentModelId'
  | 'courseSettings'
  | 'dredgerModeEvents'
> {
  durationS: number;
  sampleCount: number;
  finalInput?: VesselSessionInput;
  uploadedToReportRef?: string;
  remoteOnly?: boolean;
  stopReason: VesselRunEvidence['stopReason'];
}

export interface VesselRunArchive extends VesselRunSummary {
  courseKey: VesselRunEvidence['courseKey'];
  parameterHash: string;
  uploadReceipt?: VesselEvidenceProgress & { reportClientRef: string };
}

export interface CourseSessionRecoveryPayload<Run extends CourseRunRecovery = CourseRecoveredRun> {
  report: VesselReportProgress | null;
  reportClientRef: string | null;
  runs: Run[];
  archivedRuns?: VesselRunArchive[];
  models: FrozenVesselStudentModel[];
  comparisons: VesselModelComparison[];
  attempts: VesselLocalStepAttempt[];
  matchesLocalSave?: boolean;
  ilabRun: {
    originId: string;
    status: number;
    uploadStatus: string;
    retryableUpload: boolean;
    stepDrafts: Record<string, Record<string, string>>;
    draftActiveSeq?: number;
    courseState?: Record<string, unknown>;
    updatedAtMs: number;
  } | null;
}
