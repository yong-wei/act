export type IlabSyncStageOrderKey = 'none' | 'partial' | 'provisional' | 'finalized';

export type IlabUploadMode = 'local-only' | 'dev-bypass' | 'ilab-remote';

export type AuthoritativeIlabSyncStage =
  | 'not-uploaded'
  | 'partial'
  | 'provisional'
  | 'provisional-score-only'
  | 'provisional-cap-reached'
  | 'finalized-pending-sync'
  | 'finalized'
  | 'local-only'
  | 'dev-bypass'
  | 'failed'
  | 'unknown';

export interface AuthoritativeIlabSyncState {
  uploadMode: IlabUploadMode;
  syncStage: AuthoritativeIlabSyncStage;
  stageRank: 0 | 1 | 2 | 3;
  finalizedReportRevision: number | null;
  finalizedSyncPending: boolean;
  retryableUpload: boolean;
  recoverableOnTicketReentry: boolean;
  isFullySynced: boolean;
  effectivePlatformScore: number | null;
  externalSyncedScore: number | null;
  learnerStatusLabel: string;
  konlingStatusDescription: string;
}

export interface IlabSyncRunInput {
  appId?: string | null;
  accessToken?: string | null;
  status?: number | null;
  score?: number | null;
  uploadStatus?: string | null;
  uploadResult?: unknown;
  attachmentResult?: unknown;
  reportHtml?: string | null;
}

export interface IlabSyncReportInput {
  status?: string | null;
  revision?: number | null;
  score?: number | null;
  finalizedAt?: Date | string | null;
}

interface ParsedUploadMeta {
  stage: unknown;
  finalizedReportRevision: number | null;
  finalizedScoreSyncedRevision: number | null;
  finalizedSyncPending: boolean;
  finalizedTargetScore: number | null;
}

