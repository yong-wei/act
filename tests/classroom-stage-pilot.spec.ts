import { expect, test, type Locator, type Page } from '@playwright/test';

import {
  auditStageFrame,
  installAuthenticatedStudentSession,
  setRangeSliderValue,
} from './helpers/classroom-stage-verifier';

const SCREENSHOT_DIR = '/Users/YW/.gemini/antigravity/brain/cb6935a8-c770-4b9e-bbc2-badfa2a51e92';

/**
 * Verifies a range slider actually updates the Rust/WASM SVG step-response curve
 * AND that the curve NEVER disappears / flickers empty across rapid sweeps.
 */
async function assertSliderUpdatesCurveWithoutFlicker(
  page: Page,
  sliderTestId: string,
  values: number[],
  label: string,
) {
  const slider = page.getByTestId(sliderTestId).first();
  const curve = page.getByTestId('step-response-curve-path').first();
  await expect(slider).toBeVisible();
  await expect(curve).toHaveAttribute('d', /^M\d/, { timeout: 10_000 });

  const capturedPaths: string[] = [];
  for (const v of values) {
    await setRangeSliderValue(slider, v);
    // Check immediately (within 30ms) that stale-while-revalidate prevented the curve from vanishing
    await page.waitForTimeout(30);
    const immediateD = await curve.getAttribute('d');
    expect(immediateD && immediateD.startsWith('M'), `${label} @ ${v}: curve vanished / flickered immediately`).toBe(true);

    // Wait for WASM worker result to settle
    await page.waitForTimeout(260);
    const settledD = await curve.getAttribute('d');
    expect(settledD && settledD.startsWith('M'), `${label} @ ${v}: curve missing after settle`).toBe(true);
    capturedPaths.push(settledD!);
  }

  // At least the extreme values MUST produce distinct SVG curves!
  expect(
    capturedPaths[0] !== capturedPaths[capturedPaths.length - 1],
    `${label}: curve did not change between ${values[0]} and ${values[values.length - 1]}`,
  ).toBe(true);
}

