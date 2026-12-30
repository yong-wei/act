import type { IlabExperimentRun, Prisma } from '@prisma/client';

import { prisma } from '@/lib/prisma';

import { buildIlabProviderAccountId, ILAB_ACCOUNT_PROVIDER } from './adapters/ilab-account-service';
import { readStoredIlabIssuance, type IlabGrantPayload } from './grant-cookie';
import {
  exchangeIlabTicket,
  refreshIlabAccessToken,
  uploadIlabReport,
  uploadIlabScore,
  type IlabRemoteResult,
  type IlabTokenResult,
} from './ilab-client';
import type { IlabUploadBody } from './payload';
import { IlabServiceError, withIlabRunLock } from './run-lock';
import { getIlabSyncStageRank } from './sync-state-projection';

export function ilabConfig() {
  return {
    appId: process.env.ILAB_APP_ID?.trim() || '',
    secret: process.env.ILAB_SECRET?.trim() || '',
    baseUrl: process.env.ILAB_BASE_URL?.trim() || 'https://www.ilab-x.com',
    devBypass: process.env.ILAB_DEV_BYPASS === '1',
  };
}

export async function resolveSessionAuth(
  ticket: string,
  existingGrant: IlabGrantPayload | null,
): Promise<{ grant: IlabGrantPayload; freshlyExchanged: boolean; token?: IlabTokenResult } | null> {
  const trimmed = ticket.trim();
  if (trimmed) {
    const config = ilabConfig();
    const token = await exchangeIlabTicket({
      ticket: trimmed,
      appId: config.appId,
      secret: config.secret,
      baseUrl: config.baseUrl,
      devBypass: config.devBypass,
    }).catch((error: unknown) => {
      throw new IlabServiceError(error instanceof Error ? error.message : '票据校验失败。', 401);
    });
    return {
      grant: {
        v: 1,
        appId: token.bypass ? 'dev' : config.appId,
        username: token.username,
        displayName: token.displayName,
        accessToken: token.accessToken,
        issuedAtMs: Date.now(),
        upstreamCreatedAtMs: token.createdAtMs ?? null,
        expiresAtMs: token.expiresAtMs,
        bypass: token.bypass,
      },
      freshlyExchanged: true,
      token,
    };
  }
  if (existingGrant) {
    return { grant: existingGrant, freshlyExchanged: false };
  }
  return null;
}

export function buildSafeStepWindow(input: {
  startedAtMs: number;
  runStartTimeMs: bigint;
  existingSteps: Array<{ seq: number; startTime: number; endTime: number }>;
  seq: number;
  nowMs?: number;
}): { startTime: number; endTime: number; timeUsed: number } {
  const minStart = Number(input.runStartTimeMs);
  const now = Math.max(Math.floor(input.nowMs ?? Date.now()), minStart + 1000);
  const requested = Number.isFinite(input.startedAtMs) ? Math.floor(input.startedAtMs) : now - 1000;
  const clampedStart = Math.max(minStart, Math.min(requested, now - 1000));
  const timeUsed = Math.max(1, Math.floor((now - clampedStart) / 1000));
  let startTime = clampedStart;
  let endTime = clampedStart + timeUsed * 1000;

  const others = input.existingSteps.filter((step) => step.seq !== input.seq);
  const collides = (s: number, e: number) =>
    others.some((step) => step.startTime === s || step.endTime === e);

  if (collides(startTime, endTime)) {
    for (let offset = 1; offset <= 50; offset += 1) {
      if (endTime + offset <= now && !collides(startTime + offset, endTime + offset)) {
        startTime += offset;
        endTime += offset;
        break;
      }
      if (startTime - offset >= minStart && !collides(startTime - offset, endTime - offset)) {
        startTime -= offset;
        endTime -= offset;
        break;
      }
    }
  }
  return { startTime, endTime, timeUsed };
}

export interface UploadRunTarget {
  originId: string;
  appId: string;
  ilabUsername: string;
  displayName: string;
  accessToken: string;
  tokenExpiresAt: Date | null;
  uploadStatus: string;
  status?: number;
  stepDrafts?: unknown;
  uploadResult?: unknown;
  attachmentResult?: unknown;
  userId?: string | null;
}

function isIlabReportCapReached(body: unknown): boolean {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return false;
  const record = body as Record<string, unknown>;
  if (record.capReached === true) return true;
  if (record.code === 6) {
    const text = String(record.msg ?? record.message ?? record.error ?? '');
    return /实验报告数量已达上限/.test(text);
  }
  return false;
}

// Different upload endpoints use different numeric codes for the same credential error.
function canRenewIlabUpload(result: IlabRemoteResult, attachment = false): boolean {
  return result.code === 2 || result.code === 18 || (attachment && result.code === 3)
    || (result.code !== 0 && /access[_ ]token[^，。;]*?(超时|过期|expired)/i.test(result.message));
}

const ILAB_REOPEN_MESSAGE = '实验空间授权已失效。实验记录已保留，请从原项目的「我要做实验」重新进入同一船型，再重试回传。';

const renewingIlabTokens = new Map<string, Promise<IlabTokenResult>>();
const originUploadQueues = new Map<string, Promise<void>>();

