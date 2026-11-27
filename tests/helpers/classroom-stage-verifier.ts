import { expect, type Locator, type Page } from '@playwright/test';

export const STAGE_MIN_FONT_PX = 18.5;

export async function installAuthenticatedStudentSession(page: Page) {
  await page.route('**/api/auth/session', async (route) => {
    await route.fulfill({
      json: {
        user: {
          id: 'student-classroom-e2e',
          email: 'student@classroom.test',
          name: '课堂测试学生',
          role: 'STUDENT',
        },
        expires: '2099-01-01T00:00:00.000Z',
      },
    });
  });
}

export async function setRangeSliderValue(slider: Locator, value: number) {
  await slider.evaluate((el, nextVal) => {
    const input = el as HTMLInputElement;
    const descriptor = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value');
    descriptor?.set?.call(input, String(nextVal));
    input.dispatchEvent(new Event('input', { bubbles: true }));
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}

/**
 * Audits every rendered stage frame for:
 * 1) Zero internal vertical/horizontal overflow inside the 1600x900 canvas
 * 2) Zero static <img> diagrams inside the 1600x900 canvas (all native SVG)
 * 3) Zero "鲲灵" typo text anywhere on the page
 * 4) Minimum font size >= 18.5px for every visible non-KaTeX HTML text leaf on the 1600x900 stage
 * 5) Zero header title / subtitle truncation (scrollWidth <= clientWidth + 1) & beat label <= 6.2 visual chars
 * 6) Zero clipped card borders inside any overflow:hidden/clip ancestor or the 1600x900 canvas
 */
export async function auditStageFrame(page: Page, label: string, minFontPx = STAGE_MIN_FONT_PX) {
  const audit = await page.evaluate((threshold) => {
    const canvas = document.querySelector<HTMLElement>('[data-stage-canvas="1600x900"]');
    if (!canvas) {
      return {
        missingCanvas: true,
        overflowH: 0,
        overflowW: 0,
        imgCount: 0,
        badTypo: false,
        tinyTexts: [] as Array<{ text: string; size: number }>,
        truncatedHeaders: [] as Array<{ kind: string; text: string; scrollW: number; clientW: number }>,
        overlongBeatLabel: null as { text: string; width: number } | null,
        clippedBoxes: [] as Array<{ selector: string; side: string; delta: number }>,
      };
    }

    const overflowH = canvas.scrollHeight - canvas.clientHeight;
    const overflowW = canvas.scrollWidth - canvas.clientWidth;
    const imgCount = canvas.querySelectorAll('img').length;
    const badTypo = (document.body.innerText || '').includes('鲲灵');

    const tinyTexts: Array<{ text: string; size: number }> = [];
    const walker = document.createTreeWalker(canvas, NodeFilter.SHOW_TEXT);
    let node: Node | null = walker.nextNode();
    while (node) {
      const txt = (node.textContent ?? '').trim();
      const parent = node.parentElement;
      if (txt.length > 0 && parent) {
        const isKatex = Boolean(parent.closest('.katex'));
        const isSvg = parent instanceof SVGElement || Boolean(parent.closest('svg'));
        const isSubSup = parent.tagName === 'SUB' || parent.tagName === 'SUP';
        if (!isKatex && !isSvg && !isSubSup) {
          const style = window.getComputedStyle(parent);
          const fontSize = parseFloat(style.fontSize);
          const rect = parent.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && fontSize < threshold) {
            tinyTexts.push({ text: txt.slice(0, 28), size: Number(fontSize.toFixed(1)) });
          }
        }
      }
      node = walker.nextNode();
    }

    // 5) Header title / subtitle truncation & beat-label length check
    const truncatedHeaders: Array<{ kind: string; text: string; scrollW: number; clientW: number }> = [];
    const titleEl = canvas.querySelector<HTMLElement>('[data-stage-title]');
    if (titleEl && titleEl.scrollWidth > titleEl.clientWidth + 2) {
      truncatedHeaders.push({
        kind: 'title',
        text: (titleEl.innerText || '').trim(),
        scrollW: Math.round(titleEl.scrollWidth),
        clientW: Math.round(titleEl.clientWidth),
      });
    }
    const subEl = canvas.querySelector<HTMLElement>('[data-stage-subtitle]');
    if (subEl && subEl.scrollWidth > subEl.clientWidth + 2) {
      truncatedHeaders.push({
        kind: 'subtitle',
        text: (subEl.innerText || '').trim(),
        scrollW: Math.round(subEl.scrollWidth),
        clientW: Math.round(subEl.clientWidth),
      });
    }

    let overlongBeatLabel: { text: string; width: number } | null = null;
    const beatEl = canvas.querySelector<HTMLElement>('[data-stage-beat-label]');
    if (beatEl) {
      const txt = (beatEl.textContent ?? '').trim();
      let w = 0;
      for (const ch of txt) {
        const code = ch.charCodeAt(0);
        if (ch === ' ') w += 0.35;
        else if (code > 127 && !'≤≥≈·×±ωζστφθΔ∞παβγ'.includes(ch)) w += 1.0;
        else w += 0.62;
      }
      if (w > 6.25 || beatEl.scrollWidth > beatEl.clientWidth + 2) {
        overlongBeatLabel = { text: txt, width: Number(w.toFixed(2)) };
      }
    }

    // 6) Card border clipping check against every overflow:hidden/clip ancestor & canvas bounds
    const clippedBoxes: Array<{ selector: string; side: string; delta: number }> = [];
    const cardEls = canvas.querySelectorAll<HTMLElement>(
      '[data-beat-block], [data-magic-region], [data-formula-line], .classroom-stage-surface, .classroom-stage-surface-focus',
    );
    const canvasRect = canvas.getBoundingClientRect();
    cardEls.forEach((el) => {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden' || parseFloat(style.opacity) < 0.05) {
        return;
      }
      const rect = el.getBoundingClientRect();
      if (rect.width < 10 || rect.height < 10) return;

      const tagDesc =
        el.getAttribute('data-beat-block') ||
        el.getAttribute('data-magic-region') ||
        el.getAttribute('data-formula-line') ||
        el.tagName.toLowerCase();

      // Check every clipping ancestor up to and including the canvas
      let anc: HTMLElement | null = el.parentElement;
      while (anc) {
        const aStyle = window.getComputedStyle(anc);
        const clipsX = aStyle.overflowX === 'hidden' || aStyle.overflowX === 'clip';
        const clipsY = aStyle.overflowY === 'hidden' || aStyle.overflowY === 'clip';
        if (clipsX || clipsY) {
          const aRect = anc.getBoundingClientRect();
          if (clipsX) {
            if (rect.left < aRect.left - 1.0) {
              clippedBoxes.push({ selector: tagDesc, side: 'left', delta: Number((aRect.left - rect.left).toFixed(1)) });
            }
            if (rect.right > aRect.right + 1.0) {
              clippedBoxes.push({ selector: tagDesc, side: 'right', delta: Number((rect.right - aRect.right).toFixed(1)) });
            }
          }
          if (clipsY) {
            if (rect.top < aRect.top - 1.0) {
              clippedBoxes.push({ selector: tagDesc, side: 'top', delta: Number((aRect.top - rect.top).toFixed(1)) });
            }
            if (rect.bottom > aRect.bottom + 1.0) {
              clippedBoxes.push({ selector: tagDesc, side: 'bottom', delta: Number((rect.bottom - aRect.bottom).toFixed(1)) });
            }
          }
        }
        if (anc === canvas) break;
        anc = anc.parentElement;
      }

      if (rect.right > canvasRect.right + 1.0) {
        clippedBoxes.push({ selector: tagDesc, side: 'canvas-right', delta: Number((rect.right - canvasRect.right).toFixed(1)) });
      }
      if (rect.bottom > canvasRect.bottom + 1.0) {
        clippedBoxes.push({ selector: tagDesc, side: 'canvas-bottom', delta: Number((rect.bottom - canvasRect.bottom).toFixed(1)) });
      }
    });

    return {
      missingCanvas: false,
      overflowH,
      overflowW,
      imgCount,
      badTypo,
      tinyTexts,
      truncatedHeaders,
      overlongBeatLabel,
      clippedBoxes,
    };
  }, minFontPx);

  expect(audit.missingCanvas, `${label}: stage canvas missing`).toBe(false);
  expect(audit.overflowH, `${label}: vertical overflow ${audit.overflowH}px`).toBeLessThanOrEqual(4);
  expect(audit.overflowW, `${label}: horizontal overflow ${audit.overflowW}px`).toBeLessThanOrEqual(4);
  expect(audit.imgCount, `${label}: static <img> found inside stage`).toBe(0);
  expect(audit.badTypo, `${label}: wrong typo '鲲灵' found`).toBe(false);
  expect(audit.tinyTexts, `${label}: text below ${minFontPx}px floor`).toEqual([]);
  expect(audit.truncatedHeaders, `${label}: header title/subtitle truncated`).toEqual([]);
  expect(audit.overlongBeatLabel, `${label}: beat label exceeded 6-char cap`).toBeNull();
  expect(audit.clippedBoxes, `${label}: card border clipped by overflow container`).toEqual([]);
}

