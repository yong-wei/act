import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { VesselSession, VesselSessionFrame, VesselSessionInput } from '@/lib/control-engine/vessel-session';
import type { VesselRunEvidence } from '@/features/simulations/run-evidence';
import { VesselCourseWorkspace } from '@/features/simulations/course-workspace';

const mocks = vi.hoisted(() => ({create:vi.fn(),save:vi.fn()}));
vi.mock('@/lib/control-engine/vessel-session', () => ({createVesselSimulationSessionBrowser:mocks.create}));
vi.mock('@/features/simulations/local-evidence-store', () => ({saveRunEvidence:mocks.save}));
vi.mock('@/resources/simulations/experiments/student-analysis', () => ({
  evaluateVesselHeadingRun: vi.fn(() => ({ metrics: {}, parameters: {} })),
}));

const input: VesselSessionInput = {controlMode:'manual',pid:{kp:0,ki:0,kd:0},targetHeadingDeg:0,
  feedback:'measurement',actuators:{shafts:[],surfaces:[]}};
const plan = {scopeKey:'lifecycle-fixture',courseKey:'lng' as const,courseVersion:'fixture',stepSequence:6,
  durationS:1200,configuration:{}};
let revision:number;
let stored:(VesselRunEvidence & {revision:number})|undefined;

function sessionFixture() {
  const frame = {timeS:0,controllerTicks:0,input,parameterHash:'fixture',parameters:{},controlSamples:[],samples:[]} as unknown as VesselSessionFrame;
  return {read:vi.fn(() => frame),advance:vi.fn(() => frame),setPaused:vi.fn(),
    snapshot:vi.fn(() => 'opaque-lifecycle-checkpoint'),restore:vi.fn(),reset:vi.fn(),dispose:vi.fn()} satisfies VesselSession;
}

beforeEach(() => {
  mocks.create.mockReset();mocks.save.mockReset();revision=0;stored=undefined;
  mocks.create.mockImplementation(async () => sessionFixture());
  mocks.save.mockImplementation(async (run:VesselRunEvidence,expectedRevision:number) => {
    if (expectedRevision !== revision) throw new Error('revision conflict');
    revision++;
    stored={...run,revision};
    return revision;
  });
});

