import type { VesselLocalStepAttempt, VesselRunEvidence } from './run-evidence';
import type { VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { VesselFineStepPoint, VesselObservedSample } from '@/lib/control-engine/vessel-session';
import type { FrozenVesselStudentModel, VesselModelComparison } from '@/resources/simulations/experiments/student-analysis';
import type { VesselEvidenceProgress } from './evidence-upload';
import { fetchRecoveredRunHeader, readRecoveredRunChunks } from './run-recovery';
import {
  isLocalEvidenceDegraded,
  markLocalEvidenceDegraded,
  resetLocalEvidenceHealthForTest,
  subscribeLocalEvidenceDegraded,
} from './local-evidence-health';
export { isLocalEvidenceDegraded, subscribeLocalEvidenceDegraded };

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
  lngSettings?: import('@/resources/simulations/experiments/lng-course').LngCourseSettings;
  courseSettings?: Record<string, unknown>;
  designStudentModelId?: string;
  controls?: { mode: VesselSessionInput['controlMode']; pid: VesselSessionInput['pid'];
    manualRudderDeg: number; derivativeFilterTauS: number; integralTrackingEnabled: boolean;
    integralTrackingTimeS: number; variants: Record<number, string>; controllerSourceRunId?: string; designStudentModelId?: string };
}

let databasePromise: Promise<IDBDatabase> | null = null;

type StoredRun = Omit<VesselRunEvidence, 'trace' | 'nativeSensorSamples' | 'fineStepSamples'> & {
  revision: number; traceLength: number; nativeSampleCount: number;fineSampleCount?:number;
  uploadReceipt?:VesselEvidenceProgress & {reportClientRef:string} };
interface TraceChunk { runId: string; start: number; points: VesselRunEvidence['trace'] }
interface SensorChunk { runId: string; start: number; points: VesselObservedSample[] }
interface FineStepChunk { runId:string;start:number;points:VesselFineStepPoint[] }
export interface VesselRunSummary extends Pick<VesselRunEvidence, 'id' | 'scopeKey' | 'courseVersion' | 'stepSequence' |
  'createdAtMs' | 'stoppedAtMs' | 'lastTimeS' | 'configuration' | 'parameters' | 'initialInput' | 'stopReason' | 'controllerSourceRunId' | 'designStudentModelId' | 'courseSettings' | 'dredgerModeEvents'> {
  durationS: number;
  sampleCount: number;
  finalInput?:VesselSessionInput;
  uploadedToReportRef?:string;
  remoteOnly?: boolean;
  stopReason: VesselRunEvidence['stopReason'];
}

export interface VesselRunArchive extends VesselRunSummary {
  courseKey: VesselRunEvidence['courseKey'];
  parameterHash: string;
  uploadReceipt?: VesselEvidenceProgress & { reportClientRef: string };
}

const pendingRecovery = new Map<string, Promise<(VesselRunEvidence & { revision: number }) | undefined>>();

interface MemoryEvidenceStore {
  runs: Map<string, StoredRun>;
  archivedRuns: Map<string, VesselRunArchive>;
  traceChunks: Map<string, Map<number, TraceChunk>>;
  sensorChunks: Map<string, Map<number, SensorChunk>>;
  fineStepChunks: Map<string, Map<number, FineStepChunk>>;
  drafts: Map<string, VesselExperimentDraft>;
  stepDrafts: Map<string, VesselExperimentDraft>;
  models: Map<string, FrozenVesselStudentModel>;
  comparisons: Map<string, VesselModelComparison>;
  attempts: Map<string, VesselLocalStepAttempt>;
}

function createMemoryStore(): MemoryEvidenceStore {
  return {
    runs: new Map(),
    archivedRuns: new Map(),
    traceChunks: new Map(),
    sensorChunks: new Map(),
    fineStepChunks: new Map(),
    drafts: new Map(),
    stepDrafts: new Map(),
    models: new Map(),
    comparisons: new Map(),
    attempts: new Map(),
  };
}

let memoryStore = createMemoryStore();

