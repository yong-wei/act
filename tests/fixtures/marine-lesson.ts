import { expect, type Page } from '@playwright/test';

export async function handleMarineTour(page: Page) {
  const skip = page.locator('button[aria-label="跳过引导"]').first();
  await page.addLocatorHandler(skip, () => skip.click());
}

export async function startMarineLesson(page: Page) {
  const dismiss = page.getByRole('button', { name: '关闭提示', exact: true }).first();
  if (await dismiss.isVisible()) await dismiss.click();
  const restore = page.locator('[data-simulation-panel-restore-handle="right"]');
  if (await restore.isVisible()) await restore.click();
  const prediction = page.locator('[data-step-prediction]').first();
  if (await prediction.isVisible()) {
    const choice = prediction.locator('button[aria-pressed]').first();
    if (await choice.isVisible()) await choice.click();
    const target = prediction.locator('input[inputmode="decimal"]').first();
    if (await target.isVisible()) await target.fill('1');
    const rationale = prediction.locator('textarea,input[aria-label="预估物理依据"]').first();
    if (await rationale.isVisible()) await rationale.fill('测试用预测，按初始条件比较同一时间段船速和姿态的变化。');
  }
  await page.locator('[data-sound-start]').first().click();
  await expect(page.locator('[data-marine-frameloop]')).toHaveAttribute('data-marine-frameloop', 'always');
}

// 第 1 步的无扰动基线不命令推进器。第 3 步在 30–60 s 给八个轴施加组合激励。
// 切到 1 倍速，按实验进度取样，避免将墙钟时间误作仿真时间。
export async function startDrillingThrust(page: Page, sampleAt: number) {
  const rate = page.locator('[data-chrome-popover-trigger="rate"]');
  await rate.click();
  for (let n = 0; n < 4 && !(await rate.innerText()).includes('1.0x'); n++) {
    await page.getByRole('button', { name: '减速', exact: true }).click();
  }
  await expect(rate).toContainText('1.0x');
  await rate.click();
  await startMarineLesson(page);
  await page.waitForFunction((t) => {
    const time = Number(document.querySelector('[data-mission-sim-progress]')?.getAttribute('aria-valuenow'));
    return time >= t && time < 60;
  }, sampleAt, { timeout: 75000 });
}

export async function setMarineTier(page: Page, tier: 'low' | 'medium' | 'high') {
  await page.getByRole('button', { name: '画质档位', exact: true }).click();
  await page.locator(`[data-quality-tier="${tier}"]`).click();
  await expect(page.locator('[data-scene-quality-tier]').first()).toHaveAttribute('data-scene-quality-tier', tier);
  await expect(page.locator('[data-ship-visual="full"]')).toHaveCount(1);
}
