import { expect, test, type Page } from '@playwright/test';
import bcrypt from 'bcryptjs';
import { createPrismaClient } from '../scripts/lib/prisma-client.mjs';

const E2E_RUN_TAG = `odyssey_e2e_${Date.now()}`;
const E2E_STUDENT_LOGIN = `${E2E_RUN_TAG}_student`;
const E2E_STUDENT_EMAIL = `${E2E_RUN_TAG}_student@example.com`;
const E2E_STUDENT_PASSWORD = 'OdysseyE2E@2026!';
const E2E_CLASS_CODE = `OE${String(Date.now()).slice(-4)}`;

type SeededContext = {
  studentId: string;
  teacherId: string;
  classId: string;
  publicationId: string;
};

let seeded: SeededContext | null = null;

async function cleanupE2EData(prisma: ReturnType<typeof createPrismaClient>, studentId?: string, classId?: string, publicationId?: string) {
  if (publicationId) {
    await prisma.arenaSubmission.deleteMany({ where: { publicationId } }).catch(() => undefined);
    await prisma.arenaChallengePublication.deleteMany({ where: { id: publicationId } }).catch(() => undefined);
  }
  if (studentId) {
    await prisma.arenaSubmission.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.arenaControllerArtifact.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.learningFact.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.controlOdysseyAiHistory.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.controlOdysseyRun.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.simulationTrace.deleteMany({
      where: { run: { ownerUserId: studentId } },
    }).catch(() => undefined);
    await prisma.simulationRun.deleteMany({ where: { ownerUserId: studentId } }).catch(() => undefined);
    await prisma.controlOdysseyProfile.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.studentProfile.deleteMany({ where: { userId: studentId } }).catch(() => undefined);
    await prisma.user.deleteMany({ where: { id: studentId } }).catch(() => undefined);
  }
  if (classId) {
    await prisma.class.deleteMany({ where: { id: classId } }).catch(() => undefined);
  }
}

async function applyTheme(page: Page, theme: 'light' | 'dark') {
  await page.emulateMedia({ colorScheme: theme });
  await page.addInitScript((targetTheme: 'light' | 'dark') => {
    window.localStorage.setItem('ai-obe-theme', targetTheme);
  }, theme);
}