describe('原页面运行的释放与恢复', () => {
  it('暂停后读取的版本可以继续保存，释放已暂停实例不会再次推进版本', async () => {
    const firstSession = sessionFixture();
    mocks.create.mockResolvedValueOnce(firstSession);
    const first=await VesselCourseWorkspace.open(plan);
    await first.start('run','lifecycle fixture',input);
    firstSession.read().timeS = 1;
    first.advance(1 / 60, input);
    await first.pause();
    const saved=stored!;
    const restoredSession = sessionFixture();
    mocks.create.mockResolvedValueOnce(restoredSession);
    const restored=await VesselCourseWorkspace.open(plan,saved);
    await first.dispose();
    expect(revision).toBe(saved.revision);
    await restored.start('run','lifecycle fixture',input);
    restoredSession.read().timeS = 2;
    restored.advance(1 / 60, input);
    await expect(restored.pause()).resolves.toBeUndefined();
    expect(revision).toBe(saved.revision+1);
    await restored.dispose();
  });

  it('重入释放等待同一次保存，未启动的恢复实例释放后保持原版本', async () => {
    const firstSession = sessionFixture();
    mocks.create.mockResolvedValueOnce(firstSession);
    const first=await VesselCourseWorkspace.open(plan);
    await first.start('run','lifecycle fixture',input);
    firstSession.read().timeS = 1;
    first.advance(1 / 60, input);
    const save=mocks.save.getMockImplementation()!;
    let release!: () => void;
    let markWriting!: () => void;
    const writing = new Promise<void>((resolve) => { markWriting = resolve; });
    mocks.save.mockImplementationOnce(async (...args: unknown[]) => {
      await new Promise<void>((resolve) => { release = resolve; markWriting(); });
      return save(...args);
    });
    const disposing=first.dispose();
    expect(first.dispose()).toBe(disposing);
    await writing;
    expect(first.session.dispose).not.toHaveBeenCalled();
    release();await disposing;
    expect(first.session.dispose).toHaveBeenCalledTimes(1);
    expect(revision).toBe(2);
    const restored=await VesselCourseWorkspace.open(plan,stored!);
    await restored.dispose();await restored.dispose();
    expect(revision).toBe(2);
    expect(restored.session.dispose).toHaveBeenCalledTimes(1);
    await expect(restored.start('run','lifecycle fixture',input)).rejects.toThrow('运行已释放');
  });

  it('终态落盘失败时重试同一终态，版本只在成功后推进', async () => {
    const session = sessionFixture();
    mocks.create.mockResolvedValueOnce(session);
    const course = await VesselCourseWorkspace.open({ ...plan, durationS: 10 });
    await course.start('retry-final', '记录落盘重试', input);
    const error = new DOMException('transient write abort', 'AbortError');
    mocks.save.mockRejectedValueOnce(error);
    session.advance.mockImplementationOnce(() => {
      session.read().timeS = 10;
      return session.read();
    });
    await expect(course.advance(1 / 60, input).saved).rejects.toBe(error);
    expect(revision).toBe(1);

    await course.pause();
    expect(revision).toBe(2);
    expect(stored).toMatchObject({ lastTimeS: 10, stopReason: 'duration' });
    expect(stored?.stoppedAtMs).not.toBeNull();
    await course.dispose();
    expect(revision).toBe(2);
  });

  it('实际航次到达即停止记录，重载后保持终止状态', async () => {
    const session = sessionFixture();
    const frame = session.read();
    mocks.create.mockResolvedValueOnce(session);
    const course = await VesselCourseWorkspace.open({...plan,courseKey:'container',stepSequence:11});
    await course.start('voyage-run','actual voyage fixture',input);
    frame.timeS = 750;
    frame.containerVoyage = {progress:{termination:{reason:'arrived',timeS:750,finalWaterSpeedMps:8}}} as VesselSessionFrame['containerVoyage'];
    const result = course.advance(1/60,input);
    await result.saved;
    expect(course.running).toBe(false);
    expect(stored?.stopReason).toBe('arrival');
    expect(stored?.lastTimeS).toBe(750);
    expect(stored?.stoppedAtMs).not.toBeNull();
    await course.dispose();
  });

  it('破冰任务以实际北向800m到达，600秒窗口不会被强行补齐', async () => {
    const session = sessionFixture();
    const frame = session.read();
    mocks.create.mockResolvedValueOnce(session);
    const course = await VesselCourseWorkspace.open({ ...plan, courseKey: 'icebreaker', stepSequence: 11, durationS: 600 });
    await course.start('ice-run', '实际到达验证', input);
    frame.timeS = 590;
    frame.truth = { position_ned: [800, 0, 0] } as VesselSessionFrame['truth'];
    const result = course.advance(1 / 60, input);
    await result.saved;
    expect(course.running).toBe(false);
    expect(stored?.stopReason).toBe('arrival');
    expect(stored?.lastTimeS).toBe(590);
    await course.dispose();
  });

  it('8x 高倍速期间前序落盘未完成时跳过中间周期检查点，终态完整落盘不排队滞后', async () => {
    const session = sessionFixture();
    const frame = session.read();
    mocks.create.mockResolvedValueOnce(session);
    const course = await VesselCourseWorkspace.open({ ...plan, courseKey: 'cruise', stepSequence: 9, durationS: 600 });
    await course.start('cruise-step9-backpressure', '开启减摇鳍均方根下降但消耗电能', input);
    expect(mocks.save).toHaveBeenCalledTimes(1);

    let releasePeriodic!: () => void;
    let markWriting!: () => void;
    const writing = new Promise<void>((resolve) => { markWriting = resolve; });
    const baseSave = mocks.save.getMockImplementation()!;
    mocks.save.mockImplementationOnce(async (...args: unknown[]) => {
      await new Promise<void>((resolve) => {
        releasePeriodic = resolve;
        markWriting();
      });
      return baseSave(...args);
    });

    frame.timeS = 10;
    const r1 = course.advance(1 / 60, input);
    expect(r1.saved).not.toBeNull();
    await writing;
    expect(mocks.save).toHaveBeenCalledTimes(2);

    // 上一笔定期保存未完成时，继续跨越多个 5s（20s/30s/100s/410s）不应排队堆积中间写入
    for (const nextT of [20, 30, 100, 410]) {
      frame.timeS = nextT;
      const mid = course.advance(1 / 60, input);
      expect(mid.saved).toBeNull();
    }
    expect(mocks.save).toHaveBeenCalledTimes(2);

    // 到达终点 600s 时必须强制落盘终态，不因背压跳过结束记录
    session.advance.mockImplementationOnce(() => {
      frame.timeS = 600;
      return frame;
    });
    const finalRes = course.advance(1 / 60, input);
    expect(course.running).toBe(false);
    expect(finalRes.saved).not.toBeNull();

    releasePeriodic();
    await finalRes.saved;
    expect(mocks.save).toHaveBeenCalledTimes(3);
    expect(stored?.stopReason).toBe('duration');
    expect(stored?.lastTimeS).toBe(600);
    expect(stored?.stoppedAtMs).not.toBeNull();
    await course.dispose();
  });

  it('在 2500ms 墙钟窗口内抑制高倍速连续周期检查点写入，结束后立即释放终态提交', async () => {
    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(10_000);
    try {
      const session = sessionFixture();
      const frame = session.read();
      mocks.create.mockResolvedValueOnce(session);
      const course = await VesselCourseWorkspace.open({ ...plan, courseKey: 'cruise', stepSequence: 9, durationS: 600 });
      await course.start('cruise-step9-wallclock', '验证 2500ms 墙钟节流', input);
      expect(mocks.save).toHaveBeenCalledTimes(1);

      frame.timeS = 6;
      const firstPeriodic = course.advance(1 / 60, input);
      await firstPeriodic.saved;
      expect(mocks.save).toHaveBeenCalledTimes(2);

      nowSpy.mockReturnValue(11_000);
      frame.timeS = 15;
      expect(course.advance(1 / 60, input).saved).toBeNull();
      expect(mocks.save).toHaveBeenCalledTimes(2);

      nowSpy.mockReturnValue(12_600);
      frame.timeS = 25;
      const secondPeriodic = course.advance(1 / 60, input);
      await secondPeriodic.saved;
      expect(mocks.save).toHaveBeenCalledTimes(3);

      await course.dispose();
    } finally {
      nowSpy.mockRestore();
    }
  });

  it('运行中周期检查点跳过 session.restore 与重评估并清空 checkpointPreview，暂停后恢复完整校验预览', async () => {
    const { evaluateVesselHeadingRun } = await import('@/resources/simulations/experiments/student-analysis');
    const evalSpy = vi.mocked(evaluateVesselHeadingRun);
    evalSpy.mockClear();

    const nowSpy = vi.spyOn(Date, 'now').mockReturnValue(20_000);
    try {
      const session = sessionFixture();
      const frame = session.read();
      mocks.create.mockResolvedValueOnce(session);
      const course = await VesselCourseWorkspace.open({ ...plan, courseKey: 'cruise', stepSequence: 10, durationS: 600 });
      await course.start('cruise-step10-periodic-light', '验证运行中周期检查点跳过重校验', input);
      expect(session.restore).toHaveBeenCalledTimes(1);
      expect(evalSpy).toHaveBeenCalledTimes(1);
      expect(stored?.checkpointPreview?.recoverable).toBe(true);

      frame.timeS = 6;
      const periodic = course.advance(1 / 60, input);
      await periodic.saved;
      expect(mocks.save).toHaveBeenCalledTimes(2);
      expect(session.restore).toHaveBeenCalledTimes(1);
      expect(evalSpy).toHaveBeenCalledTimes(1);
      expect(stored?.checkpointPreview).toBeUndefined();

      await course.pause();
      expect(mocks.save).toHaveBeenCalledTimes(3);
      expect(session.restore).toHaveBeenCalledTimes(2);
      expect(evalSpy).toHaveBeenCalledTimes(2);
      expect(stored?.checkpointPreview?.recoverable).toBe(true);
      expect(stored?.checkpointPreview?.timeS).toBe(6);

      await course.dispose();
    } finally {
      nowSpy.mockRestore();
    }
  });
});