test.describe('Classroom 2.0 Pilot Exhaustive Step-by-Step Verification (1-1 & 2-2)', () => {
  test('1-1: click through all 13 steps & beats, verify native SVGs, sliders (steps 6 & 9), spotlight dimming, min fonts & Konling context', async ({ page }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installAuthenticatedStudentSession(page);
    await page.setViewportSize({ width: 1920, height: 1080 });

    // 1. Entry page: wait for client hydration (global floating Konling button), verify entry context & native infograph tab
    await page.goto('/interactive-learning/courses/unit-1-1-see-the-full-picture', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('unified-course-entry')).toBeVisible();

    const konlingBtn = page.getByRole('button', { name: '打开控灵' });
    await expect(konlingBtn).toBeVisible({ timeout: 10_000 });
    await page.getByRole('button', { name: '知识信息图与资料' }).click();
    await expect(page.locator('[data-native-diagram="unit-1-1-infograph"]')).toBeVisible();

    await konlingBtn.click();
    await expect(page.getByText('课前预习怎么看？')).toBeVisible({ timeout: 8_000 });
    await page.keyboard.press('Escape');

    // 2. Student demo stage: click through EVERY SINGLE BEAT of ALL 13 STEPS
    await page.goto('/interactive-learning/courses/unit-1-1-see-the-full-picture/student/demo', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('classroom-student-stage')).toBeVisible();

    // Companion rail must have removed the wrong "鲲灵 AI" tab and keep only 2 tabs
    const rail = page.getByRole('complementary');
    await expect(rail.getByRole('button', { name: '课堂互动', exact: true })).toBeVisible();
    await expect(rail.getByRole('button', { name: '深读讲义', exact: true })).toBeVisible();
    await expect(page.getByText('鲲灵')).toHaveCount(0);

    const visitedSteps = new Set<string>();
    const nextBtn = page.getByTestId('student-demo-next-btn');

    let stepClicks = 0;
    while (stepClicks < 60) {
      await page.waitForTimeout(360);
      const stepHeader = await page.locator('[data-stage-canvas="1600x900"] header').innerText();
      const match = stepHeader.match(/(\d{2})\s*\/\s*13/);
      const currentStepNum = match ? Number(match[1]) : 0;
      const stepKey = `1-1-step-${String(currentStepNum).padStart(2, '0')}`;
      const isFirstVisit = !visitedSteps.has(stepKey);
      visitedSteps.add(stepKey);

      await auditStageFrame(page, `${stepKey}-click-${stepClicks}`);

      // Step-specific checks on first arrival
      if (isFirstVisit && currentStepNum === 1) {
        await expect(page.locator('[data-native-diagram="unit-1-1-hero"]')).toBeVisible();
      }
      if (isFirstVisit && currentStepNum === 3) {
        await expect(page.locator('[data-native-diagram="unit-1-1-nomoto-model"]')).toBeVisible();
        await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-1-1-nomoto-light.png` });
      }
      if (isFirstVisit && currentStepNum === 6) {
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-gain', [0.5, 1.5, 3.2, 5.2], '1-1 step-06 gain');
        await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-1-1-stage-light.png` });

        // Verify global floating Konling dialog carries Step 6 specific quick questions
        await konlingBtn.click();
        await expect(page.getByText('调大 K 的利弊')).toBeVisible({ timeout: 8_000 });
        await page.keyboard.press('Escape');

        // Also capture dark theme screenshot on Step 6
        await page.getByTestId('stage-theme-toggle').first().click();
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-1-1-stage-dark.png` });
        await page.getByTestId('stage-theme-toggle').first().click();
        await page.waitForTimeout(200);
      }
      if (isFirstVisit && currentStepNum === 9) {
        await expect(page.getByTestId('code-walkthrough-stage')).toBeVisible();
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-gain', [0.5, 2.0, 4.8], '1-1 step-09 gain');
      }
      if (isFirstVisit && currentStepNum === 10) {
        await expect(page.getByTestId('code-walkthrough-stage')).toBeVisible();
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-gain', [0.6, 3.5, 5.4], '1-1 step-10 gain');
      }
      if (isFirstVisit && currentStepNum === 11) {
        await expect(page.locator('[data-native-diagram="unit-1-1-roadmap"]')).toBeVisible();
      }
      if (isFirstVisit && currentStepNum === 13) {
        await expect(page.locator('[data-native-diagram="unit-1-1-infograph"]')).toBeVisible();
      }

      // On Step 3 beat 1, verify beat spotlight dimming: previous block dims while current block stays active
      if (currentStepNum === 3) {
        const activeBlocks = await page.locator('[data-beat-state="active"]').count();
        const dimmedBlocks = await page.locator('[data-beat-state="dimmed"]').count();
        if (dimmedBlocks > 0) {
          expect(activeBlocks).toBe(1);
        }
      }

      const disabled = await nextBtn.isDisabled();
      if (disabled) break;
      await nextBtn.click();
      stepClicks += 1;
    }

    expect(visitedSteps.size, `Expected all 13 steps of 1-1, visited: ${Array.from(visitedSteps).join(', ')}`).toBe(13);
    expect(pageErrors).toEqual([]);
  });

  test('2-2: click through all 13 steps & beats, verify native SVGs, sliders (steps 4, 5, 8, 9, 11), formula theater, Konling & mobile', async ({ page }) => {
    test.setTimeout(120_000);
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await installAuthenticatedStudentSession(page);
    await page.setViewportSize({ width: 1920, height: 1080 });

    await page.goto('/interactive-learning/courses/unit-2-2-time-domain-response/student/demo', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('classroom-student-stage')).toBeVisible();

    const konlingBtn = page.getByRole('button', { name: '打开控灵' });
    await expect(konlingBtn).toBeVisible({ timeout: 10_000 });
    const nextBtn = page.getByTestId('student-demo-next-btn');
    const visitedSteps = new Set<string>();

    let stepClicks = 0;
    while (stepClicks < 65) {
      await page.waitForTimeout(360);
      const stepHeader = await page.locator('[data-stage-canvas="1600x900"] header').innerText();
      const match = stepHeader.match(/(\d{2})\s*\/\s*13/);
      const currentStepNum = match ? Number(match[1]) : 0;
      const stepKey = `2-2-step-${String(currentStepNum).padStart(2, '0')}`;
      const isFirstVisit = !visitedSteps.has(stepKey);
      visitedSteps.add(stepKey);

      await auditStageFrame(page, `${stepKey}-click-${stepClicks}`);

      if (isFirstVisit && currentStepNum === 1) {
        await expect(page.locator('[data-native-diagram="unit-2-2-hero"]')).toBeVisible();
        // Verify 16:9 full-bleed fill when companion rail is collapsed (zero left/right dead bands at 1920x1080)
        await page.getByTestId('student-toggle-rail-btn').click();
        await expect(page.getByTestId('classroom-student-stage')).toHaveAttribute('data-immersive-stage', 'true');
        await page.waitForTimeout(300);
        const fullBleedRect = await page.locator('[data-stage-canvas="1600x900"]').boundingBox();
        expect(fullBleedRect?.width ?? 0, '16:9 collapsed-rail width must fill 1920px edge-to-edge').toBeGreaterThanOrEqual(1914);
        expect(fullBleedRect?.height ?? 0, '16:9 collapsed-rail height must fill 1080px edge-to-edge').toBeGreaterThanOrEqual(1074);
        await page.screenshot({ path: `${SCREENSHOT_DIR}/verify-2-2-step01-fullbleed-16x9.png` });
        await page.getByTestId('student-expand-rail-btn').click();
        await expect(page.getByTestId('classroom-student-stage')).toHaveAttribute('data-immersive-stage', 'false');
        await page.waitForTimeout(360);
      }
      if (isFirstVisit && currentStepNum === 3) {
        await expect(page.locator('[data-native-diagram="unit-2-2-test-inputs"]')).toBeVisible();
        await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-2-2-inputs-light.png` });
      }
      if (isFirstVisit && currentStepNum === 4) {
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-T', [0.6, 2.0, 3.6], '2-2 step-04 T');
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-K', [0.8, 2.4], '2-2 step-04 K');
      }
      if (isFirstVisit && currentStepNum === 5) {
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-zeta', [0.15, 0.65, 1.3], '2-2 step-05 zeta');
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-wn', [1.2, 4.5], '2-2 step-05 wn');
        await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-2-2-splane-light.png` });
      }
      if (isFirstVisit && currentStepNum === 6) {
        await expect(page.locator('[data-stage-step="step-06"] [data-lab-scene="curve_hotspot_quiz"]')).toBeVisible({ timeout: 10_000 });
        await expect(page.locator('[data-stage-step="step-06"] [data-testid="step-response-curve-path"]')).toHaveAttribute('d', /^M\d/, { timeout: 10_000 });
        await page.waitForTimeout(320);
        const svg = page.locator('[data-stage-step="step-06"] svg[aria-label="时域阶跃响应波形"]');
        await svg.click({ position: { x: 260, y: 150 } });
        await expect(page.getByText(/已标记曲线坐标/)).toBeVisible({ timeout: 5_000 });
      }
      if (isFirstVisit && currentStepNum === 8) {
        await expect(page.locator('[data-stage-step="step-08"] [data-testid="slider-zeta"]')).toBeVisible({ timeout: 10_000 });
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-zeta', [0.3, 0.7], '2-2 step-08 zeta');
      }
      if (isFirstVisit && currentStepNum === 11) {
        await expect(page.locator('[data-stage-step="step-11"] [data-testid="code-walkthrough-stage"]')).toBeVisible({ timeout: 10_000 });
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-zeta', [0.2, 0.7, 1.2], '2-2 step-11 zeta');
      }
      if (isFirstVisit && currentStepNum === 7) {
        await expect(page.getByTestId('formula-assembly-stage')).toBeVisible();
      }
      if (currentStepNum === 7) {
        // Capture dark screenshot once beat 4 formula assembly is fully assembled
        const lineCount = await page.locator('[data-formula-line]').count();
        if (lineCount === 4) {
          await page.getByTestId('stage-theme-toggle').first().click();
          await page.waitForTimeout(250);
          await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-2-2-formula-dark.png` });
          await page.getByTestId('stage-theme-toggle').first().click();
          await page.waitForTimeout(200);
        }
      }
      if (isFirstVisit && currentStepNum === 9) {
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-zeta', [0.25, 0.65], '2-2 step-09 zeta');
        await assertSliderUpdatesCurveWithoutFlicker(page, 'slider-wn', [2.0, 4.4], '2-2 step-09 wn');
        await expect(page.getByText('已落入双指标可行域')).toBeVisible({ timeout: 5_000 });
        await page.screenshot({ path: `${SCREENSHOT_DIR}/verify-2-2-step09-header.png` });

        // Verify global floating Konling dialog carries Step 9 specific quick questions
        await konlingBtn.click();
        await expect(page.getByText('可行域边界怎么画？')).toBeVisible({ timeout: 8_000 });
        await page.keyboard.press('Escape');
      }
      if (isFirstVisit && currentStepNum === 13) {
        await expect(page.locator('[data-native-diagram="unit-2-2-infograph"]')).toBeVisible();
      }
      if (currentStepNum === 13) {
        const takeawayCount = await page.locator('[data-beat-block]').count();
        if (takeawayCount === 4) {
          await page.waitForTimeout(320);
          await page.screenshot({ path: `${SCREENSHOT_DIR}/verify-2-2-step13-cards.png` });
        }
      }

      const disabled = await nextBtn.isDisabled();
      if (disabled) break;
      await nextBtn.click();
      stepClicks += 1;
    }

    expect(visitedSteps.size, `Expected all 13 steps of 2-2, visited: ${Array.from(visitedSteps).join(', ')}`).toBe(13);

    // Portrait mobile adaptive view verification (375x812)
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/interactive-learning/courses/unit-2-2-time-domain-response/student/demo?step=step-02', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('mobile-student-focus-view')).toBeVisible();
    const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
    expect(mobileOverflow).toBe(true);
    await page.screenshot({ path: `${SCREENSHOT_DIR}/pilot-2-2-mobile-portrait.png` });

    expect(pageErrors).toEqual([]);
  });

  test('pilot verification covers 1-1 and 2-2 cleanly', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    await page.goto('/interactive-learning/courses/unit-1-1-see-the-full-picture', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('unified-course-entry').first()).toBeVisible();

    await page.goto('/interactive-learning/courses/unit-2-2-time-domain-response', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('unified-course-entry').first()).toBeVisible();
  });
});