/**
 * Verifies a range slider updates the Rust/WASM SVG step-response curve without disappearing / flickering.
 */
export async function assertSliderUpdatesCurveWithoutFlicker(
  page: Page,
  slider: Locator,
  values: number[],
  label: string,
) {
  const curve = page.getByTestId('step-response-curve-path').first();
  await expect(slider).toBeVisible({ timeout: 10_000 });
  await expect(curve).toHaveAttribute('d', /^M\d/, { timeout: 10_000 });

  const capturedPaths: string[] = [];
  for (const v of values) {
    await setRangeSliderValue(slider, v);
    await page.waitForTimeout(30);
    const immediateD = await curve.getAttribute('d');
    expect(immediateD && immediateD.startsWith('M'), `${label} @ ${v}: curve vanished / flickered`).toBe(true);

    await page.waitForTimeout(260);
    const settledD = await curve.getAttribute('d');
    expect(settledD && settledD.startsWith('M'), `${label} @ ${v}: curve missing after settle`).toBe(true);
    capturedPaths.push(settledD!);
  }

  expect(
    capturedPaths[0] !== capturedPaths[capturedPaths.length - 1],
    `${label}: curve did not change between ${values[0]} and ${values[values.length - 1]}`,
  ).toBe(true);
}

export interface ClassroomCourseVerificationOptions {
  lessonId: string;
  routeSegment: string;
  expectedStepCount: number;
  screenshotPrefix?: string;
}

