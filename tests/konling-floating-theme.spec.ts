import { expect, test } from '@playwright/test';

import { installAuthenticatedStudentSession } from './helpers/classroom-stage-verifier';

function getComputedLuminance(color: string): number {
  const oklab = color.match(/oklab\(\s*([0-9.]+)/i) ?? color.match(/oklch\(\s*([0-9.]+)/i);
  if (oklab) return Number(oklab[1]);
  const rgb = color.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgb) return (Number(rgb[1]) + Number(rgb[2]) + Number(rgb[3])) / (3 * 255);
  return 0.5;
}
const SCREENSHOT_DIR = '/Users/YW/.gemini/antigravity/brain/cb6935a8-c770-4b9e-bbc2-badfa2a51e92';
const ROUTE = '/interactive-learning/courses/unit-1-3-parameter-pole-migration/student/demo';

test.describe('Konling Floating Dock & Light/Dark Theme Verification', () => {
  test('unauthenticated guest on /student/demo sees floating Konling pill and friendly login banner without 401 spam', async ({ page }) => {
    const failedAiRequests: string[] = [];
    page.on('response', (res) => {
      if (res.url().includes('/api/ai/') && res.status() === 401) {
        failedAiRequests.push(`${res.status()} ${res.url()}`);
      }
    });

    // Explicitly simulate unauthenticated visitor
    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({ json: {} });
    });

    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('classroom-student-stage')).toBeVisible({ timeout: 15_000 });

    const konlingBtn = page.getByRole('button', { name: '打开控灵' });
    await expect(konlingBtn).toBeVisible({ timeout: 10_000 });

    await konlingBtn.click();
    const dialog = page.getByRole('dialog', { name: '控灵全局 AI 侧栏' });
    await expect(dialog).toBeVisible({ timeout: 8_000 });
    await expect(dialog.locator('[data-konling-guest-login-banner]')).toBeVisible();
    await expect(dialog.getByRole('link', { name: '前往登录启用控灵' })).toBeVisible();
    await page.waitForTimeout(300);

    // Zero 401 background requests in guest preview mode
    expect(failedAiRequests).toEqual([]);
  });

  test('authenticated light mode, dark mode, and 16:9 collapsed-rail immersive mode render crisp dual-theme Konling UI', async ({ page }) => {
    await installAuthenticatedStudentSession(page);
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.goto(ROUTE, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('classroom-student-stage')).toBeVisible({ timeout: 15_000 });

    const konlingBtn = page.getByRole('button', { name: '打开控灵' });
    await expect(konlingBtn).toBeVisible({ timeout: 10_000 });

    // Ensure Light Mode first
    const isInitiallyDark = await page.evaluate(() => document.documentElement.classList.contains('dark'));
    if (isInitiallyDark) {
      await page.getByTestId('stage-theme-toggle').first().click();
      await page.waitForTimeout(200);
    }

    // 1. Light mode Konling sidebar visual check
    await konlingBtn.click();
    const dialog = page.getByRole('dialog', { name: '控灵全局 AI 侧栏' });
    await expect(dialog).toBeVisible({ timeout: 8_000 });
    await page.waitForTimeout(250);

    const lightBg = await dialog.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(getComputedLuminance(lightBg), `Light mode Konling bg should be bright, got ${lightBg}`).toBeGreaterThan(0.85);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/verify-konling-light.png` });

    // Close sidebar, switch to Dark Mode, reopen and verify dark styling
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible({ timeout: 5_000 });

    await page.getByTestId('stage-theme-toggle').first().click();
    await page.waitForTimeout(250);
    await expect(page.locator('html')).toHaveClass(/dark/);

    // Also collapse companion rail to 16:9 full-bleed mode and verify Konling pill stays visible & opens cleanly above full-bleed stage
    await page.getByTestId('student-toggle-rail-btn').click();
    await expect(page.getByTestId('classroom-student-stage')).toHaveAttribute('data-immersive-stage', 'true');
    await page.waitForTimeout(250);
    await expect(konlingBtn).toBeVisible();

    await konlingBtn.click();
    await expect(dialog).toBeVisible({ timeout: 8_000 });
    await page.waitForTimeout(250);

    const darkBg = await dialog.evaluate((el) => window.getComputedStyle(el).backgroundColor);
    expect(getComputedLuminance(darkBg), `Dark mode Konling bg should be deep dark, got ${darkBg}`).toBeLessThan(0.25);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/verify-konling-dark.png` });
  });
});