export async function withOriginUploadQueue<T>(originId: string, fn: () => Promise<T>): Promise<T> {
  const previous = originUploadQueues.get(originId) ?? Promise.resolve();
  let release!: () => void;
  const current = new Promise<void>((resolve) => {
    release = resolve;
  });
  const chained = previous.then(() => current, () => current);
  originUploadQueues.set(originId, chained);
  await previous.catch(() => undefined);
  try {
    return await fn();
  } finally {
    release();
    if (originUploadQueues.get(originId) === chained) {
      originUploadQueues.delete(originId);
    }
  }
}

export interface IlabSyncVersionDescriptor {
  stageRank: 0 | 1 | 2 | 3;
  finalizedReportRevision: number | null;
}

function asJsonRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function resolveIncomingSyncVersion(input: {
  uploadStatus?: number;
  targetUploadStatus?: 'uploaded' | 'partial-uploaded';
  uploadResultMeta?: Record<string, unknown>;
}): IlabSyncVersionDescriptor {
  let stageRank = getIlabSyncStageRank(input.uploadResultMeta?.stage);
  if (stageRank === 0) {
    if (input.targetUploadStatus === 'partial-uploaded' || input.uploadStatus === 2) {
      stageRank = 1;
    } else if (input.uploadStatus === 1) {
      stageRank = 2;
    }
  }
  const rev = input.uploadResultMeta?.finalizedReportRevision;
  const finalizedReportRevision = typeof rev === 'number' && Number.isFinite(rev) ? rev : null;
  return { stageRank, finalizedReportRevision };
}

export function resolvePersistedSyncVersion(run: {
  status?: number | null;
  uploadStatus?: string | null;
  uploadResult?: unknown;
}): IlabSyncVersionDescriptor {
  if (run.uploadStatus === 'pending') {
    return { stageRank: 0, finalizedReportRevision: null };
  }
  const meta = asJsonRecord(run.uploadResult);
  const metaRank = getIlabSyncStageRank(meta?.stage);
  let inferredRank: 0 | 1 | 2 | 3 = 0;
  if (run.uploadStatus === 'uploaded' || run.uploadStatus === 'score-uploaded') {
    inferredRank = run.status === 2 ? 1 : 2;
  } else if (run.uploadStatus === 'partial-uploaded') {
    inferredRank = 1;
  }
  const stageRank = Math.max(metaRank, inferredRank) as 0 | 1 | 2 | 3;
  const revA = typeof meta?.finalizedReportRevision === 'number' && Number.isFinite(meta.finalizedReportRevision)
    ? meta.finalizedReportRevision
    : null;
  const revB = typeof meta?.finalizedScoreSyncedRevision === 'number' && Number.isFinite(meta.finalizedScoreSyncedRevision)
    ? meta.finalizedScoreSyncedRevision
    : null;
  const finalizedReportRevision = revA !== null && revB !== null
    ? Math.max(revA, revB)
    : (revA ?? revB);
  return { stageRank, finalizedReportRevision };
}

export function isMonotonicSyncRegressive(
  persisted: IlabSyncVersionDescriptor,
  incoming: IlabSyncVersionDescriptor,
): boolean {
  if (incoming.stageRank < persisted.stageRank) return true;
  if (
    incoming.stageRank === 3
    && persisted.stageRank === 3
    && incoming.finalizedReportRevision !== null
    && persisted.finalizedReportRevision !== null
    && incoming.finalizedReportRevision < persisted.finalizedReportRevision
  ) {
    return true;
  }
  return false;
}

async function guardedUpdateIlabRun(
  originId: string,
  incoming: IlabSyncVersionDescriptor,
  updater: (
    latest: IlabExperimentRun,
    tx: Prisma.TransactionClient,
  ) => Promise<IlabExperimentRun | null>,
): Promise<IlabExperimentRun> {
  return withIlabRunLock(originId, async (latest, tx) => {
    const persisted = resolvePersistedSyncVersion(latest);
    if (isMonotonicSyncRegressive(persisted, incoming)) {
      return latest;
    }
    const updated = await updater(latest, tx);
    return updated ?? latest;
  });
}

function isFinalizedVersionAlreadySynced(
  row: { uploadStatus?: string | null; uploadResult?: unknown },
  incoming: IlabSyncVersionDescriptor,
): boolean {
  if (row.uploadStatus !== 'uploaded') return false;
  const meta = asJsonRecord(row.uploadResult);
  if (meta?.finalizedSyncPending === true) return false;
  if (incoming.stageRank < 3) return false;
  if (meta?.stage !== 'finalized') return false;
  if (incoming.finalizedReportRevision == null) return true;
  return meta?.finalizedReportRevision === incoming.finalizedReportRevision;
}

class IlabUploadRejected extends IlabServiceError {
  constructor(message: string, readonly refreshedGrant: IlabGrantPayload | null) {
    super(message, 502);
  }
}