function stepDraftMemoryKey(scopeKey: string, stepSequence: number): string {
  return `${scopeKey}\0${stepSequence}`;
}

function notifyDegraded(): void {
  databasePromise = null;
  markLocalEvidenceDegraded();
}

export function __resetLocalEvidenceStoreForTest(): void {
  databasePromise = null;
  resetLocalEvidenceHealthForTest();
  memoryStore = createMemoryStore();
}

class EvidenceDomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'EvidenceDomainError';
  }
}

function isRecoverableIdbError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { name?: unknown; message?: unknown };
  const name = typeof err.name === 'string' ? err.name : '';
  const message = typeof err.message === 'string' ? err.message : '';
  return (
    name === 'InvalidStateError' ||
    name === 'AbortError' ||
    name === 'TransactionInactiveError' ||
    name === 'UnknownError' ||
    name === 'QuotaExceededError' ||
    name === 'SecurityError' ||
    /connection is closing|database connection|closing|not available|indexedDB/i.test(message)
  );
}

function openEvidenceDatabase(): Promise<IDBDatabase> {
  if (typeof indexedDB === 'undefined') {
    return Promise.reject(new Error('indexedDB unavailable'));
  }
  if (databasePromise) return databasePromise;
  databasePromise = new Promise((resolve, reject) => {
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open('act-vessel-experiment-v2', 7);
    } catch (error) {
      databasePromise = null;
      reject(error);
      return;
    }
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains('runs')) {
        const runs = request.result.createObjectStore('runs', { keyPath: 'id' });
        runs.createIndex('scopeKey', 'scopeKey');
        const chunks = request.result.createObjectStore('trace-chunks', { keyPath: ['runId', 'start'] });
        chunks.createIndex('runId', 'runId');
        request.result.createObjectStore('drafts', { keyPath: 'scopeKey' });
      }
      for (const name of ['models', 'comparisons', 'attempts']) {
        if (!request.result.objectStoreNames.contains(name)) {
          request.result.createObjectStore(name, { keyPath: 'id' }).createIndex('scopeKey', 'scopeKey');
        }
      }
      if (!request.result.objectStoreNames.contains('sensor-chunks')) {
        request.result.createObjectStore('sensor-chunks', { keyPath: ['runId','start'] }).createIndex('runId','runId');
      }
      if (!request.result.objectStoreNames.contains('fine-step-chunks')) {
        request.result.createObjectStore('fine-step-chunks',{keyPath:['runId','start']}).createIndex('runId','runId');
      }
      if (!request.result.objectStoreNames.contains('step-drafts')) {
        request.result.createObjectStore('step-drafts',{keyPath:['scopeKey','stepSequence']});
      }
      if (!request.result.objectStoreNames.contains('archived-runs')) {
        request.result.createObjectStore('archived-runs', { keyPath: 'id' }).createIndex('scopeKey', 'scopeKey');
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
        databasePromise = null;
      };
      db.onclose = () => {
        databasePromise = null;
      };
      resolve(db);
    };
    request.onerror = () => {
      databasePromise = null;
      reject(request.error ?? new Error('本机实验记录暂时无法打开。'));
    };
    request.onblocked = () => {
      databasePromise = null;
      reject(new Error('另一页面正在更新本机实验记录，请关闭该页面后重试。'));
    };
  });
  void databasePromise.catch(() => { databasePromise = null; });
  return databasePromise;
}

async function runIdbOperation<T>(
  op: (db: IDBDatabase) => Promise<T>,
  fallback: () => Promise<T> | T,
): Promise<T> {
  if (isLocalEvidenceDegraded() || typeof indexedDB === 'undefined') {
    notifyDegraded();
    return await fallback();
  }
  try {
    const db = await openEvidenceDatabase();
    return await op(db);
  } catch (error) {
    if (error instanceof EvidenceDomainError) {
      throw new Error(error.message);
    }
    if (!isRecoverableIdbError(error)) {
      notifyDegraded();
      return await fallback();
    }
    databasePromise = null;
    try {
      const db = await openEvidenceDatabase();
      return await op(db);
    } catch (retryError) {
      if (retryError instanceof EvidenceDomainError) {
        throw new Error(retryError.message);
      }
      notifyDegraded();
      return await fallback();
    }
  }
}

