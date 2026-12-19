import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';

import { buildAiData, emptyAiLedger, recordAiCall } from '@/features/ilab/ai-data';
import { describeIlabConnection, stripIlabUrlParams } from '@/features/ilab/client-grant';
import {
  readIlabGrantFromRequest,
  readStoredIlabIssuance,
  sealIlabGrant,
  toPublicGrantView,
  unsealIlabGrant,
  type IlabGrantPayload,
} from '@/features/ilab/grant-cookie';
import {
  decodeIlabTicket,
  exchangeIlabTicket,
  ilabRefreshSignature,
  ilabRefreshUrl,
  ilabSignature,
  ilabTokenUrl,
  refreshIlabAccessToken,
} from '@/features/ilab/ilab-client';
import {
  CourseUploadTimingPending,
  buildCourseStepWindows,
  resolveSafeIlabRunStartMs,
  retimeCourseUpload,
  scaleDurationsToAvailableSeconds,
  stepMetaForCourse,
} from '@/features/ilab/adapters/ilab-course-upload';
import {
  ILAB_PROJECT_TITLE,
  ILAB_VESSEL_SHORT_LABEL,
  buildIlabUploadBody,
  formatIlabProjectTitle,
  formatIlabStepTitle,
  IlabPayloadError,
  type StoredIlabStep,
} from '@/features/ilab/payload';
import { assertIlabRunOpen, IlabServiceError } from '@/features/ilab/run-lock';
import { buildSafeStepWindow } from '@/features/ilab/session-shared';