export interface UploadWithAutoRefreshInput {
  run: UploadRunTarget;
  config: ReturnType<typeof ilabConfig>;
  upload: IlabUploadBody;
  reportFilename: string;
  reportTitle: string;
  reportHtml: string;
  prepareScoreUpload?: (tokenExpiresAt: Date | null, refreshedGrant: IlabGrantPayload | null) => IlabUploadBody;
  forceReupload?: boolean;
  allowOverwriteUploaded?: boolean;
  uploadResultMeta?: Record<string, unknown>;
  skipReportAttachment?: boolean;
  targetUploadStatus?: 'uploaded' | 'partial-uploaded';
  scoreFetcher?: typeof fetch;
  reportFetcher?: typeof fetch;
  refreshFetcher?: typeof fetch;
}

export async function uploadWithAutoRefresh<TRun>(
  input: UploadWithAutoRefreshInput,
): Promise<{ saved: TRun; refreshedGrant: IlabGrantPayload | null }> {
  return withOriginUploadQueue(input.run.originId, () => uploadWithAutoRefreshInternal<TRun>(input));
}

async function uploadWithAutoRefreshInternal<TRun>(
  input: UploadWithAutoRefreshInput,
): Promise<{ saved: TRun; refreshedGrant: IlabGrantPayload | null }> {
  const { run, config, reportFilename, reportTitle, reportHtml } = input;
  let upload = input.upload;
  const targetUploadStatus = input.targetUploadStatus ?? 'uploaded';
  const incomingVersion = resolveIncomingSyncVersion({
    uploadStatus: upload.status,
    targetUploadStatus,
    uploadResultMeta: input.uploadResultMeta,
  });

  const freshRun = typeof prisma.ilabExperimentRun?.findUnique === 'function'
    ? await prisma.ilabExperimentRun.findUnique({ where: { originId: run.originId } }).catch(() => null)
    : null;

  if (freshRun) {
    if (isMonotonicSyncRegressive(resolvePersistedSyncVersion(freshRun), incomingVersion)) {
      return { saved: freshRun as unknown as TRun, refreshedGrant: null };
    }
    if (
      (incomingVersion.stageRank < 3 && freshRun.uploadStatus === 'uploaded' && !input.allowOverwriteUploaded)
      || isFinalizedVersionAlreadySynced(freshRun, incomingVersion)
    ) {
      return { saved: freshRun as unknown as TRun, refreshedGrant: null };
    }
  }

  const effectiveUploadStatus = freshRun?.uploadStatus ?? run.uploadStatus;
  const effectiveStatus = freshRun?.status ?? run.status;
  const effectiveUploadResult = freshRun ? freshRun.uploadResult : run.uploadResult;
  const effectiveAttachmentResult = freshRun ? freshRun.attachmentResult : run.attachmentResult;
  const effectiveMeta = asJsonRecord(effectiveUploadResult);
  const effectiveAllowOverwriteUploaded =
    Boolean(input.allowOverwriteUploaded) || (incomingVersion.stageRank === 3 && effectiveUploadStatus === 'uploaded');
  const effectiveForceReupload =
    Boolean(input.forceReupload)
    || (
      incomingVersion.stageRank === 3
      && incomingVersion.finalizedReportRevision != null
      && effectiveMeta?.finalizedScoreSyncedRevision !== incomingVersion.finalizedReportRevision
    );

  const shouldUseFreshCreds = Boolean(
    freshRun
    && freshRun.accessToken
    && (
      !run.tokenExpiresAt
      || (freshRun.tokenExpiresAt && freshRun.tokenExpiresAt.getTime() >= run.tokenExpiresAt.getTime())
    ),
  );
  let currentAccessToken = shouldUseFreshCreds ? freshRun!.accessToken : run.accessToken;
  let currentExpiresAt = shouldUseFreshCreds ? freshRun!.tokenExpiresAt : run.tokenExpiresAt;
  let currentStepDrafts: unknown = shouldUseFreshCreds ? freshRun!.stepDrafts : run.stepDrafts;
  let lastRefreshStartedAtMs: number | null = null;
  let refreshedGrant: IlabGrantPayload | null = null;
  const failedRenewals = new Set<string>();

  const adoptNewerDbToken = async (options?: { requireCoversStartMs?: number }): Promise<boolean> => {
    const where = {
      appId: run.appId,
      ilabUsername: run.ilabUsername,
      accessToken: { not: '' },
      tokenExpiresAt: { gt: new Date(Math.max(Date.now(), currentExpiresAt?.getTime() ?? 0)) },
    };
    try {
      let candidates: Array<{ accessToken: string; tokenExpiresAt: Date | null; stepDrafts: Prisma.JsonValue }> = [];
      if (typeof prisma.ilabExperimentRun.findMany === 'function') {
        candidates = await prisma.ilabExperimentRun.findMany({
          where,
          orderBy: [{ tokenExpiresAt: 'desc' }, { updatedAt: 'desc' }],
          take: 10,
          select: { accessToken: true, tokenExpiresAt: true, stepDrafts: true },
        });
      } else if (typeof prisma.ilabExperimentRun.findFirst === 'function') {
        const single = await prisma.ilabExperimentRun.findFirst({
          where,
          orderBy: [{ tokenExpiresAt: 'desc' }, { updatedAt: 'desc' }],
          select: { accessToken: true, tokenExpiresAt: true, stepDrafts: true },
        });
        if (single) candidates = [single];
      }
      const candidate = candidates.find((item) => {
        if (!item?.accessToken || item.accessToken === currentAccessToken) return false;
        if (currentExpiresAt && (!item.tokenExpiresAt || item.tokenExpiresAt.getTime() <= currentExpiresAt.getTime())) {
          return false;
        }
        if (options?.requireCoversStartMs !== undefined) {
          const issuedAt = readStoredIlabIssuance(item.stepDrafts, item.tokenExpiresAt);
          if (issuedAt !== null && issuedAt + 1000 > options.requireCoversStartMs) {
            return false;
          }
        }
        return true;
      });
      if (!candidate?.accessToken) return false;
      currentAccessToken = candidate.accessToken;
      currentExpiresAt = candidate.tokenExpiresAt;
      currentStepDrafts = candidate.stepDrafts;
      if (candidate.tokenExpiresAt) {
        refreshedGrant = {
          v: 1,
          appId: run.appId,
          username: run.ilabUsername,
          displayName: run.displayName,
          accessToken: currentAccessToken,
          issuedAtMs: Date.now(),
          upstreamCreatedAtMs: readStoredIlabIssuance(candidate.stepDrafts, candidate.tokenExpiresAt),
          expiresAtMs: candidate.tokenExpiresAt.getTime(),
          bypass: config.devBypass || currentAccessToken === 'dev-bypass-token',
          ...(run.userId ? { userId: run.userId } : {}),
        };
      }
      return true;
    } catch {
      return false;
    }
  };

  const activateLastRefreshFloor = async (): Promise<boolean> => {
    const activeGrant = refreshedGrant as IlabGrantPayload | null;
    if (
      lastRefreshStartedAtMs === null
      || !activeGrant
      || activeGrant.upstreamCreatedAtMs === lastRefreshStartedAtMs
    ) {
      return false;
    }
    const nextIssuedAtMs = lastRefreshStartedAtMs;
    const nextTimingExpiresAtMs = currentExpiresAt ? currentExpiresAt.getTime() : null;
    const nextDrafts = await withIlabRunLock(run.originId, async (latest, tx) => {
      const draftObj = latest.stepDrafts && typeof latest.stepDrafts === 'object' && !Array.isArray(latest.stepDrafts)
        ? latest.stepDrafts as Record<string, unknown>
        : null;
      const existingCourseState = draftObj?.courseState && typeof draftObj.courseState === 'object' && !Array.isArray(draftObj.courseState)
        ? draftObj.courseState as Record<string, unknown>
        : {};
      const mergedDrafts = {
        ...(draftObj ?? {}),
        courseState: {
          ...existingCourseState,
          tokenIssuedAtMs: nextIssuedAtMs,
          tokenTimingExpiresAtMs: nextTimingExpiresAtMs,
        },
      };
      await tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: { stepDrafts: mergedDrafts as Prisma.InputJsonValue },
      });
      return mergedDrafts;
    });
    currentStepDrafts = nextDrafts;
    refreshedGrant = { ...activeGrant, upstreamCreatedAtMs: nextIssuedAtMs };
    return true;
  };

  const tryRefresh = async (options?: { skipDbAdopt?: boolean; forceRefreshFloor?: boolean }): Promise<boolean> => {
    if (!options?.skipDbAdopt && await adoptNewerDbToken()) return true;
    try {
      // The refresh endpoint accepts the original token exchanged from a ticket,
      // rather than the short-lived result of an earlier refresh.
      const account = run.userId && run.appId !== 'dev' && typeof prisma.account?.findUnique === 'function'
        ? await prisma.account.findUnique({
            where: { provider_providerAccountId: {
              provider: ILAB_ACCOUNT_PROVIDER,
              providerAccountId: buildIlabProviderAccountId(run.appId, run.ilabUsername),
            } },
            select: { userId: true, access_token: true },
          })
        : null;
      const originalToken = account?.userId === run.userId ? account?.access_token : null;
      let latestDbRunToken: string | null = null;
      if (typeof prisma.ilabExperimentRun.findFirst === 'function') {
        const latestRow = await prisma.ilabExperimentRun.findFirst({
          where: {
            appId: run.appId,
            ilabUsername: run.ilabUsername,
            accessToken: { not: '' },
          },
          orderBy: [{ tokenExpiresAt: 'desc' }, { updatedAt: 'desc' }],
          select: { accessToken: true },
        }).catch(() => null);
        latestDbRunToken = latestRow?.accessToken ?? null;
      }
      const candidateTokens = [...new Set([originalToken, currentAccessToken, latestDbRunToken]
        .filter((token): token is string => Boolean(token && token.trim())))];
      const previousAccessToken = currentAccessToken;
      const previousExpiresAt = currentExpiresAt;

      for (const refreshToken of candidateTokens) {
        if (failedRenewals.has(refreshToken)) continue;
        const refreshStartedAtMs = Date.now();
        const key = `${run.appId}:${run.ilabUsername}:${refreshToken}`;
        let renewal = renewingIlabTokens.get(key);
        if (!renewal) {
          renewal = refreshIlabAccessToken({
            accessToken: refreshToken,
            appId: run.appId === 'dev' ? config.appId : run.appId,
            secret: config.secret,
            baseUrl: config.baseUrl,
            devBypass: config.devBypass || refreshToken === 'dev-bypass-token',
            fetcher: input.refreshFetcher,
          }).finally(() => renewingIlabTokens.delete(key));
          renewingIlabTokens.set(key, renewal);
        }
        const refreshed = await renewal.catch(() => {
          failedRenewals.add(refreshToken);
          return null;
        });
        if (!refreshed || (refreshed.username && refreshed.username !== run.ilabUsername)
          || (!refreshed.bypass && (!refreshed.expiresAtMs || refreshed.expiresAtMs <= Date.now()))) {
          failedRenewals.add(refreshToken);
          continue;
        }
        lastRefreshStartedAtMs = refreshStartedAtMs;
        const resolvePersistedIssuedAt = (drafts: unknown, prevExpiresAt: Date | null | undefined): number | null => {
          if (options?.forceRefreshFloor) return refreshed.createdAtMs ?? refreshStartedAtMs;
          if (refreshed.createdAtMs != null) return refreshed.createdAtMs;
          return readStoredIlabIssuance(drafts, prevExpiresAt);
        };
        const expiresAt = refreshed.expiresAtMs ? new Date(refreshed.expiresAtMs) : null;
        const effectiveIssuedAtMs = resolvePersistedIssuedAt(currentStepDrafts, previousExpiresAt);
        const tokenTimingExpiresAtMs = expiresAt ? expiresAt.getTime() : null;
        const matchWhere = {
          appId: run.appId,
          ilabUsername: run.ilabUsername,
          OR: [
            { originId: run.originId, ...(effectiveAllowOverwriteUploaded ? {} : { uploadStatus: { not: 'uploaded' } }) },
            { accessToken: previousAccessToken, uploadStatus: { not: 'uploaded' } },
          ],
        };
        if (typeof prisma.ilabExperimentRun.findMany === 'function') {
          const rows = await prisma.ilabExperimentRun.findMany({
            where: matchWhere,
            select: { id: true, originId: true, stepDrafts: true, tokenExpiresAt: true },
          });
          for (const row of rows) {
            const rowIssuedAtMs = resolvePersistedIssuedAt(row.stepDrafts, row.tokenExpiresAt);
            const savedDrafts = await withIlabRunLock(row.originId, async (latest, tx) => {
              const latestIssuedAtMs = resolvePersistedIssuedAt(latest.stepDrafts, latest.tokenExpiresAt) ?? rowIssuedAtMs;
              const draftObj = latest.stepDrafts && typeof latest.stepDrafts === 'object' && !Array.isArray(latest.stepDrafts)
                ? latest.stepDrafts as Record<string, unknown>
                : null;
              const existingCourseState = draftObj?.courseState && typeof draftObj.courseState === 'object' && !Array.isArray(draftObj.courseState)
                ? draftObj.courseState as Record<string, unknown>
                : {};
              const nextDrafts = latestIssuedAtMs !== null
                ? {
                    ...(draftObj ?? {}),
                    courseState: {
                      ...existingCourseState,
                      tokenIssuedAtMs: latestIssuedAtMs,
                      tokenTimingExpiresAtMs,
                    },
                  }
                : undefined;
              await tx.ilabExperimentRun.update({
                where: { id: latest.id },
                data: {
                  accessToken: refreshed.accessToken,
                  tokenExpiresAt: expiresAt,
                  ...(nextDrafts ? { stepDrafts: nextDrafts as Prisma.InputJsonValue } : {}),
                },
              });
              return nextDrafts;
            });
            if (savedDrafts && row.originId === run.originId) {
              currentStepDrafts = savedDrafts;
            }
          }
        } else {
          await prisma.ilabExperimentRun.updateMany({
            where: {
              appId: run.appId,
              ilabUsername: run.ilabUsername,
              accessToken: previousAccessToken,
              uploadStatus: { not: 'uploaded' },
            },
            data: {
              accessToken: refreshed.accessToken,
              tokenExpiresAt: expiresAt,
            },
          });
        }
        currentAccessToken = refreshed.accessToken;
        currentExpiresAt = expiresAt;
        refreshedGrant = {
          v: 1,
          appId: run.appId,
          username: run.ilabUsername,
          displayName: refreshed.displayName || run.displayName,
          accessToken: currentAccessToken,
          issuedAtMs: Date.now(),
          upstreamCreatedAtMs: effectiveIssuedAtMs,
          expiresAtMs: refreshed.expiresAtMs,
          bypass: refreshed.bypass,
          ...(run.userId ? { userId: run.userId } : {}),
        };
        return true;
      }
      return options?.skipDbAdopt ? false : adoptNewerDbToken();
    } catch {
      return options?.skipDbAdopt ? false : adoptNewerDbToken();
    }
  };

  const currentExpiringSoon = Boolean(currentExpiresAt && currentExpiresAt.getTime() <= Date.now() + 60_000);
  if (!currentAccessToken.trim() || currentExpiringSoon) {
    await adoptNewerDbToken();
    if (!currentAccessToken.trim() || (currentExpiresAt && currentExpiresAt.getTime() <= Date.now() + 60_000)) {
      await tryRefresh();
    }
  } else {
    await adoptNewerDbToken({ requireCoversStartMs: upload.startTime });
  }

  const scoreAlreadySent = incomingVersion.stageRank === 3
    ? (
        incomingVersion.finalizedReportRevision != null
          ? effectiveMeta?.finalizedScoreSyncedRevision === incomingVersion.finalizedReportRevision
          : (!effectiveForceReupload && (effectiveUploadStatus === 'score-uploaded' || effectiveUploadStatus === 'uploaded'))
      )
    : (!effectiveForceReupload && (effectiveUploadStatus === 'score-uploaded' || effectiveUploadStatus === 'uploaded'));
  let scoreCode = 0;
  const finalizedSyncRevMeta = incomingVersion.stageRank === 3 && incomingVersion.finalizedReportRevision !== null
    ? { finalizedScoreSyncedRevision: incomingVersion.finalizedReportRevision }
    : {};
  const buildUploadResultObj = (extra?: Record<string, unknown>): Record<string, unknown> => ({
    code: scoreCode,
    ...(input.uploadResultMeta ?? {}),
    ...(extra ?? {}),
  });

  if (!scoreAlreadySent) {
    upload = input.prepareScoreUpload?.(currentExpiresAt, refreshedGrant) ?? upload;
    let scoreResult: IlabRemoteResult = await uploadIlabScore({
      baseUrl: config.baseUrl,
      accessToken: currentAccessToken,
      payload: upload,
      fetcher: input.scoreFetcher,
    });
    if (canRenewIlabUpload(scoreResult) && await tryRefresh()) {
      upload = input.prepareScoreUpload?.(currentExpiresAt, refreshedGrant) ?? upload;
      scoreResult = await uploadIlabScore({
        baseUrl: config.baseUrl,
        accessToken: currentAccessToken,
        payload: upload,
        fetcher: input.scoreFetcher,
      });
    }
    if (
      scoreResult.code === 8
      && /非法实验开始时间/.test(scoreResult.message)
      && Boolean(input.prepareScoreUpload)
    ) {
      const activated = (await activateLastRefreshFloor())
        || (await tryRefresh({ skipDbAdopt: true, forceRefreshFloor: true }));
      if (activated) {
        upload = input.prepareScoreUpload!(currentExpiresAt, refreshedGrant);
        scoreResult = await uploadIlabScore({
          baseUrl: config.baseUrl,
          accessToken: currentAccessToken,
          payload: upload,
          fetcher: input.scoreFetcher,
        });
      }
    }
    if (scoreResult.code !== 0) {
      // Write site 1: score fail
      await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
        if (latest.uploadStatus === 'uploaded' || latest.uploadStatus === 'score-uploaded') {
          return null;
        }
        return tx.ilabExperimentRun.update({
          where: { id: latest.id },
          data: { reportHtml, uploadStatus: 'failed', uploadResult: scoreResult.body as Prisma.InputJsonValue },
        });
      });
      throw new IlabUploadRejected(canRenewIlabUpload(scoreResult)
        ? ILAB_REOPEN_MESSAGE : scoreResult.message || `成绩回传失败（code ${scoreResult.code}）。`, refreshedGrant);
    }
    scoreCode = scoreResult.code;
    // Write site 2: mid-upload score ok
    await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
      const latestIsUploaded = latest.uploadStatus === 'uploaded';
      if (latestIsUploaded && !effectiveAllowOverwriteUploaded) return null;
      if (!effectiveAllowOverwriteUploaded && !effectiveForceReupload && latest.uploadStatus === 'score-uploaded') {
        return null;
      }
      const existingMeta = asJsonRecord(latest.uploadResult);
      const preservedScoreSyncRev = existingMeta && typeof existingMeta.finalizedScoreSyncedRevision === 'number'
        ? { finalizedScoreSyncedRevision: existingMeta.finalizedScoreSyncedRevision }
        : {};
      const preserveOverwrite = Boolean(effectiveAllowOverwriteUploaded && latestIsUploaded);
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          status: upload.status,
          score: upload.score,
          endTimeMs: BigInt(upload.endTime),
          timeUsedSeconds: upload.timeUsed,
          reportHtml,
          uploadStatus: preserveOverwrite ? 'uploaded' : 'score-uploaded',
          uploadResult: {
            ...preservedScoreSyncRev,
            ...buildUploadResultObj(
              preserveOverwrite && !input.skipReportAttachment
                ? { finalizedSyncPending: true, finalizedTargetScore: upload.score, ...finalizedSyncRevMeta }
                : finalizedSyncRevMeta,
            ),
          } as Prisma.InputJsonValue,
        },
      });
    });
  }

  if (input.skipReportAttachment) {
    // Write site 3: skipReportAttachment (partial-uploaded)
    const saved = await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
      if (latest.uploadStatus === 'uploaded' && !effectiveAllowOverwriteUploaded) return null;
      const existingMeta = asJsonRecord(latest.uploadResult);
      const preservedScoreSyncRev = existingMeta && typeof existingMeta.finalizedScoreSyncedRevision === 'number'
        ? { finalizedScoreSyncedRevision: existingMeta.finalizedScoreSyncedRevision }
        : {};
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          status: upload.status,
          ...(!scoreAlreadySent ? {
            score: upload.score,
            endTimeMs: BigInt(upload.endTime),
            timeUsedSeconds: upload.timeUsed,
          } : {}),
          reportHtml,
          uploadStatus: targetUploadStatus,
          uploadResult: {
            ...preservedScoreSyncRev,
            ...buildUploadResultObj(finalizedSyncRevMeta),
          } as Prisma.InputJsonValue,
        },
      });
    });
    return { saved: saved as unknown as TRun, refreshedGrant };
  }

  let reportResult: IlabRemoteResult = await uploadIlabReport({
    baseUrl: config.baseUrl,
    accessToken: currentAccessToken,
    appId: run.appId,
    originId: run.originId,
    filename: reportFilename,
    title: reportTitle,
    html: reportHtml,
    fetcher: input.reportFetcher,
  });
  if (canRenewIlabUpload(reportResult, true) && await tryRefresh()) {
    reportResult = await uploadIlabReport({
      baseUrl: config.baseUrl,
      accessToken: currentAccessToken,
      appId: run.appId,
      originId: run.originId,
      filename: reportFilename,
      title: reportTitle,
      html: reportHtml,
      fetcher: input.reportFetcher,
    });
  }
  if (reportResult.code !== 0) {
    const liveCapReached = upload.status === 1
      && reportResult.code === 6
      && /实验报告数量已达上限/.test(reportResult.message);
    const priorCapReached = scoreAlreadySent
      && upload.status === 1
      && (effectiveStatus === undefined || effectiveStatus === 1)
      && canRenewIlabUpload(reportResult, true)
      && isIlabReportCapReached(effectiveAttachmentResult);
    if (liveCapReached || priorCapReached) {
      const baseBody = priorCapReached ? effectiveAttachmentResult : reportResult.body;
      const capBody = baseBody && typeof baseBody === 'object' && !Array.isArray(baseBody)
        ? { ...(baseBody as Record<string, unknown>), capReached: true }
        : { code: reportResult.code, msg: reportResult.message, capReached: true };
      // Write site 4: capReached convergence
      const saved = await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
        const existingMeta = asJsonRecord(latest.uploadResult);
        const preservedScoreSyncRev = existingMeta && typeof existingMeta.finalizedScoreSyncedRevision === 'number'
          ? { finalizedScoreSyncedRevision: existingMeta.finalizedScoreSyncedRevision }
          : {};
        return tx.ilabExperimentRun.update({
          where: { id: latest.id },
          data: {
            status: upload.status,
            ...(!scoreAlreadySent ? {
              score: upload.score,
              endTimeMs: BigInt(upload.endTime),
              timeUsedSeconds: upload.timeUsed,
            } : {}),
            reportHtml,
            uploadStatus: targetUploadStatus,
            uploadResult: {
              ...preservedScoreSyncRev,
              ...buildUploadResultObj(finalizedSyncRevMeta),
            } as Prisma.InputJsonValue,
            attachmentResult: capBody as Prisma.InputJsonValue,
          },
        });
      });
      return { saved: saved as unknown as TRun, refreshedGrant };
    }
    // Write site 5: attachment failure
    await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
      const latestIsUploaded = latest.uploadStatus === 'uploaded';
      if (latestIsUploaded && !effectiveAllowOverwriteUploaded) return null;
      if (effectiveAllowOverwriteUploaded && latestIsUploaded) {
        const existingMeta = asJsonRecord(latest.uploadResult);
        return tx.ilabExperimentRun.update({
          where: { id: latest.id },
          data: {
            reportHtml,
            uploadResult: {
              ...(existingMeta ?? {}),
              finalizedSyncPending: true,
              finalizedTargetScore: upload.score,
              ...finalizedSyncRevMeta,
            } as Prisma.InputJsonValue,
            attachmentResult: reportResult.body as Prisma.InputJsonValue,
          },
        });
      }
      return tx.ilabExperimentRun.update({
        where: { id: latest.id },
        data: {
          reportHtml,
          uploadStatus: 'score-uploaded',
          attachmentResult: reportResult.body as Prisma.InputJsonValue,
        },
      });
    });
    throw new IlabUploadRejected(canRenewIlabUpload(reportResult, true)
      ? `成绩已回传，附件尚未回传。${ILAB_REOPEN_MESSAGE}`
      : reportResult.message || `实验报告回传失败（code ${reportResult.code}）。成绩已回传，可再次提交以重试报告。`, refreshedGrant);
  }
  // Write site 6: final success
  const saved = await guardedUpdateIlabRun(run.originId, incomingVersion, async (latest, tx) => {
    const existingMeta = asJsonRecord(latest.uploadResult);
    const preservedScoreSyncRev = existingMeta && typeof existingMeta.finalizedScoreSyncedRevision === 'number'
      ? { finalizedScoreSyncedRevision: existingMeta.finalizedScoreSyncedRevision }
      : {};
    return tx.ilabExperimentRun.update({
      where: { id: latest.id },
      data: {
        status: upload.status,
        ...(!scoreAlreadySent ? {
          score: upload.score,
          endTimeMs: BigInt(upload.endTime),
          timeUsedSeconds: upload.timeUsed,
        } : {}),
        reportHtml,
        uploadStatus: targetUploadStatus,
        uploadResult: {
          ...preservedScoreSyncRev,
          ...buildUploadResultObj(finalizedSyncRevMeta),
        } as Prisma.InputJsonValue,
        attachmentResult: reportResult.body as Prisma.InputJsonValue,
      },
    });
  });
  return { saved: saved as unknown as TRun, refreshedGrant };
}

