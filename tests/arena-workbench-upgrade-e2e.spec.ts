import 'dotenv/config';

import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { encode } from 'next-auth/jwt';

import { createPrismaClient } from '../src/lib/prisma-client';

const prisma = createPrismaClient();
const SNAPSHOT_NAME = 'e2e-upgrade-snap-1';

type TestAccount = {
  id: string;
  email: string;
  name: string | null;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN';
};

let studentAccount: TestAccount | null = null;
let teacherAccount: TestAccount | null = null;
let teacherClassId: string | null = null;
const createdConversationIds: string[] = [];

async function attachUserSession(context: BrowserContext, account: TestAccount, baseURL: string) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET must be loaded from .env for E2E authentication');
  }
  const token = await encode({
    secret,
    token: {
      id: account.id,
      sub: account.id,
      email: account.email,
      name: account.name ?? 'E2E User',
      role: account.role,
    },
  });
  const parsed = new URL(baseURL);
  await context.addCookies([
    {
      name: 'next-auth.session-token',
      value: token,
      domain: parsed.hostname,
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
      secure: false,
      expires: Math.floor(Date.now() / 1000) + 60 * 60,
    },
  ]);
}

function attachRuntimeMonitors(page: Page) {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const serverErrors: string[] = [];

  page.on('pageerror', (error) => {
    pageErrors.push(error.message);
  });
  page.on('console', (message) => {
    if (message.type() !== 'error') return;
    const text = message.text();
    if (text.includes('favicon.ico')) return;
    consoleErrors.push(text);
  });
  page.on('response', (response) => {
    if (response.status() >= 500) {
      serverErrors.push(`${response.status()} ${response.url()}`);
    }
  });

  return {
    assertClean() {
      expect(pageErrors, `Page errors: ${pageErrors.join(' | ')}`).toEqual([]);
      expect(consoleErrors, `Console errors: ${consoleErrors.join(' | ')}`).toEqual([]);
      expect(serverErrors, `Server 5xx responses: ${serverErrors.join(' | ')}`).toEqual([]);
    },
  };
}

async function setTheme(page: Page, theme: 'light' | 'dark') {
  await page.evaluate((nextTheme) => {
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(nextTheme);
  }, theme);
}