describe('ilab experiment contract', () => {
  it.each(['TimeoutError', 'AbortError'])('provides a retry message when ticket exchange raises %s', async (name) => {
    await expect(exchangeIlabTicket({
      ticket: 'retry-fixture', appId: '10000', secret: 'fixture-secret',
      baseUrl: 'https://www.ilab-x.com', devBypass: false,
      fetcher: async () => { throw new DOMException('The operation was aborted due to timeout', name); },
    })).rejects.toThrow('实验空间响应超时，请保留当前链接并刷新重试。');
  });

  it('provides a retry message for an upstream gateway failure', async () => {
    await expect(exchangeIlabTicket({
      ticket: 'retry-fixture', appId: '10000', secret: 'fixture-secret',
      baseUrl: 'https://www.ilab-x.com', devBypass: false,
      fetcher: async () => new Response('<html>Gateway timeout</html>', { status: 504 }),
    })).rejects.toThrow('实验空间服务暂不可用，请保留当前链接并稍后刷新重试。');
  });

  it('provides a retry message for a non-JSON ticket response', async () => {
    await expect(exchangeIlabTicket({
      ticket: 'retry-fixture', appId: '10000', secret: 'fixture-secret',
      baseUrl: 'https://www.ilab-x.com', devBypass: false,
      fetcher: async () => new Response('<html>Service unavailable</html>', { status: 200 }),
    })).rejects.toThrow('实验空间服务响应无法识别，请保留当前链接并稍后刷新重试。');
  });

  it('keeps the return destination visible independently of transient step feedback', () => {
    expect(describeIlabConnection('ilab-remote')).toContain('成绩与报告回传实验空间');
    expect(describeIlabConnection('local-only')).toContain('当前账号');
    expect(describeIlabConnection('dev-bypass')).toContain('联调模式');
  });
  it('builds a timed upload body and ai_data without extra fields', () => {
    const steps: StoredIlabStep[] = Array.from({ length: 12 }, (_, index) => ({
      seq: index + 1,
      title: `样本步骤 ${index + 1}`,
      startTime: 1_700_000_000_000 + index * 2_000,
      endTime: 1_700_000_000_000 + index * 2_000 + 1_000,
      timeUsed: 1,
      expectTime: 120,
      earnedPoints: 5,
      maxPoints: 5,
      repeatCount: 1,
      evaluation: '达到步骤要求。',
      scoringModel: 'sample-model',
      remarks: '契约样本。',
    }));
    const ledger = recordAiCall(emptyAiLedger(), {
      scenario: '方案校核',
      model: 'Qwen/Qwen3.5-35B-A3B',
      provider: 'SiliconFlow',
      deployment: '公有云服务',
      inputTokens: 12,
      outputTokens: 8,
      usageMissing: false,
    });
    const body = buildIlabUploadBody({
      username: 'student',
      appId: '10000',
      originId: 'dsc_test_record',
      childProjectTitle: '055型驱逐舰',
      status: 1,
      steps,
      ledger,
    });

    // 12 步样本各得 5 分：60/106 换算百分制为 57。
    expect(body.score).toBe(57);
    expect(body.steps).toHaveLength(12);
    expect(body.timeUsed).toBe((body.endTime - body.startTime) / 1000);
    for (const step of body.steps) {
      expect(step.endTime - step.startTime).toBe(step.timeUsed * 1000);
      expect(step.maxScore).toBe(100);
    }
    expect(body.ai_data).toEqual({
      ai_call_count: 1,
      ai_models_used: [{
        model: 'Qwen/Qwen3.5-35B-A3B',
        version: 'Qwen/Qwen3.5-35B-A3B',
        deployment: '公有云服务',
        provider: 'SiliconFlow',
      }],
      ai_usage_scenarios: ['方案校核'],
      ai_input_token_count: 12,
      ai_output_token_count: 8,
      ai_remark: 'token 用量来自模型服务商响应，没有估算。版本号使用模型标识，服务商未另给版本号。',
    });
    expect(Object.keys(body.ai_data)).toEqual([
      'ai_call_count',
      'ai_models_used',
      'ai_usage_scenarios',
      'ai_input_token_count',
      'ai_output_token_count',
      'ai_remark',
    ]);

    expect(() => buildIlabUploadBody({
      username: 'student',
      appId: '10000',
      originId: 'dsc_test_record',
      childProjectTitle: '055型驱逐舰',
      status: 1,
      steps: steps.slice(0, 9),
      ledger: emptyAiLedger(),
    })).toThrow(IlabPayloadError);
  });

  it('signs the decoded ticket and keeps the secret out of the request URL', () => {
    const secret = 'secret';
    expect(ilabSignature('ticket', '10000', secret)).toBe(
      createHash('md5').update('ticket10000secret', 'utf8').digest('hex').toUpperCase(),
    );
    expect(ilabSignature('ticket', '10000', secret)).toBe('32CFA3E103343FDBA86604F4060F5901');
    const url = ilabTokenUrl('http://39.105.173.29', 'a+b%2Fc', '10000', secret);
    expect(url).not.toContain(secret);
    expect(url).toContain('ticket=');
    expect(url.startsWith('http://39.105.173.29/open/api/v2/token?')).toBe(true);
  });

  it('does not invent token counts when no call was made', () => {
    expect(buildAiData(emptyAiLedger())).toMatchObject({
      ai_call_count: 0,
      ai_models_used: [],
      ai_usage_scenarios: [],
      ai_input_token_count: 0,
      ai_output_token_count: 0,
    });
  });

  it('freezes steps after the score upload even while the report is still pending', () => {
    expect(() => assertIlabRunOpen({ status: 2, uploadStatus: 'pending' })).not.toThrow();
    expect(() => assertIlabRunOpen({ status: 2, uploadStatus: 'failed' })).not.toThrow();
    expect(() => assertIlabRunOpen({ status: 2, uploadStatus: 'score-uploaded' })).toThrow(IlabServiceError);
    try {
      assertIlabRunOpen({ status: 2, uploadStatus: 'score-uploaded' });
    } catch (error) {
      expect(error).toBeInstanceOf(IlabServiceError);
      expect((error as IlabServiceError).status).toBe(409);
      expect((error as IlabServiceError).retryReport).toBe(true);
    }
    try {
      assertIlabRunOpen({ status: 1, uploadStatus: 'uploaded' });
    } catch (error) {
      expect((error as IlabServiceError).retryReport).toBe(false);
    }
  });

  const originalSecret = process.env.ILAB_SECRET;
  const originalBypass = process.env.ILAB_DEV_BYPASS;
  afterEach(() => {
    if (originalSecret === undefined) delete process.env.ILAB_SECRET;
    else process.env.ILAB_SECRET = originalSecret;
    if (originalBypass === undefined) delete process.env.ILAB_DEV_BYPASS;
    else process.env.ILAB_DEV_BYPASS = originalBypass;
  });

  it('decodes ticket once and keeps refresh signature/URL free of secrets', async () => {
    const secret = 'test-ilab-secret';
    const rawTicket = 'ab+cd/ef=12';
    const encodedTicket = 'ab%2Bcd%2Fef%3D12';
    expect(decodeIlabTicket(rawTicket)).toBe(rawTicket);
    expect(decodeIlabTicket(encodedTicket)).toBe(rawTicket);
    expect(ilabSignature(encodedTicket, '110382', secret)).toBe(
      ilabSignature(rawTicket, '110382', secret),
    );
    // Double-encoded literals only decode a single layer so valid % characters are preserved.
    expect(decodeIlabTicket('a%252Bb')).toBe('a%2Bb');

    const refreshSig = ilabRefreshSignature('tok+1/2=3', '110382', secret);
    expect(refreshSig).toBe(
      createHash('md5').update('tok+1/2=3110382test-ilab-secret', 'utf8').digest('hex').toUpperCase(),
    );
    const refreshUrl = ilabRefreshUrl('https://www.ilab-x.com/', 'tok%2B1%2F2%3D3', '110382', secret);
    expect(refreshUrl).toContain('/open/api/v2/token/refresh?');
    expect(refreshUrl).toContain('access_token=tok%2B1%2F2%3D3');
    expect(refreshUrl).toContain('appid=110382');
    expect(refreshUrl).toContain(`signature=${refreshSig}`);
    expect(refreshUrl).not.toContain(secret);

    const refreshed = await refreshIlabAccessToken({
      accessToken: 'old_token',
      appId: '110382',
      secret,
      baseUrl: 'https://www.ilab-x.com',
      devBypass: false,
      fetcher: async () => new Response(JSON.stringify({
        code: 0,
        access_token: 'new_token',
        un: 'stu01',
        dis: '张三',
        expires_time: 1_900_000_000_000,
      }), { status: 200 }),
    });
    expect(refreshed).toEqual({
      accessToken: 'new_token',
      username: 'stu01',
      displayName: '张三',
      createdAtMs: null,
      expiresAtMs: 1_900_000_000_000,
      bypass: false,
    });

    await expect(refreshIlabAccessToken({
      accessToken: 'old_token',
      appId: '110382',
      secret,
      baseUrl: 'https://www.ilab-x.com',
      devBypass: false,
      fetcher: async () => new Response(JSON.stringify({ code: 3, msg: '失效' }), { status: 200 }),
    })).rejects.toThrow('失效');
  });

  it('seals, verifies, expires, and strips sensitive fields from the iLab grant cookie', () => {
    process.env.ILAB_SECRET = 'contract-test-cookie-secret-value';
    process.env.ILAB_DEV_BYPASS = '0';
    const issuedAtMs = 1_750_000_000_000;
    const payload: IlabGrantPayload = {
      v: 1,
      appId: '110382',
      username: '2026001',
      displayName: '李四',
      accessToken: 'super-secret-access-token',
      issuedAtMs,
      expiresAtMs: issuedAtMs + 7_200_000,
      bypass: false,
    };

    const sealed = sealIlabGrant(payload);
    expect(unsealIlabGrant(sealed, issuedAtMs + 1_000)).toEqual(payload);
    // Hard TTL of 72h must expire the grant.
    expect(unsealIlabGrant(sealed, issuedAtMs + 72 * 60 * 60 * 1000 + 1)).toBeNull();
    // Tampering with ciphertext must fail authentication.
    const parts = sealed.split('.');
    parts[3] = `${parts[3].slice(0, -1)}${parts[3].endsWith('A') ? 'B' : 'A'}`;
    expect(unsealIlabGrant(parts.join('.'), issuedAtMs + 1_000)).toBeNull();

    const publicView = toPublicGrantView(payload);
    expect(publicView).toEqual({
      connected: true,
      displayName: '李四',
      expiresAtMs: issuedAtMs + 7_200_000,
      bypass: false,
    });
    expect(JSON.stringify(publicView)).not.toContain('super-secret-access-token');
    expect(JSON.stringify(publicView)).not.toContain('2026001');

    const request = new Request('https://act.just.edu.cn/api/ilab/grant', {
      headers: { cookie: `other=1; act_ilab_grant=${encodeURIComponent(sealed)}` },
    });
    expect(readIlabGrantFromRequest(request, issuedAtMs + 1_000)).toEqual(payload);

    expect(stripIlabUrlParams('/simulations', '?ticket=abc%2B1&token=legacy&compat=virtual-lab')).toBe(
      '/simulations?compat=virtual-lab',
    );
    expect(stripIlabUrlParams('/simulations/destroyer', '?ticket=abc')).toBe('/simulations/destroyer');
  });

  it('keeps the top-level start/end envelope when step 1 is redone after step 2', () => {
    const runStartTimeMs = 1_750_000_000_000n;
    const step2Window = buildSafeStepWindow({
      startedAtMs: 1_750_000_005_000,
      runStartTimeMs,
      existingSteps: [],
      seq: 2,
      nowMs: 1_750_000_008_000,
    });
    const step1RedoWindow = buildSafeStepWindow({
      startedAtMs: 1_750_000_010_000,
      runStartTimeMs,
      existingSteps: [{ seq: 2, startTime: step2Window.startTime, endTime: step2Window.endTime }],
      seq: 1,
      nowMs: 1_750_000_012_000,
    });
    const steps: StoredIlabStep[] = [
      {
        seq: 1,
        title: '第一步重做',
        ...step1RedoWindow,
        expectTime: 120,
        earnedPoints: 5,
        maxPoints: 5,
        repeatCount: 2,
        evaluation: '达标',
        scoringModel: '对照曲线读数',
        remarks: '重做。',
      },
      {
        seq: 2,
        title: '第二步',
        ...step2Window,
        expectTime: 120,
        earnedPoints: 5,
        maxPoints: 5,
        repeatCount: 1,
        evaluation: '达标',
        scoringModel: '对照曲线读数',
        remarks: '首次。',
      },
    ];
    for (let seq = 3; seq <= 12; seq += 1) {
      steps.push({
        seq,
        title: `第${seq}步`,
        startTime: 1_750_000_015_000 + seq * 2_000,
        endTime: 1_750_000_015_000 + seq * 2_000 + 1_000,
        timeUsed: 1,
        expectTime: 120,
        earnedPoints: 5,
        maxPoints: 5,
        repeatCount: 1,
        evaluation: '达标',
        scoringModel: '对照曲线读数',
        remarks: '完成。',
      });
    }

    const body = buildIlabUploadBody({
      username: 'stu',
      appId: '110382',
      originId: 'dds_test',
      title: ILAB_PROJECT_TITLE,
      childProjectTitle: '055型驱逐舰',
      status: 1,
      runStartTimeMs: Number(runStartTimeMs),
      steps,
      ledger: emptyAiLedger(),
    });
    expect(body.title).toBe(ILAB_PROJECT_TITLE);
    expect(body.startTime).toBeLessThanOrEqual(Math.min(...steps.map((s) => s.startTime)));
    expect(body.endTime).toBeGreaterThanOrEqual(Math.max(...steps.map((s) => s.endTime)));
    expect(body.startTime).toBe(Number(runStartTimeMs));
    expect(body.timeUsed).toBe(Math.round((body.endTime - body.startTime) / 1000));
  });

  it('forwards iLab environment variables in deploy/podman/deploy.sh', () => {
    const deployScript = readFileSync(resolve(process.cwd(), 'deploy/podman/deploy.sh'), 'utf8');
    const marker = 'for ilab_env_name in ILAB_BASE_URL ILAB_APP_ID ILAB_SECRET ILAB_DEV_BYPASS; do';
    const llmPos = deployScript.indexOf('APP_ENV_ARGS+=(-e LLM_SERVICE_URL="$LLM_SERVICE_URL")');
    const ilabPos = deployScript.indexOf(marker);
    const aiProviderPos = deployScript.indexOf('AI_PROVIDER_ENV_ARGS=()');
    expect(llmPos).toBeGreaterThan(0);
    expect(ilabPos).toBeGreaterThan(llmPos);
    expect(aiProviderPos).toBeGreaterThan(ilabPos);
    expect(deployScript).toContain('APP_ENV_ARGS+=(-e "${ilab_env_name}=${!ilab_env_name}")');
  });

  it('formats project and step titles with vessel labels without duplication or overflow', () => {
    expect(formatIlabProjectTitle('集装箱船航速、准点与燃油')).toBe(
      `${ILAB_PROJECT_TITLE} - 集装箱船航速、准点与燃油`,
    );
    expect(formatIlabProjectTitle(ILAB_PROJECT_TITLE)).toBe(ILAB_PROJECT_TITLE);
    expect(formatIlabProjectTitle('超长实验名称'.repeat(30)).length).toBeLessThanOrEqual(100);

    expect(formatIlabStepTitle('邮轮', '认识吊舱与减摇鳍')).toBe('[邮轮] 认识吊舱与减摇鳍');
    expect(formatIlabStepTitle('邮轮', '[邮轮] 认识吊舱与减摇鳍')).toBe('[邮轮] 认识吊舱与减摇鳍');
    expect(formatIlabStepTitle('055驱逐舰', '超长步骤名称'.repeat(30)).length).toBeLessThanOrEqual(100);
  });

  it('resolves all 7 vessels step metadata with vessel prefixes and course expectTime', () => {
    const keys = Object.keys(ILAB_VESSEL_SHORT_LABEL) as Array<keyof typeof ILAB_VESSEL_SHORT_LABEL>;
    expect(keys).toHaveLength(7);
    for (const key of keys) {
      const prefix = `[${ILAB_VESSEL_SHORT_LABEL[key]}] `;
      const first = stepMetaForCourse(key, 1);
      const last = stepMetaForCourse(key, 20);
      expect(first.title.startsWith(prefix)).toBe(true);
      expect(last.title.startsWith(prefix)).toBe(true);
      expect(last.expectTime).toBe(300);
    }
    expect(stepMetaForCourse('container', 1).expectTime).toBe(60);
    expect(stepMetaForCourse('container', 3).expectTime).toBe(600);
    expect(stepMetaForCourse('container', 11).expectTime).toBe(1200);
    expect(stepMetaForCourse('cruise', 1).expectTime).toBe(60);
    expect(stepMetaForCourse('cruise', 5).expectTime).toBe(600);
  });

  it('prevents idle pauses from compressing subsequent step durations to 1s', () => {
    const runStartMs = Date.UTC(2026, 10, 25, 1, 0, 0);
    const attemptsBySeq = new Map<number, Array<{ createdAt: Date; updatedAt: Date }>>();
    // 第 1 步开始后停顿了 60 分钟才提交，第 2 步实际耗时 240 秒，第 3 步耗时 180 秒。
    const step1End = runStartMs + 3600 * 1000;
    const step2Start = step1End + 2000;
    const step2End = step2Start + 240 * 1000;
    const step3Start = step2End + 2000;
    const step3End = step3Start + 180 * 1000;
    attemptsBySeq.set(1, [{ createdAt: new Date(step1End), updatedAt: new Date(step1End) }]);
    attemptsBySeq.set(2, [{ createdAt: new Date(step2End), updatedAt: new Date(step2End) }]);
    attemptsBySeq.set(3, [{ createdAt: new Date(step3End), updatedAt: new Date(step3End) }]);
    let prev = step3End;
    for (let seq = 4; seq <= 20; seq += 1) {
      const start = prev + 2000;
      const end = start + 90 * 1000;
      attemptsBySeq.set(seq, [{ createdAt: new Date(end), updatedAt: new Date(end) }]);
      prev = end;
    }

    const windows = buildCourseStepWindows({ runStartMs, attemptsBySeq, nowMs: prev + 5_000 });
    expect(windows).toHaveLength(20);
    expect(windows[0]!.timeUsed).toBe(1800);
    expect(windows[1]!.timeUsed).toBe(241);
    expect(windows[2]!.timeUsed).toBe(181);
    expect(windows[3]!.timeUsed).toBe(91);

    const steps: StoredIlabStep[] = windows.map((w, index) => ({
      seq: index + 1,
      ...stepMetaForCourse('cruise', index + 1),
      ...w,
      earnedPoints: 5,
      maxPoints: 5,
      repeatCount: 1,
      evaluation: '已核验',
      remarks: '完成。',
    }));
    const body = buildIlabUploadBody({
      username: 'stu',
      appId: '110382',
      originId: 'vcrz_window_test',
      title: formatIlabProjectTitle('邮轮转向、减摇与舒适性'),
      childProjectTitle: '邮轮转向、减摇与舒适性',
      status: 1,
      runStartTimeMs: runStartMs,
      steps,
      ledger: emptyAiLedger(),
    });
    expect(body.title).toContain('邮轮转向、减摇与舒适性');
    expect(body.steps[1]!.timeUsed).toBe(241);
    expect(body.steps[2]!.timeUsed).toBe(181);
  });

  it('ignores mutated updatedAt from teacher review and bounds all step endTimes <= nowMs', () => {
    const runStartMs = Date.UTC(2026, 10, 25, 6, 0, 0);
    const reviewNowMs = runStartMs + 1000 * 1000;
    const attemptsBySeq = new Map<number, Array<{ createdAt: Date; updatedAt: Date }>>();
    for (let seq = 1; seq <= 20; seq += 1) {
      const submittedAt = runStartMs + seq * 45 * 1000;
      attemptsBySeq.set(seq, [{
        createdAt: new Date(submittedAt),
        // 模拟教师复核执行 Prisma update 时将所有 20 步的 updatedAt 全量覆写为终审时刻
        updatedAt: new Date(reviewNowMs),
      }]);
    }

    const windows = buildCourseStepWindows({ runStartMs, attemptsBySeq, nowMs: reviewNowMs });
    expect(windows).toHaveLength(20);
    for (let i = 0; i < windows.length; i += 1) {
      const w = windows[i]!;
      expect(w.startTime).toBeGreaterThanOrEqual(runStartMs);
      expect(w.endTime).toBeGreaterThan(w.startTime);
      expect(w.endTime).toBeLessThanOrEqual(reviewNowMs - 2000);
      if (i > 0) {
        expect(w.startTime).toBeGreaterThan(windows[i - 1]!.endTime);
      }
    }

    const steps: StoredIlabStep[] = windows.map((w, index) => ({
      seq: index + 1,
      ...stepMetaForCourse('destroyer', index + 1),
      ...w,
      earnedPoints: 5,
      maxPoints: 5,
      repeatCount: 1,
      evaluation: '已核验',
      remarks: '完成。',
    }));
    const body = buildIlabUploadBody({
      username: 'stu',
      appId: '110382',
      originId: 'dds_review_bounds',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 1,
      runStartTimeMs: runStartMs,
      steps,
      ledger: emptyAiLedger(),
    });
    expect(body.endTime).toBeLessThanOrEqual(reviewNowMs);
    expect(body.steps.every((s) => s.endTime <= body.endTime && s.startTime >= body.startTime)).toBe(true);
  });

  it('computes real elapsed timeUsed for zero-step partial (status=2) uploads', () => {
    const startMs = Date.UTC(2026, 10, 30, 12, 0, 0);
    const nowMs = startMs + 425 * 1000;
    const body = buildIlabUploadBody({
      username: 'stu01',
      appId: '110382',
      originId: 'dds_partial_zero_p1',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 2,
      runStartTimeMs: startMs,
      nowMs,
      steps: [],
      ledger: emptyAiLedger(),
      pointTotal: 100,
    });

    expect(body.status).toBe(2);
    expect(body.steps).toHaveLength(0);
    expect(body.startTime).toBe(startMs);
    expect(body.timeUsed).toBe(425);
    expect(body.endTime).toBe(nowMs);
    expect(body.score).toBe(0);
  });

  it('clamps step windows to minStartMs and avoids padding idle hours (>30m) into status=2 uploads', () => {
    const yesterdayStartMs = Date.UTC(2026, 10, 30, 13, 48, 41);
    const tokenFloorMs = Date.UTC(2026, 11, 1, 0, 43, 53);
    const step1CreatedMs = Date.UTC(2026, 11, 1, 0, 51, 43);
    const partialClickNowMs = Date.UTC(2026, 11, 1, 3, 30, 3);

    const attemptsBySeq = new Map([[1, [{ createdAt: new Date(step1CreatedMs) }]]]);
    const windows = buildCourseStepWindows({
      runStartMs: yesterdayStartMs,
      attemptsBySeq,
      seqs: [1],
      nowMs: partialClickNowMs,
      minStartMs: tokenFloorMs,
    });

    expect(windows).toHaveLength(1);
    expect(windows[0]!.startTime).toBe(tokenFloorMs);
    expect(windows[0]!.endTime).toBe(step1CreatedMs);

    const body = buildIlabUploadBody({
      username: 'mj_8063928',
      appId: '110382',
      originId: 'dds_mx3bq5lx_2c72cb05_ptest',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 2,
      runStartTimeMs: tokenFloorMs,
      nowMs: partialClickNowMs,
      steps: [{
        seq: 1,
        title: '[055驱逐舰] 认识控制通道',
        startTime: windows[0]!.startTime,
        endTime: windows[0]!.endTime,
        timeUsed: windows[0]!.timeUsed,
        expectTime: 60,
        earnedPoints: 3,
        maxPoints: 3,
        repeatCount: 1,
        evaluation: '已完成并提交本步实验证据与推理',
        scoringModel: '预测+仿真采样+因果解释',
        remarks: '第一步完成',
      }],
      ledger: emptyAiLedger(),
      pointTotal: 100,
    });

    expect(body.startTime).toBe(tokenFloorMs);
    expect(body.endTime).toBe(step1CreatedMs);
    expect(body.timeUsed).toBe(Math.round((step1CreatedMs - tokenFloorMs) / 1000));
    expect(body.steps[0]!.startTime).toBeGreaterThanOrEqual(body.startTime);
    expect(body.steps[0]!.endTime).toBeLessThanOrEqual(body.endTime);
  });

  it('strips multi-hour idle gaps (>120s) between step attempts instead of inflating total timeUsed', () => {
    const tokenFloorMs = Date.UTC(2026, 11, 1, 0, 43, 53);
    const step1At = Date.UTC(2026, 11, 1, 0, 51, 43); // 470s active
    // 4h 14m lunch break before step 2, then ~68m across steps 2..8
    const stepTimes = [
      step1At,
      Date.UTC(2026, 11, 1, 5, 5, 57),
      Date.UTC(2026, 11, 1, 5, 16, 10),
      Date.UTC(2026, 11, 1, 5, 28, 20),
      Date.UTC(2026, 11, 1, 5, 40, 30),
      Date.UTC(2026, 11, 1, 5, 52, 40),
      Date.UTC(2026, 11, 1, 6, 3, 10),
      Date.UTC(2026, 11, 1, 6, 13, 55),
    ];
    const attemptsBySeq = new Map<number, Array<{ createdAt: Date }>>(
      stepTimes.map((ms, idx) => [idx + 1, [{ createdAt: new Date(ms) }]]),
    );
    const windows = buildCourseStepWindows({
      runStartMs: tokenFloorMs,
      attemptsBySeq,
      seqs: [1, 2, 3, 4, 5, 6, 7, 8],
      nowMs: Date.UTC(2026, 11, 1, 6, 44, 17),
      minStartMs: tokenFloorMs,
    });
    expect(windows).toHaveLength(8);
    expect(windows[1]!.startTime - windows[0]!.endTime).toBeLessThanOrEqual(120_000);

    const steps: StoredIlabStep[] = windows.map((w, index) => ({
      seq: index + 1,
      ...stepMetaForCourse('destroyer', index + 1),
      ...w,
      earnedPoints: 3.5,
      maxPoints: 3.5,
      repeatCount: 1,
      evaluation: '已完成并提交本步实验证据与推理',
      remarks: '完成。',
    }));
    const body = buildIlabUploadBody({
      username: 'mj_8063928',
      appId: '110382',
      originId: 'dds_no_lunch_gap',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 2,
      runStartTimeMs: windows[0]!.startTime,
      nowMs: Date.UTC(2026, 11, 1, 6, 44, 17),
      steps,
      ledger: emptyAiLedger(),
      pointTotal: 100,
    });
    expect(body.timeUsed).toBeGreaterThan(3000);
    expect(body.timeUsed).toBeLessThan(7000);
    // 消除跨时段空白后，末步及整份回传 endTime 必须锚定在真实末次提交时刻（06:13:55），而非左偏在早间时段
    expect(body.endTime).toBe(stepTimes[stepTimes.length - 1]);
  });

  it('anchors overnight course endTime to real final submission timestamp while keeping active duration compact', () => {
    // 真实场景：12 月 1 日 08:43 换票并做第 1 步（471s），隔夜至 12 月 2 日 02:25 完成第 20 步提交
    const firstSessionStart = Date.UTC(2026, 11, 1, 0, 43, 53);
    const step1At = firstSessionStart + 471 * 1000;
    const overnightStart = Date.UTC(2026, 11, 1, 17, 50, 0);
    const attemptsBySeq = new Map<number, Array<{ createdAt: Date }>>();
    attemptsBySeq.set(1, [{ createdAt: new Date(step1At) }]);
    let prev = overnightStart;
    for (let seq = 2; seq <= 20; seq += 1) {
      prev += 110 * 1000;
      attemptsBySeq.set(seq, [{ createdAt: new Date(prev) }]);
    }
    const finalSubmitNow = prev + 5_000;
    const windows = buildCourseStepWindows({
      runStartMs: firstSessionStart,
      attemptsBySeq,
      nowMs: finalSubmitNow,
      minStartMs: firstSessionStart,
    });
    expect(windows).toHaveLength(20);
    expect(windows[19]!.endTime).toBe(prev);
    expect(windows[0]!.startTime).toBeGreaterThan(firstSessionStart);

    const steps: StoredIlabStep[] = windows.map((w, index) => ({
      seq: index + 1,
      ...stepMetaForCourse('destroyer', index + 1),
      ...w,
      earnedPoints: 5,
      maxPoints: 5,
      repeatCount: 1,
      evaluation: '已核验',
      remarks: '完成。',
    }));
    const body = buildIlabUploadBody({
      username: 'mj_8063928',
      appId: '110382',
      originId: 'dds_overnight_anchor',
      title: formatIlabProjectTitle('055型驱逐舰航向控制'),
      childProjectTitle: '055型驱逐舰航向控制',
      status: 1,
      runStartTimeMs: windows[0]!.startTime,
      steps,
      ledger: emptyAiLedger(),
    });
    expect(body.endTime).toBe(prev);
    expect(body.startTime).toBeGreaterThanOrEqual(firstSessionStart);
    expect(body.timeUsed).toBeLessThan(5000);
  });

  it('preserves earlier step active durations via historicalDurationS when minStartMs moves past early attempts', () => {
    const runStartMs = Date.UTC(2026, 11, 2, 0, 0, 0);
    const s1 = runStartMs + 33 * 1000;
    const s2 = runStartMs + 36 * 60 * 1000;
    const s3 = runStartMs + 43 * 60 * 1000;
    const refreshedFloorMs = runStartMs + 40 * 60 * 1000;
    const s4 = runStartMs + 90 * 60 * 1000;

    const attemptsBySeq = new Map<number, Array<{ createdAt: Date }>>([
      [1, [{ createdAt: new Date(s1) }]],
      [2, [{ createdAt: new Date(s2) }]],
      [3, [{ createdAt: new Date(s3) }]],
      [4, [{ createdAt: new Date(s4) }]],
    ]);
    const input = { runStartMs, attemptsBySeq, seqs: [1, 2, 3, 4], minStartMs: refreshedFloorMs };
    const tightWindows = buildCourseStepWindows({ ...input, nowMs: s4 + 5_000 });
    expect(tightWindows).toHaveLength(4);
    expect(tightWindows[0]!.startTime).toBeGreaterThanOrEqual(refreshedFloorMs);
    expect(tightWindows.at(-1)!.endTime).toBeLessThanOrEqual(s4 + 5_000 - 2000);
    expect(tightWindows.reduce((sum, w) => sum + w.timeUsed, 0)).toBe(Math.floor((s4 + 3_000 - refreshedFloorMs) / 1000));
    const windows = buildCourseStepWindows({ ...input, nowMs: s4 + 30 * 60_000 });
    expect(windows[0]!.timeUsed).toBe(33);
    expect(windows[1]!.timeUsed).toBe(1800);
    expect(windows[2]!.timeUsed).toBe(420);
    expect(windows[0]!.startTime).toBeGreaterThanOrEqual(refreshedFloorMs);
  });

  it('续票六秒内暂停发送而不退回旧开始时间，窗口充足后保留全部用时，且保序保和缩放', () => {
    const nowMs = Date.UTC(2026, 11, 2, 12);
    const historicalStartMs = nowMs - 2 * 3600_000;
    const minStartMs = nowMs - 6000;
    const attemptsBySeq = new Map(Array.from({ length: 20 }, (_, index) =>
      [index + 1, [{ createdAt: new Date(historicalStartMs + (index + 1) * 180_000) }]]));
    const input = { runStartMs: historicalStartMs, minStartMs, attemptsBySeq };
    expect(() => buildCourseStepWindows({ ...input, nowMs })).toThrow(CourseUploadTimingPending);
    const scaled = scaleDurationsToAvailableSeconds([10, 20, 30, 1], 25);
    expect(scaled.every((v) => Number.isInteger(v) && v >= 1)).toBe(true);
    expect(scaled.reduce((a, b) => a + b, 0)).toBe(25);
    expect(scaled[2]!).toBeGreaterThan(scaled[1]!);
    expect(scaled[1]!).toBeGreaterThan(scaled[0]!);
    const windows = buildCourseStepWindows({ ...input, nowMs: nowMs + 3600_000 });
    expect(windows.map((window) => window.timeUsed)).toEqual(Array(20).fill(180));
    expect(windows[0]?.startTime).toBeGreaterThanOrEqual(minStartMs);
    expect(windows.at(-1)?.endTime).toBeLessThanOrEqual(nowMs + 3600_000 - 2000);
    expect(windows.slice(1).every((window, index) => window.startTime >= windows[index]!.endTime)).toBe(true);
  });

  it('compresses steps into [minStartMs, nowMs-2000] when reauthorized window >= step count and throws when too short', () => {
    const historicalStartMs = Date.UTC(2026, 11, 2, 10);
    const completedAt = historicalStartMs + 3600_000;
    const nowMs = completedAt + 86_400_000;
    const attemptsBySeq = new Map(Array.from({ length: 20 }, (_, idx) => [
      idx + 1, [{ createdAt: new Date(historicalStartMs + (idx + 1) * 180_000) }],
    ]));
    const upload = buildIlabUploadBody({
      username: 'fixture', appId: '10000', originId: 'renewed_round',
      title: '仿真实验', childProjectTitle: '邮轮', status: 1, nowMs,
      runStartTimeMs: historicalStartMs, ledger: emptyAiLedger(), pointTotal: 100,
      steps: Array.from({ length: 20 }, (_, idx) => ({
        ...stepMetaForCourse('cruise', idx + 1),
        seq: idx + 1,
        startTime: historicalStartMs + idx * 180_000,
        endTime: historicalStartMs + (idx + 1) * 180_000,
        timeUsed: 180,
        earnedPoints: 5,
        maxPoints: 5,
        repeatCount: 1,
        evaluation: '已完成',
        remarks: '',
      })),
    });

    // 换票仅 10 秒，不足以容纳 20 步（每步至少 1 秒）：必须抛 CourseUploadTimingPending 而不退回旧 startTime。
    const shortIssuedAtMs = nowMs - 10_000;
    const shortExpiresAt = new Date(shortIssuedAtMs + 7200_000);
    expect(() => retimeCourseUpload({
      upload, historicalStartMs, attemptsBySeq, tokenExpiresAt: shortExpiresAt, nowMs,
      stepDrafts: { courseState: { tokenIssuedAtMs: shortIssuedAtMs, tokenTimingExpiresAtMs: shortExpiresAt.getTime() } },
    })).toThrow(CourseUploadTimingPending);

    // 换票 35 秒（>= 22 秒）：保序保和压缩至 [minStartMs, nowMs-2000]，绝不退回旧 startTime。
    const validIssuedAtMs = nowMs - 35_000;
    const validExpiresAt = new Date(validIssuedAtMs + 7200_000);
    const retimed = retimeCourseUpload({
      upload, historicalStartMs, attemptsBySeq, tokenExpiresAt: validExpiresAt, nowMs,
      stepDrafts: { courseState: { tokenIssuedAtMs: validIssuedAtMs, tokenTimingExpiresAtMs: validExpiresAt.getTime() } },
    });
    expect(retimed.startTime).toBeGreaterThanOrEqual(validIssuedAtMs + 1000);
    expect(retimed.endTime).toBeLessThanOrEqual(nowMs - 2000);
    for (const s of retimed.steps) {
      expect(s.startTime).toBeGreaterThanOrEqual(retimed.startTime);
      expect(s.endTime).toBeLessThanOrEqual(retimed.endTime);
      expect(s.endTime - s.startTime).toBe(s.timeUsed * 1000);
    }
    expect(resolveSafeIlabRunStartMs({ runStartMs: historicalStartMs, nowMs, tokenExpiresAt: validExpiresAt })).toBe(historicalStartMs);
  });

  it('readStoredIlabIssuance recovers legacy tokenIssuedAtMs when tokenTimingExpiresAtMs is missing', () => {
    const issued = Date.UTC(2026, 11, 2, 1, 0, 0);
    const exp = new Date(issued + 24 * 3600_000);
    expect(readStoredIlabIssuance({ courseState: { tokenIssuedAtMs: issued } }, exp)).toBe(issued);
    expect(readStoredIlabIssuance({ courseState: { tokenIssuedAtMs: issued } }, new Date(issued + 80 * 3600_000))).toBeNull();
    expect(readStoredIlabIssuance({ courseState: { tokenIssuedAtMs: issued, tokenTimingExpiresAtMs: exp.getTime() + 1000 } }, exp)).toBeNull();
    expect(readStoredIlabIssuance({ courseState: { tokenIssuedAtMs: issued, tokenTimingExpiresAtMs: exp.getTime() } }, exp)).toBe(issued);
  });

  it('uses createdAtMs / historicalStartMs to recover step 1-5 active durations when stored run.startTimeMs was previously overwritten past them', () => {
    const createdAtMs = Date.UTC(2026, 11, 1, 23, 38, 41);
    const pollutedStartMs = Date.UTC(2026, 11, 2, 3, 27, 6);
    const tokenFloorMs = pollutedStartMs;
    const s1 = Date.UTC(2026, 11, 2, 0, 0, 33);
    const s2 = Date.UTC(2026, 11, 2, 0, 36, 40);
    const s3 = Date.UTC(2026, 11, 2, 0, 43, 38);
    const s6 = Date.UTC(2026, 11, 2, 3, 57, 16);
    const s7 = Date.UTC(2026, 11, 2, 7, 30, 0);

    const safeStart = resolveSafeIlabRunStartMs({
      runStartMs: pollutedStartMs,
      createdAtMs,
      nowMs: s7 + 2_000,
    });
    expect(safeStart).toBe(createdAtMs);

    const attemptsBySeq = new Map<number, Array<{ createdAt: Date }>>([
      [1, [{ createdAt: new Date(s1) }]],
      [2, [{ createdAt: new Date(s2) }]],
      [3, [{ createdAt: new Date(s3) }]],
      [6, [{ createdAt: new Date(s6) }]],
      [7, [{ createdAt: new Date(s7) }]],
    ]);
    const windows = buildCourseStepWindows({
      runStartMs: pollutedStartMs,
      historicalStartMs: Math.min(pollutedStartMs, createdAtMs),
      attemptsBySeq,
      seqs: [1, 2, 3, 6, 7],
      nowMs: s7 + 5_000,
      minStartMs: tokenFloorMs,
    });
    expect(windows[0]!.timeUsed).toBe(Math.round((s1 - createdAtMs) / 1000));
    expect(windows[1]!.timeUsed).toBe(1800);
    expect(windows[2]!.timeUsed).toBe(Math.round((s3 - s2) / 1000));
    expect(windows[0]!.startTime).toBeGreaterThanOrEqual(tokenFloorMs);
  });
});