export function getIlabSyncStageRank(stage: unknown): 0 | 1 | 2 | 3 {
  if (stage === 'partial') return 1;
  if (stage === 'provisional') return 2;
  if (stage === 'finalized') return 3;
  return 0;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function finiteNumberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function parseUploadMeta(uploadResult: unknown): ParsedUploadMeta {
  const record = asRecord(uploadResult);
  if (!record) {
    return {
      stage: undefined,
      finalizedReportRevision: null,
      finalizedScoreSyncedRevision: null,
      finalizedSyncPending: false,
      finalizedTargetScore: null,
    };
  }
  return {
    stage: record.stage,
    finalizedReportRevision: finiteNumberOrNull(record.finalizedReportRevision),
    finalizedScoreSyncedRevision: finiteNumberOrNull(record.finalizedScoreSyncedRevision),
    finalizedSyncPending: record.finalizedSyncPending === true,
    finalizedTargetScore: finiteNumberOrNull(record.finalizedTargetScore),
  };
}

function isCapReached(attachmentResult: unknown): boolean {
  const record = asRecord(attachmentResult);
  if (!record) return false;
  if (record.capReached === true) return true;
  if (record.code === 6) {
    const text = String(record.msg ?? record.message ?? record.error ?? '');
    return /实验报告数量已达上限/.test(text);
  }
  return false;
}

function resolveUploadModeInternal(run: IlabSyncRunInput): IlabUploadMode {
  if (run.accessToken === 'dev-bypass-token' || run.appId === 'dev') {
    return 'dev-bypass';
  }
  if (run.appId === 'platform' && !run.accessToken) {
    return 'local-only';
  }
  if (run.appId != null && run.appId !== '' && run.appId !== 'platform') {
    return 'ilab-remote';
  }
  if (run.uploadStatus === 'local-only') {
    return 'local-only';
  }
  if (run.uploadStatus === 'skipped') {
    return 'dev-bypass';
  }
  return 'ilab-remote';
}

function inferStageRankFromStatus(run: IlabSyncRunInput, metaStageRank: 0 | 1 | 2 | 3): 0 | 1 | 2 | 3 {
  let inferred: 0 | 1 | 2 | 3 = 0;
  if (run.uploadStatus === 'uploaded' || run.uploadStatus === 'score-uploaded') {
    inferred = run.status === 2 ? 1 : 2;
  } else if (run.uploadStatus === 'partial-uploaded') {
    inferred = 1;
  }
  return Math.max(metaStageRank, inferred) as 0 | 1 | 2 | 3;
}

export function resolveAuthoritativeIlabSyncState(
  run: IlabSyncRunInput | null | undefined,
  report?: IlabSyncReportInput | null,
): AuthoritativeIlabSyncState {
  const reportScore = finiteNumberOrNull(report?.score);
  const reportRevision = finiteNumberOrNull(report?.revision);

  if (!run) {
    return {
      uploadMode: 'ilab-remote',
      syncStage: 'unknown',
      stageRank: 0,
      finalizedReportRevision: reportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: false,
      isFullySynced: false,
      effectivePlatformScore: reportScore,
      externalSyncedScore: null,
      learnerStatusLabel: '尚未连接实验回传记录',
      konlingStatusDescription: '本轮回传状态尚未确认。',
    };
  }

  const uploadMode = resolveUploadModeInternal(run);
  const meta = parseUploadMeta(run.uploadResult);
  const metaStageRank = getIlabSyncStageRank(meta.stage);
  const runScore = finiteNumberOrNull(run.score);
  const finalizedReportRevision = reportRevision ?? meta.finalizedReportRevision;
  const effectivePlatformScore = reportScore ?? meta.finalizedTargetScore ?? runScore;
  const externalSyncedScore =
    uploadMode === 'ilab-remote'
    && (run.uploadStatus === 'uploaded' || run.uploadStatus === 'score-uploaded' || run.uploadStatus === 'partial-uploaded')
      ? runScore
      : null;

  if (uploadMode === 'local-only') {
    return {
      uploadMode,
      syncStage: 'local-only',
      stageRank: metaStageRank,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: run.status === 2,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore: null,
      learnerStatusLabel: '仅保存在本平台',
      konlingStatusDescription: '本轮结果保存在平台内。',
    };
  }

  if (uploadMode === 'dev-bypass') {
    return {
      uploadMode,
      syncStage: 'dev-bypass',
      stageRank: metaStageRank,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: run.status === 2,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore: null,
      learnerStatusLabel: '联调模式（未向实验空间回传）',
      konlingStatusDescription: '本轮采用演示回传。',
    };
  }

  const isFinalizedReport = report?.status === 'finalized' && Boolean(report?.finalizedAt);
  const capReached = isCapReached(run.attachmentResult);
  const stageRank = inferStageRankFromStatus(run, metaStageRank);

  const revisionAndScoreAligned =
    meta.finalizedReportRevision !== null && reportRevision !== null
      ? meta.finalizedReportRevision === reportRevision
      : reportScore !== null && runScore !== null
        ? runScore === reportScore
        : true;

  const isUploadedAndFinalizedAligned =
    run.uploadStatus === 'uploaded'
    && meta.stage === 'finalized'
    && !meta.finalizedSyncPending
    && revisionAndScoreAligned;

  if (isFinalizedReport) {
    if (isUploadedAndFinalizedAligned) {
      return {
        uploadMode,
        syncStage: 'finalized',
        stageRank: 3,
        finalizedReportRevision,
        finalizedSyncPending: false,
        retryableUpload: false,
        recoverableOnTicketReentry: false,
        isFullySynced: true,
        effectivePlatformScore,
        externalSyncedScore,
        learnerStatusLabel: '终审成绩与报告已同步至实验空间',
        konlingStatusDescription: '成绩回传已确认，报告附件回传已确认，教师终审结果已同步至实验空间。',
      };
    }

    const learnerStatusLabel =
      run.uploadStatus === 'score-uploaded'
        ? '终审成绩已回传，报告附件待补传'
        : run.uploadStatus === 'uploaded'
          ? '平台终审已生效，实验空间待补同步（可重试）'
          : '平台终审已生效，实验空间待同步（可重试）';

    const konlingStatusDescription =
      run.uploadStatus === 'score-uploaded'
        ? '成绩回传已确认，报告附件回传尚未确认完成，本轮教师终审结果待补同步，可继续补传。'
        : run.uploadStatus === 'uploaded'
          ? '本平台教师终审已生效，实验空间终审成绩与报告待补同步（此前初评已回传，可继续补传）。'
          : run.uploadStatus === 'failed'
            ? '本平台教师终审已生效，成绩回传尚未确认成功，报告附件回传尚未确认完成，可重试。'
            : '本平台教师终审已生效，实验空间成绩与报告待同步。';

    return {
      uploadMode,
      syncStage: 'finalized-pending-sync',
      stageRank,
      finalizedReportRevision,
      finalizedSyncPending: true,
      retryableUpload: true,
      recoverableOnTicketReentry: true,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore,
      learnerStatusLabel,
      konlingStatusDescription,
    };
  }

  if (meta.finalizedSyncPending) {
    const konlingStatusDescription =
      run.uploadStatus === 'score-uploaded'
        ? '成绩回传已确认，报告附件回传尚未确认完成，本轮教师终审结果待补同步，可继续补传。'
        : '本平台教师终审已生效，实验空间终审成绩与报告待补同步（可继续补传）。';

    return {
      uploadMode,
      syncStage: 'finalized-pending-sync',
      stageRank,
      finalizedReportRevision,
      finalizedSyncPending: true,
      retryableUpload: true,
      recoverableOnTicketReentry: true,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore,
      learnerStatusLabel: '平台终审已生效，实验空间待补同步（可重试）',
      konlingStatusDescription,
    };
  }

  if (run.uploadStatus === 'uploaded') {
    if (meta.stage === 'finalized') {
      return {
        uploadMode,
        syncStage: 'finalized',
        stageRank: 3,
        finalizedReportRevision,
        finalizedSyncPending: false,
        retryableUpload: false,
        recoverableOnTicketReentry: false,
        isFullySynced: true,
        effectivePlatformScore,
        externalSyncedScore,
        learnerStatusLabel: '终审成绩与报告已同步至实验空间',
        konlingStatusDescription: '成绩回传已确认，报告附件回传已确认。',
      };
    }

    if (capReached) {
      return {
        uploadMode,
        syncStage: 'provisional-cap-reached',
        stageRank: Math.max(stageRank, 2) as 0 | 1 | 2 | 3,
        finalizedReportRevision,
        finalizedSyncPending: false,
        retryableUpload: false,
        recoverableOnTicketReentry: false,
        isFullySynced: true,
        effectivePlatformScore,
        externalSyncedScore,
        learnerStatusLabel: '成绩已同步至实验空间（实验空间报告数已达上限）',
        konlingStatusDescription: '成绩回传已确认，实验空间报告附件数量已达上限，已收敛完成。',
      };
    }

    return {
      uploadMode,
      syncStage: 'provisional',
      stageRank: Math.max(stageRank, 2) as 0 | 1 | 2 | 3,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: false,
      isFullySynced: true,
      effectivePlatformScore,
      externalSyncedScore,
      learnerStatusLabel: '成绩与报告已同步至实验空间',
      konlingStatusDescription: '成绩回传已确认，报告附件回传已确认。',
    };
  }

  if (run.uploadStatus === 'score-uploaded') {
    return {
      uploadMode,
      syncStage: 'provisional-score-only',
      stageRank: Math.max(stageRank, 2) as 0 | 1 | 2 | 3,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: true,
      recoverableOnTicketReentry: true,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore,
      learnerStatusLabel: '成绩已回传，报告附件待补传',
      konlingStatusDescription: '成绩回传已确认，报告附件回传尚未确认完成，可继续补传。',
    };
  }

  if (run.uploadStatus === 'partial-uploaded') {
    return {
      uploadMode,
      syncStage: 'partial',
      stageRank: Math.max(stageRank, 1) as 0 | 1 | 2 | 3,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: true,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore,
      learnerStatusLabel: '阶段进度已回传（实验进行中）',
      konlingStatusDescription: '阶段进度回传已确认，正式成绩与报告附件待完成全部步骤后回传。',
    };
  }

  if (run.uploadStatus === 'failed') {
    return {
      uploadMode,
      syncStage: 'failed',
      stageRank,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: true,
      recoverableOnTicketReentry: true,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore: null,
      learnerStatusLabel: '回传暂未成功（可重试）',
      konlingStatusDescription: '成绩回传尚未确认成功，报告附件回传尚未确认完成，可重试。',
    };
  }

  if (run.uploadStatus === 'pending') {
    return {
      uploadMode,
      syncStage: 'not-uploaded',
      stageRank,
      finalizedReportRevision,
      finalizedSyncPending: false,
      retryableUpload: false,
      recoverableOnTicketReentry: run.status !== 1,
      isFullySynced: false,
      effectivePlatformScore,
      externalSyncedScore: null,
      learnerStatusLabel: '实验进行中（尚未回传）',
      konlingStatusDescription: '成绩回传尚未确认完成，报告附件回传尚未确认完成。',
    };
  }

  return {
    uploadMode,
    syncStage: 'unknown',
    stageRank,
    finalizedReportRevision,
    finalizedSyncPending: false,
    retryableUpload: false,
    recoverableOnTicketReentry: run.status === 2,
    isFullySynced: false,
    effectivePlatformScore,
    externalSyncedScore: null,
    learnerStatusLabel: '回传状态待确认',
    konlingStatusDescription: '本轮回传状态尚未确认。',
  };
}