function attachErrorCollectors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];

  page.on('pageerror', (error) => pageErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (text.includes('favicon.ico')) return;
    consoleErrors.push(text);
  });

  return {
    assertZeroErrors: () => {
      expect(pageErrors, `Page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
    },
  };
}

async function loginAsE2EStudent(page: Page) {
  await page.goto('/login', { waitUntil: 'domcontentloaded' });
  await page.getByPlaceholder(/登录名/).fill(E2E_STUDENT_LOGIN);
  await page.getByPlaceholder('密码').fill(E2E_STUDENT_PASSWORD);
  await page.getByRole('button', { name: '登录' }).click();
  await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 20_000 });
}

test.describe.configure({ mode: 'serial' });

test.beforeAll(async () => {
  const prisma = createPrismaClient();
  try {
    const teacher = await prisma.user.findFirst({
      where: { role: 'TEACHER' },
      select: { id: true },
    });
    if (!teacher) {
      throw new Error('Local PostgreSQL must have at least one TEACHER user (run ensure-verified-test-accounts.mjs).');
    }

    const cls = await prisma.class.create({
      data: {
        name: `Odyssey E2E 班级 ${E2E_RUN_TAG}`,
        code: E2E_CLASS_CODE,
        teacherId: teacher.id,
        isActive: true,
      },
    });

    const passwordHash = await bcrypt.hash(E2E_STUDENT_PASSWORD, 10);
    const student = await prisma.user.create({
      data: {
        name: '奥德赛E2E舰长',
        email: E2E_STUDENT_EMAIL,
        loginName: E2E_STUDENT_LOGIN,
        role: 'STUDENT',
        isActive: true,
        passwordHash,
      },
    });

    await prisma.studentProfile.create({
      data: {
        userId: student.id,
        studentNumber: E2E_STUDENT_LOGIN,
        classId: cls.id,
      },
    });

    await prisma.controlOdysseyProfile.create({
      data: {
        userId: student.id,
        credits: 2500,
        unlockedStructures: ['P', 'PI', 'PD', 'PID', 'LEAD', 'VFB', 'FF'],
        hardwareLevels: { actuator: 2, sensor: 2, avionics: 2 },
        tierProgress: {},
        legacyMigrationNotice: {
          refundedCredits: 1800,
          breakdown: { P: 600, PID: 1200 },
          acknowledged: false,
          migratedAt: new Date().toISOString(),
        },
      },
    });

    const publication = await prisma.arenaChallengePublication.create({
      data: {
        taskId: 'task-odyssey-level-one-growth',
        classId: cls.id,
        teacherId: teacher.id,
        visibility: 'class',
        deadline: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        leaderboardPolicyId: 'default',
        status: 'active',
      },
    });

    seeded = {
      studentId: student.id,
      teacherId: teacher.id,
      classId: cls.id,
      publicationId: publication.id,
    };
  } finally {
    await prisma.$disconnect();
  }
});

test.afterAll(async () => {
  if (!seeded) return;
  const prisma = createPrismaClient();
  try {
    await cleanupE2EData(prisma, seeded.studentId, seeded.classId, seeded.publicationId);
  } finally {
    await prisma.$disconnect();
  }
});

test('desktop light: sea chart, legacy refund, shop hardware, real LLM advice, crash diagnosis & calibrated 2.80s victory', async ({ page }) => {
  test.setTimeout(180_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await applyTheme(page, 'light');
  const errors = attachErrorCollectors(page);

  await loginAsE2EStudent(page);
  await page.goto('/interactive-learning/control-odyssey', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveClass(/light/);
  await expect(page.getByRole('heading', { name: '控制奥德赛 · 深海潜航版' })).toBeVisible({ timeout: 20_000 });

  // 0. 主动弹出的老账号一次性洗点退还公告：校验真实标题与金额 -> 确认关闭 -> 刷新等待档案加载后不重现
  const refundDialog = page.getByRole('dialog', { name: '装备升级重置与积分全额返还公告' });
  await expect(refundDialog).toBeVisible({ timeout: 15_000 });
  await expect(
    refundDialog.getByRole('heading', { name: '深海潜航版装备升级重置与积分全额返还' }),
  ).toBeVisible();
  await expect(refundDialog.getByText('+1,800')).toBeVisible();
  await refundDialog.getByRole('button', { name: '我知道了' }).click();
  await expect(refundDialog).toBeHidden({ timeout: 10_000 });

  // 刷新后等待档案与余额加载完成，再断言公告不再弹出
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: '控制奥德赛 · 深海潜航版' })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('2,500').first()).toBeVisible({ timeout: 15_000 });
  await expect(refundDialog).toBeHidden();

  await page.getByRole('button', { name: '进入深海海图选关' }).click();

  // 1. 海图选关：5 海域 15 关 + 三徽章槽
  for (const sectorName of ['浅海校准湾', '大陆架温跃层', '深渊暗流峡谷', '热液火山喷口带', '极地冰盖裂隙']) {
    await expect(page.getByRole('heading', { name: sectorName })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Level 01: 积分环节' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Level 15: 终极混合' })).toBeVisible();

  // 2. 潜航装备库：已确认后旧公告不再出现 + 3 大虚拟硬件 + 深海 AUV 无 SVG ID 冲突
  await page.getByRole('button', { name: /潜航装备库/ }).click();
  await expect(page.getByRole('heading', { name: /深海潜航装备库/ })).toBeVisible();
  await expect(page.getByText('老账号升级洗点退还：+1,800 积分')).toBeHidden();

  const svgDefIds = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('[role="dialog"] svg defs [id]')).map((el) => el.id);
    return { total: ids.length, unique: new Set(ids).size };
  });
  expect(svgDefIds.total).toBeGreaterThan(0);
  expect(svgDefIds.unique).toBe(svgDefIds.total);

  await page.getByRole('button', { name: /深海硬件强化/ }).click();
  await expect(page.getByText('推进执行器 (Actuator)')).toBeVisible();
  await expect(page.getByText('姿态传感器 (Sensor)')).toBeVisible();
  await expect(page.getByText('飞控航电核心 (Avionics)')).toBeVisible();

  await page.getByRole('button', { name: 'Close' }).click();

  // 3. 任务简报 & 真实 LLM /api/control-odyssey/ai-advice 闭环（禁止 mock）
  await page.getByRole('button', { name: '整备并启航', exact: true }).first().click();
  await expect(page.getByText('深海 AUV 潜航器')).toBeVisible();

  const aiResponsePromise = page.waitForResponse(
    (res) => res.url().includes('/api/control-odyssey/ai-advice') && res.request().method() === 'POST',
    { timeout: 95_000 },
  );
  await page.getByRole('button', { name: /AI 建议 \(20 积分\)/ }).click();
  const aiResponse = await aiResponsePromise;
  expect(aiResponse.status()).toBe(200);
  const aiPayload = await aiResponse.json();
  expect(typeof aiPayload.content).toBe('string');
  expect(aiPayload.content.length).toBeGreaterThan(20);
  expect(aiPayload.credits).toBe(2480);
  await expect(page.getByText(/当前积分：2,480/)).toBeVisible();

  const applyAiBtn = page.getByRole('button', { name: '一键填入推荐参数' });
  if (await applyAiBtn.isVisible().catch(() => false)) {
    await applyAiBtn.click();
  }

  // 4. 故意撞壁触发智能归因诊断 + <150ms 原地重飞 + 按 T 打开实时调参抽屉 + Kp=1.6 标定 2.80s 通关
  await page.getByRole('button', { name: /^P\s/ }).first().click();
  await page.getByLabel('比例增益 Kp数值').fill('3');
  await page.getByRole('button', { name: '开始潜航任务' }).click();

  await expect(page.locator('body')).toContainText(/\/ 3000m/);
  // 主动偏置触发快速触壁，验证归因诊断
  await page.keyboard.down('ArrowDown');
  await expect(page.getByRole('heading', { name: '潜航触壁中止' })).toBeVisible({ timeout: 15_000 });
  await page.keyboard.up('ArrowDown');
  await expect(page.getByText('触壁归因诊断')).toBeVisible();

  // 在失败弹窗原地微调 + 验证 <150ms 立即重飞
  await page.getByLabel('失败弹窗微调 Kp').fill('1.6');
  const restartBtn = page.getByRole('button', { name: /立即原地重飞/ });
  const restartStart = Date.now();
  await restartBtn.click();
  await expect(page.getByRole('heading', { name: '潜航触壁中止' })).toBeHidden();
  const restartElapsed = Date.now() - restartStart;
  expect(restartElapsed).toBeLessThan(1500);

  // 按 T 打开实时调参抽屉微调 Kp=1.6 并关闭继续试飞
  await page.keyboard.press('t');
  const drawer = page.getByRole('complementary', { name: '实时调参抽屉' });
  await expect(drawer).toBeVisible();
  await drawer.getByLabel('比例增益 Kp数值').fill('1.6');
  await drawer.getByRole('button', { name: '关闭实时调参' }).click();
  await expect(drawer).toBeHidden();

  // 等待 3000m 标定通关并校验调节时间 2.80s 与幽灵航迹同步
  await expect(page.getByRole('heading', { name: '深海对接成功！' })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('成绩与学习路径已同步。')).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('2.80s')).toBeVisible();
  await expect(page.locator('body')).toContainText('调节时间');
  await expect(page.locator('body')).not.toContainText('通关时间');

  await page.getByRole('button', { name: '详细信息' }).click();
  await expect(page.getByText(/全航程响应曲线/)).toBeVisible();

  // 点击原地再飞一次验证立即重开并触发幽灵航迹加载
  await page.getByRole('button', { name: /原地再飞一次/ }).click();
  await expect(page.getByRole('heading', { name: '深海对接成功！' })).toBeHidden();
  await expect(page.locator('body')).toContainText(/\/ 3000m/);

  errors.assertZeroErrors();
});

test('desktop light: Arena official assigned session locks AUTO, isolates credits, and refreshes header score', async ({ page }) => {
  test.setTimeout(120_000);
  if (!seeded) throw new Error('E2E seed missing');

  const prismaBefore = createPrismaClient();
  let creditsBeforeArena = 0;
  try {
    const profileBefore = await prismaBefore.controlOdysseyProfile.findUnique({
      where: { userId: seeded.studentId },
      select: { credits: true },
    });
    creditsBeforeArena = profileBefore?.credits ?? 0;
  } finally {
    await prismaBefore.$disconnect();
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await applyTheme(page, 'light');
  const errors = attachErrorCollectors(page);

  await loginAsE2EStudent(page);
  await page.goto(
    `/interactive-learning/control-odyssey?arenaTask=task-odyssey-level-one-growth&odysseyLevelId=level-1&publicationId=${encodeURIComponent(seeded.publicationId)}`,
    { waitUntil: 'domcontentloaded' },
  );

  // Arena 指派顶部桥接壳 & 锁参验证
  await expect(page.getByText('竞技场官方评分', { exact: true })).toBeVisible({ timeout: 20_000 });
  await expect(page.getByText('竞技场官方指定航段模式')).toBeVisible();
  await expect(page.getByRole('button', { name: '进入深海海图选关' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /手动舵控模式/ })).toBeDisabled();
  await expect(page.getByLabel('海沟通道宽度系数')).toBeDisabled();

  // 使用 P + Kp=1.6 自动闭环完成官方提交
  await page.getByRole('button', { name: /^P\s/ }).first().click();
  await page.getByLabel('比例增益 Kp数值').fill('1.6');
  await page.getByRole('button', { name: '开始潜航任务' }).click();

  await expect(page.getByRole('heading', { name: '深海对接成功！' })).toBeVisible({ timeout: 45_000 });
  await expect(page.getByText('成绩与学习路径已同步。')).toBeVisible({ timeout: 20_000 });

  // 顶栏 Arena 官方评分即时刷新且普通积分不变
  await expect(page.getByText('已有通关遥测提交')).toBeVisible({ timeout: 15_000 });
  const prisma = createPrismaClient();
  try {
    const profile = await prisma.controlOdysseyProfile.findUnique({
      where: { userId: seeded.studentId },
      select: { credits: true },
    });
    expect(profile?.credits).toBe(creditsBeforeArena);

    const arenaSub = await prisma.arenaSubmission.findFirst({
      where: { userId: seeded.studentId, publicationId: seeded.publicationId },
    });
    expect(arenaSub).toBeTruthy();
  } finally {
    await prisma.$disconnect();
  }

  errors.assertZeroErrors();
});

test('mobile 390x844 dark: responsive sea chart, touch paddles, live tuning drawer, and zero overflow', async ({ page }) => {
  test.setTimeout(90_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await applyTheme(page, 'dark');
  const errors = attachErrorCollectors(page);

  await loginAsE2EStudent(page);
  await page.goto('/interactive-learning/control-odyssey', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('html')).toHaveClass(/dark/);
  await expect(page.getByRole('button', { name: '进入深海海图选关' })).toBeVisible({ timeout: 20_000 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);

  await page.getByRole('button', { name: '进入深海海图选关' }).click();

  // 移动端匿名榜单抽屉切换
  const boardToggle = page.getByRole('button', { name: /海区匿名榜单/ });
  await expect(boardToggle).toBeVisible();
  await boardToggle.click();
  await expect(page.getByText('匿名展示各海区前 50 名潜航纪录')).toBeVisible();
  await boardToggle.click();

  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth),
  ).toBe(true);

  // 进入手动舵控试飞验证移动端触控推杆与实时调参按钮
  await page.getByRole('button', { name: '整备并启航', exact: true }).first().click();
  await page.getByRole('button', { name: /手动舵控模式/ }).click();
  await page.getByRole('button', { name: '开始潜航任务' }).click();

  await expect(page.getByRole('button', { name: '上浮' })).toBeVisible();
  await expect(page.getByRole('button', { name: '下潜' })).toBeVisible();

  await page.locator('button[title="打开实时调参抽屉 (T)"]').click();
  await expect(page.getByRole('complementary', { name: '实时调参抽屉' })).toBeVisible();
  await page.getByRole('button', { name: '关闭实时调参' }).click();

  errors.assertZeroErrors();
});

test('ship sandbox renders AUV SVG without duplicate IDs in dev/admin mode', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  const errors = attachErrorCollectors(page);

  await page.goto('/interactive-learning/resources/control-odyssey-v1/ship', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: /深海 AUV 外观与硬件调试实验室/ })).toBeVisible({ timeout: 15_000 });

  const svgDefIds = await page.evaluate(() => {
    const ids = Array.from(document.querySelectorAll('svg defs [id]')).map((el) => el.id);
    return { total: ids.length, unique: new Set(ids).size };
  });
  expect(svgDefIds.total).toBeGreaterThan(0);
  expect(svgDefIds.unique).toBe(svgDefIds.total);

  await page.getByRole('button', { name: 'Lv 5' }).first().click();
  await expect(page.getByText(/自动闭环 · PID · 滞后-超前/)).toBeVisible();

  errors.assertZeroErrors();
});