function preserveRemoteBody(existing: unknown, fallbackError: string): Prisma.InputJsonValue {
  if (existing && typeof existing === 'object' && !Array.isArray(existing)) {
    const record = existing as Record<string, unknown>;
    if (typeof record.error === 'string' && record.error) {
      return record as Prisma.InputJsonValue;
    }
    return { ...record, error: fallbackError } as Prisma.InputJsonValue;
  }
  return { error: fallbackError } as Prisma.InputJsonValue;
}

export async function safeUploadWithAutoRefresh<TRun extends { uploadStatus: string }>(
  input: UploadWithAutoRefreshInput,
): Promise<
  | { ok: true; saved: TRun; refreshedGrant: IlabGrantPayload | null }
  | { ok: false; saved: TRun; refreshedGrant: IlabGrantPayload | null; errorMessage: string; retryAfterMs?: number }
> {
  return withOriginUploadQueue(input.run.originId, async () => {
    try {
      const result = await uploadWithAutoRefreshInternal<TRun>(input);
      return { ok: true, ...result };
    } catch (error) {
      const message = error instanceof Error ? error.message : '实验空间网络回传失败。';
      const retryAtMs = error && typeof error === 'object' && 'retryAtMs' in error
        && typeof (error as { retryAtMs?: unknown }).retryAtMs === 'number'
        && Number.isFinite((error as { retryAtMs: number }).retryAtMs)
        ? (error as { retryAtMs: number }).retryAtMs
        : undefined;
      const retryAfterMs = retryAtMs !== undefined ? Math.max(1000, Math.ceil(retryAtMs - Date.now())) : undefined;
      const incomingVersion = resolveIncomingSyncVersion({
        uploadStatus: input.upload.status,
        targetUploadStatus: input.targetUploadStatus,
        uploadResultMeta: input.uploadResultMeta,
      });
      // Write site 7: catch fallback with monotonic guard
      let alreadyCompletedSameOrHigher = false;
      const saved = await guardedUpdateIlabRun(input.run.originId, incomingVersion, async (latest, tx) => {
        const persisted = resolvePersistedSyncVersion(latest);
        const latestMeta = asJsonRecord(latest.uploadResult);
        const sameVersionNonFinalizedUploaded =
          incomingVersion.stageRank < 3
          && latest.uploadStatus === 'uploaded'
          && latestMeta?.finalizedSyncPending !== true
          && !input.allowOverwriteUploaded;
        if (sameVersionNonFinalizedUploaded || isFinalizedVersionAlreadySynced(latest, incomingVersion)) {
          alreadyCompletedSameOrHigher = true;
          return null;
        }
        if (latest.uploadStatus === 'uploaded') {
          const allowOverwrite = Boolean(input.allowOverwriteUploaded) || incomingVersion.stageRank === 3;
          if (!allowOverwrite) return null;
          return tx.ilabExperimentRun.update({
            where: { id: latest.id },
            data: {
              uploadResult: {
                ...(latestMeta ?? {}),
                finalizedSyncPending: true,
                finalizedTargetScore: input.upload.score,
                error: message,
              } as Prisma.InputJsonValue,
            },
          });
        }
        const keepScoreUploaded = latest.uploadStatus === 'score-uploaded'
          && (!input.forceReupload || latest.status === input.upload.status || persisted.stageRank >= incomingVersion.stageRank);
        const nextUploadStatus = keepScoreUploaded ? 'score-uploaded' : 'failed';
        return tx.ilabExperimentRun.update({
          where: { id: latest.id },
          data: {
            ...(nextUploadStatus === 'failed' ? {
              score: input.upload.score,
              endTimeMs: BigInt(input.upload.endTime),
              timeUsedSeconds: input.upload.timeUsed,
            } : {}),
            reportHtml: input.reportHtml,
            uploadStatus: nextUploadStatus,
            ...(nextUploadStatus === 'score-uploaded'
              ? { attachmentResult: preserveRemoteBody(latest.attachmentResult, message) }
              : { uploadResult: preserveRemoteBody(latest.uploadResult, message) }),
          },
        });
      });
      if (alreadyCompletedSameOrHigher || (!input.allowOverwriteUploaded && incomingVersion.stageRank < 3 && saved.uploadStatus === 'uploaded')) {
        return { ok: true, saved: saved as unknown as TRun, refreshedGrant: null };
      }
      return {
        ok: false,
        saved: saved as unknown as TRun,
        refreshedGrant: error instanceof IlabUploadRejected ? error.refreshedGrant : null,
        errorMessage: message,
        ...(retryAfterMs !== undefined ? { retryAfterMs } : {}),
      };
    }
  });
}
