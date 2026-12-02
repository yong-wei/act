import type { VesselSession, VesselSessionFrame } from '@/lib/control-engine/vessel-session';
import { saveRunEvidence } from './local-evidence-store';
import { collectVesselTracePoint, vesselDredgerModeEvents, type VesselRunEvidence } from './run-evidence';
import { evaluateVesselHeadingRun } from '@/resources/simulations/experiments/student-analysis';

const PERIODIC_SAVE_MIN_WALL_MS = 2500;

/** 每次实际运行独立保存，写入按版本顺序串行提交。 */
export class VesselRunRecorder {
  readonly run: VesselRunEvidence;
  private revision: number;
  private writes: Promise<void> = Promise.resolve();
  private inFlightWrites = 0;
  private failedSnapshot: VesselRunEvidence | null = null;
  private lastPeriodicSaveRealMs = 0;
  private lastSavedTimeS: number;
  private lastInput: string;
  private lastInputRef: VesselSessionFrame['input'] | undefined;
  private hasUnsavedSamples = false;

  constructor(run: VesselRunEvidence, revision = 0) {
    this.run = run;
    this.revision = revision;
    this.lastSavedTimeS = run.lastTimeS;
    this.lastInput = JSON.stringify(run.changes.at(-1)?.input ?? run.initialInput);
  }

  append(frame: VesselSessionFrame) {
    if (this.run.stoppedAtMs !== null) throw new Error('已结束的运行不能追加采样。');
    this.hasUnsavedSamples = true;
    if (frame.input !== this.lastInputRef) {
      const inputKey = JSON.stringify(frame.input);
      if (inputKey !== this.lastInput) {
        this.run.changes.push({ timeS: this.run.lastTimeS, input: structuredClone(frame.input) });
        this.lastInput = inputKey;
      }
      this.lastInputRef = frame.input;
    }
    for (const sample of frame.controlSamples) {
      const previous = this.run.trace.at(-1);
      if (previous && sample.timeS <= previous.timeS) throw new Error('采样时间发生重复，请恢复保存的运行后继续。');
      this.run.trace.push(collectVesselTracePoint(sample, previous?.measurements ?? {}));
    }
    this.run.lastTimeS = frame.timeS;
    if (frame.cruiseComfort) this.run.cruiseComfort = frame.cruiseComfort;
    if (frame.dredger) this.run.dredgerModeEvents = vesselDredgerModeEvents(frame);
    this.run.nativeSensorSamples.push(...frame.samples);
    if (frame.fineStepSamples) {
      this.run.fineStepSamples ??= [];
      this.run.fineStepSamples.push(...frame.fineStepSamples);
    }
  }

  save(
    session: VesselSession,
    reason: VesselRunEvidence['stopReason'] = null,
    failure: string | null = null,
    options?: { periodic?: boolean },
  ) {
    // 已恢复且未执行的新标签页无需重写检查点，以免让正在使用的页面产生虚假的版本冲突。
    if (
      this.revision > 0
      && !this.hasUnsavedSamples
      && !this.failedSnapshot
      && reason === null
      && (options?.periodic === true || this.run.checkpointPreview !== undefined)
    ) return this.writes;
    this.run.checkpoint = session.snapshot();
    if (options?.periodic === true && reason === null && this.revision > 0) {
      this.run.checkpointPreview = undefined;
    } else {
      session.restore(this.run.checkpoint);
      const restored = session.read();
      if (restored.parameterHash !== this.run.parameterHash || Math.abs(restored.timeS - this.run.lastTimeS) > 1e-7
        || restored.controllerTicks !== this.run.trace.length
        || (restored.fineStepWindowSampleCount ?? 0) !== (this.run.fineStepSamples?.length ?? 0)) {
        throw new Error('本机恢复检查未通过，请保留这次运行后重试保存。');
      }
      const evaluation = evaluateVesselHeadingRun(this.run, true);
      this.run.checkpointPreview = { schema: 'act.vessel-checkpoint-preview.v1', recoverable: true,
        runtimeVersion: session.runtimeVersion, parameterHash: restored.parameterHash, timeS: restored.timeS,
        controllerTicks: restored.controllerTicks, fineCount: restored.fineStepWindowSampleCount ?? 0,
        appliedFinalInput: restored.input, ...evaluation };
    }
    if (reason !== null) {
      this.run.stopReason = reason;
      this.run.failure = failure;
      this.run.stoppedAtMs ??= Date.now();
    }
    this.hasUnsavedSamples = false;
    const snapshot: VesselRunEvidence = { ...this.run, trace: this.run.trace.slice(),
      nativeSensorSamples: this.run.nativeSensorSamples.slice(), fineStepSamples:this.run.fineStepSamples?.slice(),
      changes: this.run.changes.slice() };
    return this.enqueue(snapshot);
  }

  private enqueue(snapshot: VesselRunEvidence) {
    this.inFlightWrites += 1;
    const write = this.writes.catch(() => undefined).then(async () => {
      try {
        this.revision = await saveRunEvidence(snapshot, this.revision);
        this.lastSavedTimeS = snapshot.lastTimeS;
        this.failedSnapshot = null;
      } catch (error) {
        this.failedSnapshot = snapshot;
        throw error;
      } finally {
        this.inFlightWrites -= 1;
      }
    });
    this.writes = write;
    void write.catch(() => undefined);
    return write;
  }

  saveIfDue(session: VesselSession) {
    // 背压保护：上一笔落盘未完成时跳过周期检查点，避免 8x 倍速下 IndexedDB 串行堆积。
    // local-evidence-store 按 priorLength..trace.length 增量分片，跳过中间点不丢数据，暂停/结束时显式 save() 完整提交。
    if (this.inFlightWrites > 0) return null;
    if (this.run.lastTimeS - this.lastSavedTimeS < 5) return null;
    const nowMs = Date.now();
    if (this.lastPeriodicSaveRealMs > 0 && nowMs - this.lastPeriodicSaveRealMs < PERIODIC_SAVE_MIN_WALL_MS) {
      return null;
    }
    this.lastPeriodicSaveRealMs = nowMs;
    return this.save(session, null, null, { periodic: true });
  }

  settled() {
    return this.failedSnapshot && this.inFlightWrites === 0 ? this.enqueue(this.failedSnapshot) : this.writes;
  }
}