function readFromMemory<T>(store: string, key: IDBValidKey): T | undefined {
  if (store === 'drafts') return memoryStore.drafts.get(String(key)) as T | undefined;
  if (store === 'step-drafts' && Array.isArray(key)) {
    return memoryStore.stepDrafts.get(stepDraftMemoryKey(String(key[0]), Number(key[1]))) as T | undefined;
  }
  if (store === 'runs') return memoryStore.runs.get(String(key)) as T | undefined;
  if (store === 'archived-runs') return memoryStore.archivedRuns.get(String(key)) as T | undefined;
  if (store === 'models') return memoryStore.models.get(String(key)) as T | undefined;
  if (store === 'comparisons') return memoryStore.comparisons.get(String(key)) as T | undefined;
  if (store === 'attempts') return memoryStore.attempts.get(String(key)) as T | undefined;
  return undefined;
}

function putToMemory(store: string, value: unknown): void {
  if (store === 'drafts') {
    const draft = value as VesselExperimentDraft;
    memoryStore.drafts.set(draft.scopeKey, draft);
    return;
  }
  if (store === 'step-drafts') {
    const draft = value as VesselExperimentDraft;
    memoryStore.stepDrafts.set(stepDraftMemoryKey(draft.scopeKey, draft.stepSequence), draft);
    return;
  }
  if (store === 'archived-runs') {
    const archive = value as VesselRunArchive;
    memoryStore.archivedRuns.set(archive.id, archive);
    return;
  }
  if (store === 'models') {
    const model = value as FrozenVesselStudentModel;
    memoryStore.models.set(model.id, model);
    return;
  }
  if (store === 'comparisons') {
    const comp = value as VesselModelComparison;
    memoryStore.comparisons.set(comp.id, comp);
    return;
  }
  if (store === 'attempts') {
    const attempt = value as VesselLocalStepAttempt;
    memoryStore.attempts.set(attempt.id, attempt);
  }
}