test.describe.serial('Arena and Control Workbench upgrade E2E', () => {
  test.setTimeout(120_000);

  test.beforeAll(async () => {
    const student = await prisma.user.findFirst({
      where: { role: 'STUDENT' },
      select: { id: true, email: true, name: true, role: true },
    });
    const ownedClass = await prisma.class.findFirst({
      where: { teacher: { role: { in: ['TEACHER', 'ADMIN'] } } },
      select: {
        id: true,
        teacher: { select: { id: true, email: true, name: true, role: true } },
      },
    });
    if (!student || !ownedClass?.teacher) {
      throw new Error('Local PostgreSQL database must contain at least one STUDENT and one TEACHER/ADMIN owning a Class');
    }
    studentAccount = { ...student, role: student.role as 'STUDENT' };
    teacherAccount = { ...ownedClass.teacher, role: ownedClass.teacher.role as 'TEACHER' | 'ADMIN' };
    teacherClassId = ownedClass.id;
  });

  test.afterAll(async () => {
    try {
      if (studentAccount) {
        await prisma.controlWorkbenchSnapshot.deleteMany({
          where: {
            userId: studentAccount.id,
            name: SNAPSHOT_NAME,
          },
        });
        await prisma.controlWorkbenchState.deleteMany({
          where: {
            userId: studentAccount.id,
            scopeKey: { contains: 'task-third-order-block-diagram' },
          },
        });
      }
      if (createdConversationIds.length > 0) {
        await prisma.konlingConversation.deleteMany({
          where: {
            id: { in: createdConversationIds },
          },
        });
      }
    } finally {
      await prisma.$disconnect();
    }
  });

  test('student Arena Hall filters, theme modes, and responsive layout work without overflow or internal leaks', async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/arena', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('现行统一控制引擎评测')).toBeVisible({ timeout: 20_000 });

    const stageNav = page.locator('[aria-label="快捷训练阶段"]');
    await stageNav.getByRole('button', { name: '黑箱项目' }).click();
    await expect(page.getByRole('button', { name: /重置筛选 \(1\)/ })).toBeVisible();
    await expect(page.getByText('邮轮黑箱辨识与闭环控制挑战')).toBeVisible();

    await page.getByRole('button', { name: /重置筛选 \(1\)/ }).click();
    await expect(page.getByRole('button', { name: /重置筛选/ })).toHaveCount(0);

    const visibilityNav = page.locator('[aria-label="快捷公开程度"]');
    await visibilityNav.getByRole('button', { name: '灰箱模型' }).click();
    await expect(page.getByRole('button', { name: /重置筛选 \(1\)/ })).toBeVisible();
    await page.getByRole('button', { name: /重置筛选 \(1\)/ }).click();

    const bodyText = await page.locator('main').innerText();
    expect(bodyText).not.toMatch(/\bRust\b|\bWASM\b|积分器/);

    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      for (const viewport of [
        { width: 1440, height: 900 },
        { width: 390, height: 844 },
      ]) {
        await page.setViewportSize(viewport);
        const overflow = await page.evaluate(() => ({
          scrollWidth: document.documentElement.scrollWidth,
          innerWidth: window.innerWidth,
        }));
        expect(
          overflow.scrollWidth,
          `${theme} ${viewport.width}x${viewport.height} horizontal overflow`,
        ).toBeLessThanOrEqual(overflow.innerWidth + 1);
      }
    }

    monitors.assertClean();
  });

  test('student challenge details support protocol archive isolation and Konling sessions without 400/409', async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    await attachUserSession(context, studentAccount!, baseURL!);
    const page = await context.newPage();
    const monitors = attachRuntimeMonitors(page);
    const konlingSessionStatuses: number[] = [];

    page.on('response', async (response) => {
      if (response.url().includes('/api/ai/sessions')) {
        konlingSessionStatuses.push(response.status());
        if (response.request().method() === 'POST' && response.ok()) {
          try {
            const data = (await response.json()) as { conversation?: { id?: string } };
            if (data.conversation?.id) {
              createdConversationIds.push(data.conversation.id);
            }
          } catch {
            // Ignore non-JSON bodies.
          }
        }
      }
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/arena/challenges/task-second-order-lead-pid', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '二阶对象快速稳定挑战' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('现行评测口径')).toBeVisible();
    await expect(page.getByRole('link', { name: /进入控制工作台/ })).toBeVisible();

    const konlingBtn = page.getByRole('button', { name: '问控灵解题思路' });
    await expect(konlingBtn).toBeVisible();
    await konlingBtn.click();

    const sidebar = page.locator('[aria-label="控灵全局 AI 侧栏"]');
    await expect(sidebar).toBeVisible({ timeout: 10_000 });

    const createChatPromise = page.waitForResponse(
      (res) => res.url().includes('/api/ai/sessions') && res.request().method() === 'POST',
      { timeout: 15_000 },
    );
    await sidebar.getByRole('button', { name: '新建控灵对话' }).click();
    const createResp = await createChatPromise;
    expect(createResp.status()).toBeGreaterThanOrEqual(200);
    expect(createResp.status()).toBeLessThan(300);

    await sidebar.getByRole('button', { name: '关闭 AI 侧栏' }).first().click();

    await page.goto('/arena/challenges/task-cruise-roll-blackbox-identification', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: '邮轮黑箱辨识与闭环控制挑战' })).toBeVisible({ timeout: 20_000 });
    await page.getByRole('button', { name: '问控灵解题思路' }).click();
    await expect(page.locator('[aria-label="控灵全局 AI 侧栏"]')).toBeVisible({ timeout: 10_000 });

    expect(konlingSessionStatuses.some((s) => s === 400 || s === 409)).toBe(false);
    monitors.assertClean();
    await context.close();
  });

  test('control workbench supports object selector safely and executes live WASM presets with PostgreSQL snapshot CRUD', async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    await attachUserSession(context, studentAccount!, baseURL!);
    const page = await context.newPage();
    const monitors = attachRuntimeMonitors(page);

    // 1. Classic explore mode + safe object selector check (with domcontentloaded)
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/interactive-learning/control-workbench?mode=explore&preset=classic-four-view', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByRole('heading', { name: '综合仿真工作台' }).first()).toBeVisible({ timeout: 20_000 });
    const selector = page.getByRole('button', { name: /对象选择/ }).first();
    await expect(selector).toHaveAttribute('aria-expanded', 'false');
    await selector.click();
    await expect(selector).toHaveAttribute('aria-expanded', 'true');
    await page.getByRole('button', { name: /邮轮横摇黑箱对象/ }).click();
    await expect(
      page.getByRole('region', { name: '对象选择' }).getByRole('status'),
    ).toContainText('当前预设只支持公开传递函数的白箱对象');

    // 2. Composite control preset + Rust WASM live curves + Cloud snapshot PostgreSQL CRUD + Konling
    await page.goto('/interactive-learning/control-workbench?arenaTask=task-third-order-block-diagram', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByText('闭环阶跃响应 y(t)')).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('svg[aria-label*="闭环阶跃响应 y(t)"]').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-workbench-sync-mode="cloud"]')).toBeVisible({ timeout: 15_000 });

    const snapInput = page.getByLabel('方案快照名称');
    await snapInput.fill(SNAPSHOT_NAME);
    const createSnapPromise = page.waitForResponse(
      (res) => res.url().includes('/api/control-workbench/snapshots') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: '保存' }).click();
    const createSnapResp = await createSnapPromise;
    expect(createSnapResp.status()).toBeGreaterThanOrEqual(200);
    expect(createSnapResp.status()).toBeLessThan(300);

    await expect(page.getByText(SNAPSHOT_NAME)).toBeVisible();

    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.locator('[data-workbench-sync-mode="cloud"]')).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(SNAPSHOT_NAME)).toBeVisible({ timeout: 15_000 });

    await page.getByRole('button', { name: `叠加对比 ${SNAPSHOT_NAME}` }).click();
    await expect(page.getByRole('button', { name: `取消对比 ${SNAPSHOT_NAME}` })).toBeVisible();

    const deleteSnapPromise = page.waitForResponse(
      (res) => res.url().includes('/api/control-workbench/snapshots/') && res.request().method() === 'DELETE',
    );
    await page.getByRole('button', { name: `删除 ${SNAPSHOT_NAME}` }).click();
    const deleteSnapResp = await deleteSnapPromise;
    expect(deleteSnapResp.status()).toBe(200);
    await expect(page.getByText(SNAPSHOT_NAME)).toHaveCount(0);

    await page.getByRole('button', { name: '问控灵助手' }).click();
    await expect(page.locator('[aria-label="控灵全局 AI 侧栏"]')).toBeVisible({ timeout: 10_000 });
    await page.locator('[aria-label="控灵全局 AI 侧栏"]').getByRole('button', { name: '关闭 AI 侧栏' }).first().click();

    // 3. Predictive control preset (live curve + official boundary)
    await page.goto('/interactive-learning/control-workbench?arenaTask=task-ship-roll-mpc-hidden-scenarios', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.locator('svg[aria-label*="标称阶跃响应 y(t)"]').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('仅官方评测后显示').first()).toBeVisible();

    // 4. Black-box identification preset (dual theme + experiment/6DOF preview buttons)
    await page.goto('/interactive-learning/control-workbench?arenaTask=task-cruise-roll-blackbox-identification', {
      waitUntil: 'domcontentloaded',
    });
    await expect(page.getByRole('button', { name: '运行黑箱实验并导入数据集' })).toBeVisible({ timeout: 20_000 });
    await expect(page.getByRole('button', { name: '导入虚拟仿真预演' })).toBeVisible();

    const mainText = await page.locator('main').innerText();
    expect(mainText).not.toMatch(/\bRust\b|\bWASM\b|积分器/);

    monitors.assertClean();
    await context.close();
  });

  test('control odyssey runs inside AppShell without 401 console errors in both themes', async ({ page }) => {
    const monitors = attachRuntimeMonitors(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/interactive-learning/control-odyssey', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('button', { name: '进入星域选择' })).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[aria-label="展开平台导航"]')).toBeVisible();

    for (const theme of ['light', 'dark'] as const) {
      await setTheme(page, theme);
      const overflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.innerWidth + 1);
    }

    monitors.assertClean();
  });

  test('teacher Arena config renders localized Chinese labels and executes preview request cleanly', async ({ browser, baseURL }) => {
    const context = await browser.newContext();
    await attachUserSession(context, teacherAccount!, baseURL!);
    const page = await context.newPage();
    const monitors = attachRuntimeMonitors(page);

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/teacher/arena', { waitUntil: 'domcontentloaded' });
    await expect(page.getByText('1. 模板与挑战任务')).toBeVisible({ timeout: 20_000 });
    await expect(page.getByText('2. 班级范围与发布策略')).toBeVisible();
    await expect(page.getByText('3. 评测信号、方法与约束配置')).toBeVisible();

    const teacherMain = page.locator('main').last();
    const mainText = await teacherMain.innerText();
    expect(mainText).toContain('串联校正');
    expect(mainText).toContain('稳态误差');

    const previewAside = teacherMain.locator('aside').first();
    const previewText = await previewAside.innerText();
    expect(previewText).not.toContain('steadyStateError:');
    expect(previewText).not.toMatch(/· active\b/);

    await teacherMain.getByLabel('班级范围').fill(teacherClassId!);

    const previewResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/api/teacher/arena/preview') && res.request().method() === 'POST',
    );
    await page.getByRole('button', { name: '生成发布预览' }).click();
    const previewResp = await previewResponsePromise;
    expect(previewResp.status()).toBe(200);
    await expect(teacherMain.getByText('预览请求已通过权限和配置校验')).toBeVisible();

    monitors.assertClean();
    await context.close();
  });
});