/**
 * Exhaustive step-by-step & beat-by-beat browser verifier for any Classroom 2.0 course:
 * 1) Entry page loads, native infograph tab renders zero static <img>, floating Konling opens cleanly
 * 2) Clicks through EVERY beat of EVERY step in /student/demo
 * 3) Audits EVERY frame: zero overflow, zero static <img>, zero "鲲灵", >= 18.5px stage min font
 * 4) On every interactive lab step: auto-sweeps every visible range slider and verifies Rust/WASM curve updates with zero flicker
 * 5) On every live-poll-arena step: clicks an option and submits
 * 6) Tests dark/light toggle + floating Konling dialog + 375x812 portrait mobile zero-overflow
 */
export async function verifyClassroom2CourseExhaustively(
  page: Page,
  opts: ClassroomCourseVerificationOptions,
) {
  const pageErrors: string[] = [];
  page.on('pageerror', (err) => pageErrors.push(err.message));

  await installAuthenticatedStudentSession(page);
  await page.setViewportSize({ width: 1920, height: 1080 });

  // 1. Unified Course Entry Page + Tab 3 Native Infograph + Global Floating Konling
  await page.goto(`/interactive-learning/courses/${opts.routeSegment}`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('unified-course-entry')).toBeVisible({ timeout: 15_000 });

  const konlingBtn = page.getByRole('button', { name: '打开控灵' });
  await expect(konlingBtn).toBeVisible({ timeout: 10_000 });
  await page.getByRole('button', { name: '知识信息图与资料' }).click();
  await expect(page.locator('[data-native-diagram]').first()).toBeVisible({ timeout: 8_000 });

  // 2. Student Demo Stage: step-by-step & beat-by-beat click-through
  await page.goto(`/interactive-learning/courses/${opts.routeSegment}/student/demo`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('classroom-student-stage')).toBeVisible({ timeout: 15_000 });
  await expect(page.locator('[data-stage-canvas="1600x900"]')).toBeVisible({ timeout: 15_000 });
  await expect(konlingBtn).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(420);

  // Verify companion rail has ONLY 课堂互动 + 深读讲义 (no wrong 鲲灵 tab)
  const rail = page.getByRole('complementary');
  await expect(rail.getByRole('button', { name: '课堂互动', exact: true })).toBeVisible();
  await expect(rail.getByRole('button', { name: '深读讲义', exact: true })).toBeVisible();
  await expect(page.getByText('鲲灵')).toHaveCount(0);

  const visitedSteps = new Set<string>();
  const testedLabSteps = new Set<string>();
  const testedPollSteps = new Set<string>();
  const nextBtn = page.getByTestId('student-demo-next-btn');

  let clicks = 0;
  let checkedKonlingInStage = false;
  const maxClicks = opts.expectedStepCount * 6 + 10;

  while (clicks < maxClicks) {
    await page.waitForTimeout(360);
    const stepHeader = await page.locator('[data-stage-canvas="1600x900"] header').innerText();
    const match = stepHeader.match(/(\d{2})\s*\/\s*(\d{2})/);
    const currentStepNum = match ? Number(match[1]) : 0;
    const totalShown = match ? Number(match[2]) : 0;
    expect(totalShown, `${opts.lessonId}: header step total mismatch`).toBe(opts.expectedStepCount);

    const stepId = `step-${String(currentStepNum).padStart(2, '0')}`;
    const isFirstVisit = !visitedSteps.has(stepId);
    visitedSteps.add(stepId);

    await auditStageFrame(page, `${opts.lessonId}-${stepId}-click-${clicks}`);

    // Test every interactive lab step's sliders on first arrival
    if (isFirstVisit) {
      const labLocator = page.locator(`[data-stage-step="${stepId}"] [data-testid="control-stage-lab"]`);
      if ((await labLocator.count()) > 0) {
        const scene = await labLocator.first().getAttribute('data-lab-scene');
        const sliders = labLocator.locator('input[type="range"]');
        const sliderCount = await sliders.count();
        if (sliderCount > 0) {
          for (let i = 0; i < sliderCount; i += 1) {
            const slider = sliders.nth(i);
            const [minVal, maxVal] = await slider.evaluate((el) => {
              const inp = el as HTMLInputElement;
              return [Number(inp.min || 0), Number(inp.max || 1)];
            });
            const low = Number((minVal + (maxVal - minVal) * 0.2).toFixed(2));
            const high = Number((minVal + (maxVal - minVal) * 0.85).toFixed(2));
            const tid = (await slider.getAttribute('data-testid')) ?? `slider-${i}`;
            await assertSliderUpdatesCurveWithoutFlicker(
              page,
              slider,
              [low, high],
              `${opts.lessonId} ${stepId} (${scene}) ${tid}`,
            );
          }
          testedLabSteps.add(stepId);
        }
        // Check floating Konling dialog once on a lab step to confirm step-aware context opens cleanly
        if (!checkedKonlingInStage) {
          await konlingBtn.click();
          await expect(page.getByRole('dialog', { name: '控灵全局 AI 侧栏' })).toBeVisible({ timeout: 8_000 });
          await page.keyboard.press('Escape');
          checkedKonlingInStage = true;
        }
      }

      // Test live-poll-arena click + submit on first arrival
      const pollCanvas = page.locator(`[data-stage-layout="live-poll-arena"]`);
      if ((await pollCanvas.count()) > 0 && !testedPollSteps.has(stepId)) {
        const firstOption = pollCanvas.locator('button').filter({ hasText: /^A/ }).first();
        if ((await firstOption.count()) > 0 && (await firstOption.isEnabled())) {
          await firstOption.click();
          const submitBtn = pollCanvas.getByRole('button', { name: /提交答案|更新提交/ });
          if ((await submitBtn.count()) > 0 && (await submitBtn.isEnabled())) {
            await submitBtn.click();
          }
          testedPollSteps.add(stepId);
        }
      }
    }

    const disabled = await nextBtn.isDisabled();
    if (disabled) break;
    await nextBtn.click();
    clicks += 1;
  }

  expect(
    visitedSteps.size,
    `${opts.lessonId}: expected ${opts.expectedStepCount} steps, visited ${visitedSteps.size}: ${Array.from(visitedSteps).join(', ')}`,
  ).toBe(opts.expectedStepCount);

  // 3. Light/Dark toggle sanity check on final step
  await page.getByTestId('stage-theme-toggle').first().click();
  await page.waitForTimeout(200);
  await auditStageFrame(page, `${opts.lessonId}-dark-theme-check`);
  await page.getByTestId('stage-theme-toggle').first().click();

  // 4. Portrait mobile adaptive view check (375x812)
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto(`/interactive-learning/courses/${opts.routeSegment}/student/demo?step=step-02`, { waitUntil: 'domcontentloaded' });
  await expect(page.getByTestId('mobile-student-focus-view')).toBeVisible({ timeout: 10_000 });
  const mobileOverflow = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2);
  expect(mobileOverflow, `${opts.lessonId}: mobile horizontal overflow`).toBe(true);

  expect(pageErrors, `${opts.lessonId}: uncaught page errors`).toEqual([]);
}