async function read<T>(store: string, key: IDBValidKey): Promise<T | undefined> {
  return runIdbOperation(
    (db) => new Promise((resolve, reject) => {
      try {
        const request = db.transaction(store, 'readonly').objectStore(store).get(key);
        request.onsuccess = () => resolve(request.result as T | undefined);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => readFromMemory<T>(store, key),
  );
}

async function put(store: string, value: unknown): Promise<void> {
  return runIdbOperation(
    (db) => new Promise((resolve, reject) => {
      try {
        const transaction = db.transaction(store, 'readwrite');
        transaction.objectStore(store).put(value);
        transaction.oncomplete = () => resolve();
        transaction.onerror = () => reject(transaction.error ?? new Error('本机实验记录保存失败。'));
        transaction.onabort = () => reject(transaction.error ?? new Error('本机实验记录保存已中断。'));
      } catch (error) {
        reject(error);
      }
    }),
    () => {
      putToMemory(store, value);
    },
  );
}

export function readExperimentDraft(scopeKey: string) {
  return read<VesselExperimentDraft>('drafts', scopeKey);
}

export function readStepExperimentDraft(scopeKey:string,stepSequence:number) {
  return read<VesselExperimentDraft>('step-drafts',[scopeKey,stepSequence]);
}

export function readRunEvidenceHeader(id: string) {
  return read<StoredRun>('runs', id);
}

export function saveRunArchive(run: VesselRunArchive) {
  return put('archived-runs', run);
}

async function recoverArchivedRun(archive: VesselRunArchive) {
  const header = await fetchRecoveredRunHeader(archive.id);
  if (header.id !== archive.id || header.courseKey !== archive.courseKey || header.parameterHash !== archive.parameterHash
    || header.uploadReceipt?.reportClientRef !== archive.uploadReceipt?.reportClientRef || header.resumable === false) {
    throw new Error('云端记录与所选实验不一致，请重新读取进度。');
  }
  const { uploadReceipt, resumable: _resumable, ...run } = await readRecoveredRunChunks(header);
  const revision = await saveRunEvidence({ ...run, scopeKey: archive.scopeKey }, 0);
  if (uploadReceipt) await saveRunUploadReceipt(run.id, uploadReceipt.reportClientRef, uploadReceipt);
  return { ...run, scopeKey: archive.scopeKey, revision };
}

export async function listExperimentDrafts(baseScopeKey:string):Promise<VesselExperimentDraft[]> {
  return runIdbOperation(
    (db) => new Promise((resolve,reject)=> {
      try {
        const request = db.transaction('drafts','readonly').objectStore('drafts').getAll();
        request.onsuccess = () => resolve((request.result as VesselExperimentDraft[])
          .filter((draft)=>draft.scopeKey === baseScopeKey || draft.scopeKey.startsWith(`${baseScopeKey}:round:`))
          .sort((a,b)=>b.updatedAtMs-a.updatedAtMs));
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => Array.from(memoryStore.drafts.values())
      .filter((draft) => draft.scopeKey === baseScopeKey || draft.scopeKey.startsWith(`${baseScopeKey}:round:`))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs),
  );
}

export async function saveExperimentDraft(draft: VesselExperimentDraft):Promise<void> {
  return runIdbOperation(
    (db) => new Promise((resolve,reject)=> {
      try {
        const tx = db.transaction(['drafts','step-drafts'],'readwrite');
        tx.objectStore('drafts').put(draft);
        tx.objectStore('step-drafts').put(draft);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => {
      memoryStore.drafts.set(draft.scopeKey, draft);
      memoryStore.stepDrafts.set(stepDraftMemoryKey(draft.scopeKey, draft.stepSequence), draft);
    },
  );
}

export async function readRunEvidence(id: string): Promise<(VesselRunEvidence & { revision: number }) | undefined> {
  if (!await readRunEvidenceHeader(id)) {
    const archive = await read<VesselRunArchive>('archived-runs', id);
    if (!archive) return undefined;
    let pending = pendingRecovery.get(id);
    if (!pending) {
      pending = recoverArchivedRun(archive).finally(() => pendingRecovery.delete(id));
      pendingRecovery.set(id, pending);
    }
    return pending;
  }
  return runIdbOperation(
    (db) => new Promise((resolve, reject) => {
      try {
        const transaction = db.transaction(['runs', 'trace-chunks', 'sensor-chunks','fine-step-chunks'], 'readonly');
        const metadata = transaction.objectStore('runs').get(id);
        const chunks = transaction.objectStore('trace-chunks').index('runId').getAll(id);
        const sensorChunks = transaction.objectStore('sensor-chunks').index('runId').getAll(id);
        const fineChunks = transaction.objectStore('fine-step-chunks').index('runId').getAll(id);
        transaction.oncomplete = () => {
          const stored = metadata.result as StoredRun | undefined;
          if (!stored) { resolve(undefined); return; }
          const trace = (chunks.result as TraceChunk[]).sort((a, b) => a.start - b.start).flatMap((chunk) => chunk.points);
          const nativeSensorSamples = (sensorChunks.result as SensorChunk[]).sort((a,b) => a.start-b.start).flatMap((chunk) => chunk.points);
          const fineStepSamples = (fineChunks.result as FineStepChunk[]).sort((a,b)=>a.start-b.start).flatMap((chunk)=>chunk.points);
          if (trace.length !== stored.traceLength || nativeSensorSamples.length !== (stored.nativeSampleCount ?? 0)
            || fineStepSamples.length !== (stored.fineSampleCount ?? 0)) {
            reject(new EvidenceDomainError('本机运行的采样记录不完整。')); return;
          }
          resolve({ ...stored, trace, nativeSensorSamples, fineStepSamples });
        };
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(transaction.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => {
      const stored = memoryStore.runs.get(id);
      if (!stored) return undefined;
      const trace = Array.from(memoryStore.traceChunks.get(id)?.values() ?? []).sort((a, b) => a.start - b.start).flatMap((c) => c.points);
      const nativeSensorSamples = Array.from(memoryStore.sensorChunks.get(id)?.values() ?? []).sort((a, b) => a.start - b.start).flatMap((c) => c.points);
      const fineStepSamples = Array.from(memoryStore.fineStepChunks.get(id)?.values() ?? []).sort((a, b) => a.start - b.start).flatMap((c) => c.points);
      if (trace.length !== stored.traceLength || nativeSensorSamples.length !== (stored.nativeSampleCount ?? 0)
        || fineStepSamples.length !== (stored.fineSampleCount ?? 0)) {
        throw new Error('本机运行的采样记录不完整。');
      }
      return { ...stored, trace, nativeSensorSamples, fineStepSamples };
    },
  );
}

function saveRunEvidenceToMemory(run: VesselRunEvidence, expectedRevision: number): number {
  const previous = memoryStore.runs.get(run.id);
  const priorLength = previous?.traceLength ?? 0;
  const priorNativeCount = previous?.nativeSampleCount ?? 0;
  const priorFineCount = previous?.fineSampleCount ?? 0;
  const scopeMatches =
    previous?.scopeKey === run.scopeKey ||
    Boolean(
      previous &&
      run.courseKey === 'destroyer' &&
      previous.scopeKey.replace(':destroyer:', ':destroyer-course:') === run.scopeKey,
    );
  if ((previous?.revision ?? 0) !== expectedRevision || priorLength > run.trace.length
    || priorNativeCount > run.nativeSensorSamples.length
    || priorFineCount > (run.fineStepSamples?.length ?? 0)
    || (previous && (!scopeMatches || previous.parameterHash !== run.parameterHash))) {
    throw new Error('这次运行已在另一页面更新，请重新读取记录后继续。');
  }
  if (run.trace.length > priorLength) {
    const map = memoryStore.traceChunks.get(run.id) ?? new Map<number, TraceChunk>();
    map.set(priorLength, { runId: run.id, start: priorLength, points: run.trace.slice(priorLength) });
    memoryStore.traceChunks.set(run.id, map);
  }
  if (run.nativeSensorSamples.length > priorNativeCount) {
    const map = memoryStore.sensorChunks.get(run.id) ?? new Map<number, SensorChunk>();
    map.set(priorNativeCount, { runId: run.id, start: priorNativeCount, points: run.nativeSensorSamples.slice(priorNativeCount) });
    memoryStore.sensorChunks.set(run.id, map);
  }
  if ((run.fineStepSamples?.length ?? 0) > priorFineCount) {
    const map = memoryStore.fineStepChunks.get(run.id) ?? new Map<number, FineStepChunk>();
    map.set(priorFineCount, { runId: run.id, start: priorFineCount, points: run.fineStepSamples!.slice(priorFineCount) });
    memoryStore.fineStepChunks.set(run.id, map);
  }
  const { trace, nativeSensorSamples, fineStepSamples, ...metadata } = run;
  memoryStore.runs.set(run.id, {
    ...metadata,
    revision: expectedRevision + 1,
    traceLength: trace.length,
    nativeSampleCount: nativeSensorSamples.length,
    fineSampleCount: fineStepSamples?.length ?? 0,
    uploadReceipt: previous?.uploadReceipt,
  });
  return expectedRevision + 1;
}

export async function saveRunEvidence(run: VesselRunEvidence, expectedRevision: number): Promise<number> {
  return runIdbOperation(
    (db) => new Promise((resolve, reject) => {
      try {
        const transaction = db.transaction(['runs', 'trace-chunks', 'sensor-chunks','fine-step-chunks'], 'readwrite');
        const runs = transaction.objectStore('runs');
        const request = runs.get(run.id);
        let conflict: Error | null = null;
        request.onsuccess = () => {
          const previous = request.result as StoredRun | undefined;
          const priorLength = previous?.traceLength ?? 0;
          const priorNativeCount = previous?.nativeSampleCount ?? 0;
          const priorFineCount = previous?.fineSampleCount ?? 0;
          const scopeMatches =
            previous?.scopeKey === run.scopeKey ||
            Boolean(
              previous &&
              run.courseKey === 'destroyer' &&
              previous.scopeKey.replace(':destroyer:', ':destroyer-course:') === run.scopeKey,
            );
          if ((previous?.revision ?? 0) !== expectedRevision || priorLength > run.trace.length
            || priorNativeCount > run.nativeSensorSamples.length
            || priorFineCount > (run.fineStepSamples?.length ?? 0)
            || (previous && (!scopeMatches || previous.parameterHash !== run.parameterHash))) {
            conflict = new EvidenceDomainError('这次运行已在另一页面更新，请重新读取记录后继续。');
            transaction.abort();
            return;
          }
          if (run.trace.length > priorLength) transaction.objectStore('trace-chunks').put({
            runId: run.id, start: priorLength, points: run.trace.slice(priorLength),
          } satisfies TraceChunk);
          if (run.nativeSensorSamples.length > priorNativeCount) transaction.objectStore('sensor-chunks').put({
            runId: run.id, start: priorNativeCount, points: run.nativeSensorSamples.slice(priorNativeCount),
          } satisfies SensorChunk);
          if ((run.fineStepSamples?.length ?? 0) > priorFineCount) transaction.objectStore('fine-step-chunks').put({
            runId:run.id,start:priorFineCount,points:run.fineStepSamples!.slice(priorFineCount),
          } satisfies FineStepChunk);
          const { trace, nativeSensorSamples, fineStepSamples, ...metadata } = run;
          runs.put({ ...metadata, revision: expectedRevision + 1, traceLength: trace.length,
            nativeSampleCount: nativeSensorSamples.length,fineSampleCount:fineStepSamples?.length ?? 0,
            uploadReceipt:previous?.uploadReceipt } satisfies StoredRun);
        };
        transaction.oncomplete = () => resolve(expectedRevision + 1);
        transaction.onerror = () => reject(transaction.error);
        transaction.onabort = () => reject(conflict ?? transaction.error ?? new Error('本机运行保存已中断。'));
      } catch (error) {
        reject(error);
      }
    }),
    () => saveRunEvidenceToMemory(run, expectedRevision),
  );
}

function summarizeRuns(archives: VesselRunArchive[], storedRuns: StoredRun[]): VesselRunSummary[] {
  const storedIds = new Set(storedRuns.map((run) => run.id));
  return [...archives.filter((run) => !storedIds.has(run.id)), ...storedRuns.map((run) => ({
    id: run.id, stepSequence: run.stepSequence, createdAtMs: run.createdAtMs, stoppedAtMs: run.stoppedAtMs,
    durationS: run.lastTimeS,
    sampleCount: run.traceLength, stopReason: run.stopReason,
    finalInput:run.changes.at(-1)?.input ?? run.initialInput,
    scopeKey: run.scopeKey, courseVersion: run.courseVersion, lastTimeS: run.lastTimeS,
    configuration: run.configuration, parameters: run.parameters, initialInput: run.initialInput, controllerSourceRunId: run.controllerSourceRunId,designStudentModelId:run.designStudentModelId,
    courseSettings:run.courseSettings,
    dredgerModeEvents:run.dredgerModeEvents,
    uploadedToReportRef:run.stoppedAtMs !== null && run.uploadReceipt
      && (['completed','failed'].includes(run.uploadReceipt.status) || run.uploadReceipt.savedReason === run.stopReason)
      && run.uploadReceipt.controlCount === run.traceLength
      && run.uploadReceipt.nativeCount === run.nativeSampleCount && (run.uploadReceipt.fineCount ?? 0) === (run.fineSampleCount ?? 0)
      && Math.abs(run.uploadReceipt.lastTimeS-run.lastTimeS) < 1e-7 ? run.uploadReceipt.reportClientRef : undefined,
  }))].sort((a, b) => b.createdAtMs - a.createdAtMs);
}

export async function listRunEvidence(scopeKey: string): Promise<VesselRunSummary[]> {
  return runIdbOperation(
    async (db) => {
      const archives = await new Promise<VesselRunArchive[]>((resolve, reject) => {
        try {
          const request = db.transaction('archived-runs', 'readonly').objectStore('archived-runs').index('scopeKey').getAll(scopeKey);
          request.onsuccess = () => resolve(request.result as VesselRunArchive[]);
          request.onerror = () => reject(request.error);
        } catch (error) {
          reject(error);
        }
      });
      return new Promise<VesselRunSummary[]>((resolve, reject) => {
        try {
          const request = db.transaction('runs', 'readonly').objectStore('runs').index('scopeKey').getAll(scopeKey);
          request.onsuccess = () => resolve(summarizeRuns(archives, request.result as StoredRun[]));
          request.onerror = () => reject(request.error);
        } catch (error) {
          reject(error);
        }
      });
    },
    () => {
      const archives = Array.from(memoryStore.archivedRuns.values()).filter((a) => a.scopeKey === scopeKey);
      const storedRuns = Array.from(memoryStore.runs.values()).filter((r) => r.scopeKey === scopeKey);
      return summarizeRuns(archives, storedRuns);
    },
  );
}

export async function saveRunUploadReceipt(runId:string,reportClientRef:string,receipt:VesselEvidenceProgress):Promise<void> {
  return runIdbOperation(
    (db) => new Promise((resolve,reject)=> {
      try {
        const tx = db.transaction('runs','readwrite');
        const store = tx.objectStore('runs');
        const request = store.get(runId);
        let failure:Error | null = null;
        request.onsuccess = () => {
          const run = request.result as StoredRun | undefined;
          if (!run || receipt.runRef !== runId || receipt.controlCount > run.traceLength
            || receipt.nativeCount > run.nativeSampleCount || (receipt.fineCount ?? 0) > (run.fineSampleCount ?? 0)) {
            failure = new EvidenceDomainError('上传回执超出本机保存的记录，请读取最新进度后重试。');tx.abort();return;
          }
          store.put({...run,uploadReceipt:{...receipt,reportClientRef}} satisfies StoredRun);
        };
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(failure ?? tx.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => {
      const run = memoryStore.runs.get(runId);
      if (!run || receipt.runRef !== runId || receipt.controlCount > run.traceLength
        || receipt.nativeCount > run.nativeSampleCount || (receipt.fineCount ?? 0) > (run.fineSampleCount ?? 0)) {
        throw new Error('上传回执超出本机保存的记录，请读取最新进度后重试。');
      }
      memoryStore.runs.set(runId, { ...run, uploadReceipt: { ...receipt, reportClientRef } });
    },
  );
}

async function listByScope<T extends { scopeKey: string }>(store: 'models' | 'comparisons' | 'attempts', scopeKey: string): Promise<T[]> {
  return runIdbOperation(
    (db) => new Promise((resolve, reject) => {
      try {
        const request = db.transaction(store, 'readonly').objectStore(store).index('scopeKey').getAll(scopeKey);
        request.onsuccess = () => resolve(request.result as T[]);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    }),
    () => {
      if (store === 'models') {
        return Array.from(memoryStore.models.values()).filter((item) => item.scopeKey === scopeKey) as unknown as T[];
      }
      if (store === 'comparisons') {
        return Array.from(memoryStore.comparisons.values()).filter((item) => item.scopeKey === scopeKey) as unknown as T[];
      }
      return Array.from(memoryStore.attempts.values()).filter((item) => item.scopeKey === scopeKey) as unknown as T[];
    },
  );
}

export const saveFrozenStudentModel = (model: FrozenVesselStudentModel) => put('models', model);
export const listFrozenStudentModels = async (scopeKey: string) =>
  (await listByScope<FrozenVesselStudentModel>('models', scopeKey)).sort((a,b) => a.createdAtMs-b.createdAtMs);
export const saveModelComparison = (comparison: VesselModelComparison) => put('comparisons', comparison);
export const listModelComparisons = (scopeKey: string) => listByScope<VesselModelComparison>('comparisons', scopeKey);
export const saveLocalStepAttempt = (attempt: VesselLocalStepAttempt) => put('attempts', attempt);
export const listLocalStepAttempts = (scopeKey: string) => listByScope<VesselLocalStepAttempt>('attempts', scopeKey);
