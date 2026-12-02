import 'dotenv/config';

import fs from 'node:fs';
import path from 'node:path';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import { encode } from 'next-auth/jwt';

import { createPrismaClient } from '../src/lib/prisma-client';
import sharp from 'sharp';

const prisma = createPrismaClient();

const SCREENSHOT_DIR =
  process.env.ACT_E2E_SCREENSHOT_DIR
  ?? path.join(process.cwd(), 'test-results', 'vessel-qa-fixes-e2e');

type AdminAccount = {
  id: string;
  email: string;
  name: string | null;
  role: 'ADMIN';
};

let adminAccount: AdminAccount | null = null;

async function attachAdminSession(context: BrowserContext, account: AdminAccount, baseURL: string) {
  const secret = process.env.NEXTAUTH_SECRET ?? process.env.AUTH_SECRET;
  if (!secret) {
    throw new Error('NEXTAUTH_SECRET must be available for E2E authentication');
  }
  const token = await encode({
    secret,
    token: {
      id: account.id,
      sub: account.id,
      email: account.email,
      name: account.name ?? 'E2E Admin',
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

async function expectScene3dCanvas(page: Page) {
  const canvas = page.locator('[data-sim-ui] canvas[data-engine]').first();
  await expect(canvas).toBeVisible({ timeout: 45_000 });

  await expect(async () => {
    const box = await canvas.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(240);
    expect(box?.height ?? 0).toBeGreaterThan(180);

    const hideNonCanvas = await page.addStyleTag({
      content: `
        body * { visibility: hidden !important; }
        [data-sim-ui] canvas[data-engine] { visibility: visible !important; }
      `,
    });
    try {
      const screenshot = await canvas.screenshot({ timeout: 15_000 });
      const { data, info } = await sharp(screenshot).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      const buckets = new Set<string>();
      let visiblePixels = 0;
      let minLuma = 255;
      let maxLuma = 0;
      const sampleStride = Math.max(1, Math.floor((info.width * info.height) / 2000));
      for (let pixel = 0; pixel < info.width * info.height; pixel += sampleStride) {
        const offset = pixel * 4;
        if ((data[offset + 3] ?? 0) < 10) continue;
        const red = data[offset] ?? 0;
        const green = data[offset + 1] ?? 0;
        const blue = data[offset + 2] ?? 0;
        const luma = (red + green + blue) / 3;
        visiblePixels += 1;
        minLuma = Math.min(minLuma, luma);
        maxLuma = Math.max(maxLuma, luma);
        buckets.add(`${red >> 4}:${green >> 4}:${blue >> 4}`);
      }
      expect(visiblePixels).toBeGreaterThan(50);
      expect(buckets.size).toBeGreaterThan(3);
      expect(maxLuma - minLuma).toBeGreaterThan(8);
    } finally {
      await hideNonCanvas.evaluate((node) => node.parentNode?.removeChild(node));
    }
  }).toPass({ timeout: 30_000 });
}

test.use({ viewport: { width: 1600, height: 1000 } });

test.describe.serial('Vessel QA Fixes End-to-End Verification', () => {
  test.setTimeout(180_000);

  test.beforeAll(async () => {
    fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
    const admin = await prisma.user.findFirst({
      where: { role: 'ADMIN' },
      select: { id: true, email: true, name: true, role: true },
    });
    if (!admin) {
      throw new Error('Local PostgreSQL database must contain an ADMIN account for step-bypass E2E verification');
    }
    adminAccount = { ...admin, role: 'ADMIN' };
  });

  test.afterAll(async () => {
    await prisma.$disconnect();
  });

  test('MSC 第 2/3/5 步交互、功率墙提示、反向阶跃推荐及 3D 渲染端到端验收', async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? 'http://127.0.0.1:3200';
    await attachAdminSession(context, adminAccount!, baseURL);
    const monitor = attachRuntimeMonitors(page);

    // 1. MSC 第 2 步：GM 机理解释与乱序无剧透排序预测
    await page.goto('/simulations/container?step=2&onboarding=0', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'MSC 集装箱船航速与准点' })).toBeVisible({ timeout: 30_000 });
    await expectScene3dCanvas(page);

    const gmExplainer = page.locator('[data-step2-gm-explainer]');
    await expect(gmExplainer).toBeVisible({ timeout: 30_000 });
    await expect(gmExplainer).toContainText('GM = KB + BM − KG');
    await expect(gmExplainer).toContainText('18.7 m');
    await expect(gmExplainer).toContainText('2.0 m');
    await expect(gmExplainer).toContainText('1.16 m');

    const rankingSection = page.locator('[data-step-prediction-ranking]');
    await expect(rankingSection).toBeVisible();
    const firstRankText = await rankingSection.locator('.sim-hud-tile').first().textContent();
    expect(firstRankText).not.toContain('0.2 轻载');
    expect(await rankingSection.textContent()).not.toMatch(/最小|最大|居于中间/);

    await gmExplainer.scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'msc-step2.png') });

    // 2. MSC 第 3 步：手绘预测提示词无矛盾表述且 3D 场景无报错
    await page.goto('/simulations/container?step=3&onboarding=0', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'MSC 集装箱船航速与准点' })).toBeVisible({ timeout: 30_000 });
    await expectScene3dCanvas(page);
    const predictionBoxStep3 = page.locator('[data-step-prediction]');
    await expect(predictionBoxStep3).toBeVisible({ timeout: 30_000 });
    expect(await predictionBoxStep3.textContent()).not.toContain('30 秒后趋平');

    // 3. MSC 第 5 步：非单调物理解释选择题 + 65 MW 功率墙提示 + 0.9 自动推荐 -5% + 运行/重置
    await page.goto('/simulations/container?step=5&onboarding=0', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: 'MSC 集装箱船航速与准点' })).toBeVisible({ timeout: 30_000 });
    await expectScene3dCanvas(page);

    const predictionBoxStep5 = page.locator('[data-step-prediction]');
    await expect(predictionBoxStep5).toBeVisible({ timeout: 30_000 });
    await expect(predictionBoxStep5).toContainText('T ≈');
    await expect(predictionBoxStep5).toContainText('0.2');
    await expect(predictionBoxStep5).toContainText('0.6');
    await expect(predictionBoxStep5).toContainText('0.9');

    const powerWallHint = page.locator('[data-step5-power-wall-hint]');
    await expect(powerWallHint).toBeVisible();
    await expect(powerWallHint).toContainText('65 MW');

    const loadingSelect = page.locator('select[aria-label="装载率"]');
    const stepSelect = page.locator('select[aria-label="轴速参考阶跃 / %"]');
    await expect(loadingSelect).toBeEnabled({ timeout: 30_000 });

    await loadingSelect.selectOption('0.9');
    await expect(stepSelect).toHaveValue('-5');
    await expect(page.locator('[data-step5-positive-step-warning]')).toHaveCount(0);
    await powerWallHint.scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'msc-step5-09-auto-neg5.png') });

    await stepSelect.selectOption('5');
    const posWarning = page.locator('[data-step5-positive-step-warning]');
    await expect(posWarning).toBeVisible();
    await expect(posWarning).toContainText('65 MW');
    await posWarning.scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'msc-step5-09-pos5-warn.png') });

    await stepSelect.selectOption('-5');
    await expect(posWarning).toHaveCount(0);

    // 选中第 5 步运行前预测选项后再切至 0.2 轻载并运行一小段再重置，验证真实 WASM 启动与重置恢复链路
    const step5ChoiceBtn = predictionBoxStep5.locator('button[aria-pressed]').first();
    await step5ChoiceBtn.click();
    await expect(step5ChoiceBtn).toHaveAttribute('aria-pressed', 'true');

    await loadingSelect.selectOption('0.2');
    await expect(stepSelect).toHaveValue('5');
    const startBtn = page.getByRole('button', { name: '开始' }).first();
    await expect(startBtn).toBeEnabled({ timeout: 15_000 });
    await startBtn.click();
    await expect(page.getByRole('button', { name: '暂停' }).first()).toBeVisible({ timeout: 15_000 });
    await page.waitForTimeout(1500);
    await page.getByRole('button', { name: '重置' }).first().click();
    await expect(loadingSelect).toBeEnabled({ timeout: 20_000 });

    monitor.assertClean();
  });

  test('LNG 第 7 步无需实船「开始」提示与禁用点击引导及 3D 渲染端到端验收', async ({ page, context }, testInfo) => {
    const baseURL = testInfo.project.use.baseURL ?? 'http://127.0.0.1:3200';
    await attachAdminSession(context, adminAccount!, baseURL);
    const monitor = attachRuntimeMonitors(page);

    await page.goto('/simulations/lng?step=7&onboarding=0', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { name: /长恒.*LNG/ })).toBeVisible({ timeout: 30_000 });
    await expectScene3dCanvas(page);

    await expect(page.getByText('本步无需点击「开始」跑实船')).toBeVisible({ timeout: 30_000 });

    const disabledWrapper = page.locator('[data-disabled-primary-wrapper]');
    await expect(disabledWrapper).toBeVisible({ timeout: 30_000 });
    const startButton = disabledWrapper.locator('button');
    await expect(startButton).toBeDisabled();

    // 等待初态就绪，确保点击时发出的是第 7 步专属靠泊规划指引而非“正在加载”提示
    const freezeBtn = page.getByRole('button', { name: '冻结速度与距离预测' });
    await expect(freezeBtn).toBeVisible();
    await expect(async () => {
      await disabledWrapper.click({ force: true });
      const notice = page.locator('[data-step-action-notice]');
      await expect(notice).toBeVisible({ timeout: 2000 });
      await expect(notice).toContainText('无需点击「开始」跑实船');
    }).toPass({ timeout: 30_000 });

    await page.locator('[data-step-action-notice]').scrollIntoViewIfNeeded();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, 'lng-step7.png') });

    monitor.assertClean();
  });
});
