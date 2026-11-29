import { expect, test } from '@playwright/test';

const BASE_URL = process.env.PLAYWRIGHT_BASE_URL || 'http://localhost:3001';
const ARTIFACT_DIR =
  '/Users/YW/.gemini/antigravity/brain/cb6935a8-c770-4b9e-bbc2-badfa2a51e92';

test.describe('Interactive HTML Handout Book & 1-3 Exemplar', () => {
  test('navigates hub -> Cmd+K search -> 1-3 full e-book (3 themes, tips, param-linked WASM, quickcheck) -> print cleanly', async ({
    page,
  }) => {
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    // 1. Entry from /interactive-learning -> /interactive-learning/handouts
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning`, { waitUntil: 'domcontentloaded' });
    await page.getByRole('link', { name: /互动讲义/ }).first().click();
    await page.waitForURL('**/interactive-learning/handouts');
    await expect(page.getByTestId('handout-book-hub')).toBeVisible();
    await expect(page.getByTestId('handout-card-1-3')).toBeVisible();

    // 2. Open Cmd+K global book search and find "虚拟弹簧"
    await page.getByTestId('hub-open-global-search-btn').click();
    await expect(page.getByTestId('handout-search-modal')).toBeVisible();
    await page.getByTestId('handout-search-input').fill('虚拟弹簧');
    const hit = page.locator('[data-testid^="handout-search-hit-1-3-"]').first();
    await expect(hit).toBeVisible();
    await hit.click();
    await page.waitForURL('**/interactive-learning/handouts/1-3*');

    // 3. Verify 1-3 interactive e-book content & zero raw directive leakage
    const reader = page.getByTestId('interactive-handout-reader');
    await expect(reader).toBeVisible();
    const bodyText = await reader.innerText();
    expect(bodyText).toContain('虚拟弹簧');
    expect(bodyText).not.toContain('{{tip|');
    expect(bodyText).not.toContain('{{param|');
    expect(bodyText).not.toContain(':::lab');
    expect(bodyText).not.toContain(':::quickcheck');
    expect(bodyText).not.toContain('知识类型：');
    expect(bodyText).not.toContain('**');

    // Verify KaTeX rendered without error markers
    expect(await page.locator('.katex').count()).toBeGreaterThan(10);
    expect(await page.locator('.katex-error').count()).toBe(0);

    // 4. Test inline popover tip (clicks open cleanly & renders math inside)
    const tipTrigger = page.getByTestId('handout-inline-tip-trigger').first();
    await tipTrigger.click();
    await expect(page.getByTestId('handout-inline-tip-popover')).toBeVisible();
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-porcelain-tip.png`,
    });
    // Close pinned tip
    await tipTrigger.click();

    // 5. Test theme switching (Porcelain -> Paper -> Dark)
    await page.getByTestId('handout-theme-paper').click();
    await expect(reader).toHaveAttribute('data-handout-theme', 'paper');
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-paper.png`,
    });

    await page.getByTestId('handout-theme-dark').click();
    await expect(reader).toHaveAttribute('data-handout-theme', 'dark');

    // 6. Test prose-linked parameter trigger driving embedded Rust/WASM root_locus_lab
    await expect(reader).toContainText('表 1-3-1');
    await expect(reader).toContainText('习题 1');
    await expect(reader).toContainText('习题 2');
    await expect(reader).toContainText('习题 3');
    expect(bodyText).not.toContain('包络衰减速');
    expect(bodyText).not.toContain('右方那颗延迟极点');

    const paramBtnK8 = page.getByTestId('handout-param-trigger-ship-rl-lab').filter({ hasText: 'K = 8' });
    await paramBtnK8.scrollIntoViewIfNeeded();
    await paramBtnK8.click();
    await expect(page.getByTestId('handout-param-toast')).toContainText('K = 8');
    const shipLab = page.getByTestId('handout-lab-ship-rl-lab');
    await expect(shipLab).toBeVisible();
    await expect(shipLab.getByTestId('slider-gain')).toHaveValue('8');
    await expect(shipLab.getByTestId('lab-metric-ts')).toContainText('±5%');
    await expect(shipLab.getByTestId('lab-metric-ts')).toContainText('1.04s');
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-dark-wasm.png`,
    });

    // Click K = 25 preset and verify overshoot/pole readout
    const paramBtnK25 = page.getByTestId('handout-param-trigger-ship-rl-lab').filter({ hasText: 'K = 25' });
    await paramBtnK25.scrollIntoViewIfNeeded();
    await paramBtnK25.click();
    await expect(shipLab.getByTestId('slider-gain')).toHaveValue('25');
    await expect(shipLab.getByTestId('lab-metric-mp')).toContainText('25.4%');
    await shipLab.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-k25.png`,
    });

    // Reset back to porcelain for crisp reading check
    await page.getByTestId('handout-theme-porcelain').click();

    // 7. Test 3rd-order lag lab: K = 36 marginal oscillation vs K = 48 unstable divergence
    const lagLab = page.getByTestId('handout-lab-lag-ship-lab');
    const lagTrigger36 = page.getByTestId('handout-param-trigger-lag-ship-lab').filter({ hasText: 'K = 36' });
    await lagTrigger36.scrollIntoViewIfNeeded();
    await lagTrigger36.click();
    await expect(lagLab.getByTestId('slider-gain')).toHaveValue('36');
    await expect(lagLab.getByTestId('lab-stability-badge')).toContainText('临界等幅振荡');
    await lagLab.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-lag-k36.png`,
    });

    const lagTrigger = page.getByTestId('handout-param-trigger-lag-ship-lab').filter({ hasText: 'K = 48' });
    await lagTrigger.scrollIntoViewIfNeeded();
    await lagTrigger.click();
    await expect(lagLab.getByTestId('slider-gain')).toHaveValue('48');
    await expect(lagLab.getByTestId('lab-stability-badge')).toContainText('失稳越界');

    // 8. Test DeepDive expansion & QuickCheck self-check submission
    const deepDiveBtn = page.getByTestId('handout-deepdive-dd-three-regimes-math').getByRole('button').first();
    await deepDiveBtn.scrollIntoViewIfNeeded();
    await deepDiveBtn.click();
    await expect(page.getByTestId('handout-deepdive-dd-three-regimes-math')).toContainText('rlocus(G0)');

    const qcCard = page.getByTestId('handout-quickcheck-1-3-qc-1');
    await qcCard.scrollIntoViewIfNeeded();
    await qcCard.getByRole('button', { name: /s = -3，K = 9/ }).click();
    await qcCard.getByRole('button', { name: '核对判断' }).click();
    await expect(qcCard).toContainText('判断准确');

    // 8b. Check interactive HTML formula rendering, equation numbering, symbol table, and PDF link
    expect(await page.locator('.katex-error').count()).toBe(0);
    const readerText = await page.locator('body').innerText();
    expect(readerText).not.toContain(':::deepdive');

    const displayMathText = (await page.locator('.katex-display').allInnerTexts()).join('\n');
    for (const eqTag of ['(1-3-1)', '(1-3-2)', '(1-3-3)', '(1-3-7)', '(1-3-8)', '(1-3-9)', '(1-3-14)', '(1-3-16)']) {
      expect(displayMathText).toContain(eqTag);
    }

    const symbolRows = page.locator('[data-testid^="handout-symbol-row-"]');
    expect(await symbolRows.count()).toBeGreaterThanOrEqual(14);
    for (let idx = 6; idx <= 13; idx += 1) {
      await expect(page.getByTestId(`handout-symbol-row-${idx}`).locator('.katex').first()).toBeVisible();
    }
    const allSymbolText = (await symbolRows.allInnerTexts()).join('\n');
    for (const rawSym of ['\\sigma', '\\omega_d', '\\zeta', '\\operatorname', '\\pm']) {
      expect(allSymbolText).not.toContain(rawSym);
    }

    const pdfPrintLink = page.getByTestId('handout-pdf-print-link');
    await expect(pdfPrintLink).toHaveAttribute('href', '/course-runtime/lessons/1-3/1-3-handout.pdf');
    const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/1-3/1-3-handout.pdf`);
    expect(pdfRes.status()).toBe(200);
    expect(pdfRes.headers()['content-type']).toContain('application/pdf');
    const pdfBuf = await pdfRes.body();
    expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

    await symbolRows.first().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-eq-and-symbols.png`,
    });

    // 9. Test Notes panel in guest mode (zero 401 requests)
    await page.getByRole('button', { name: /笔记/ }).click();
    await expect(page.getByTestId('handout-notes-guest-card')).toBeVisible();

    // 10. Check A4 print route has zero raw directive/LaTeX leakage, all 16 display equations, and PDF toolbar link
    await page.goto(`${BASE_URL}/interactive-learning/lessons/1-3/handout-print`, {
      waitUntil: 'domcontentloaded',
    });
    const printReady = page.locator('[data-handout-print-ready="true"]');
    await expect(printReady).toBeVisible();
    expect(await printReady.locator('.katex-error').count()).toBe(0);
    expect(await printReady.locator('.katex-display').count()).toBe(16);
    const printText = await printReady.innerText();
    expect(printText).toContain('细节注释');
    expect(printText).toContain('(1-3-1)');
    expect(printText).toContain('(1-3-16)');
    for (const leaked of ['\\frac', '\\Phi', '\\sigma', '\\omega_d', ':::deepdive', '{{tip|', '{{param|', ':::lab']) {
      expect(printText).not.toContain(leaked);
    }
    await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
      'href',
      '/course-runtime/lessons/1-3/1-3-handout.pdf',
    );
    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-handout-1-3-print.png`,
    });

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('1-3 classroom side rail & drawer sync cleanly to current step and open fullscreen e-book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `${BASE_URL}/interactive-learning/courses/unit-1-3-parameter-pole-migration/student/demo?step=step-05`,
      { waitUntil: 'domcontentloaded' },
    );

    // Switch companion rail tab to "深读讲义" (2nd button; 1st is stage topbar drawer trigger)
    await page.getByRole('button', { name: '深读讲义' }).last().click();
    const railCompanion = page.getByTestId('classroom-handout-rail-companion');
    await expect(railCompanion).toBeVisible();
    await expect(railCompanion).toContainText('顿悟时刻');
    await expect(railCompanion).toContainText('对应当前幕');

    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-classroom-1-3-handout-rail.png`,
    });

    // Click fullscreen e-book link with step & returnTo preserved
    const fullLink = railCompanion.getByTestId('handout-fullscreen-link');
    await expect(fullLink).toHaveAttribute('href', /\/interactive-learning\/handouts\/1-3\?step=step-05/);

    // Verify slide-over drawer opens cleanly too
    await page.getByTestId('open-handout-drawer-btn').click();
    await expect(page.getByTestId('handout-drawer')).toBeVisible();
    await expect(page.getByTestId('classroom-handout-drawer-companion')).toContainText('虚拟弹簧');
  });
});

test.describe('Volume 1 Remaining Lessons (1-1, 1-2, 1-4, 1-5) Verification', () => {
  test('renders 1-1, 1-2, 1-4, 1-5 e-books, interactive WASM labs, web-print equations, and PDFs cleanly', async ({
    page,
  }) => {
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hubMain = page.getByRole('main');
    await expect(hubMain.getByTestId('handout-book-hub')).toBeVisible();
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-5']) {
      await expect(hubMain.getByTestId(`handout-card-${id}`)).toBeVisible();
    }

    const lessons = ['1-1', '1-2', '1-4', '1-5'] as const;
    for (const id of lessons) {
      await page.goto(`${BASE_URL}/interactive-learning/handouts/${id}`, {
        waitUntil: 'domcontentloaded',
      });
      const reader = page.locator('[data-testid="interactive-handout-reader"]:visible');
      await expect(reader).toBeVisible();

      const bodyText = await reader.innerText();
      for (const leaked of ['{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', '\\frac', '\\text{', '$K$']) {
        expect(bodyText).not.toContain(leaked);
      }

      expect(await reader.locator('.katex-error').count()).toBe(0);
      expect(await reader.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const displayMathText = (await reader.locator('.katex-display').allInnerTexts()).join('\n');
      expect(displayMathText).toContain(`(${id}-1)`);

      const symbolRows = reader.locator('[data-testid^="handout-symbol-row-"]');
      expect(await symbolRows.count()).toBeGreaterThanOrEqual(5);
      await expect(symbolRows.first().locator('.katex').first()).toBeVisible();

      let targetLabLocator = reader.locator('[data-testid^="handout-lab-"]').first();
      if (id === '1-1') {
        const lab = page.getByTestId('handout-lab-ship-panoramic-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-gain')).toBeVisible();
        targetLabLocator = lab;
      } else if (id === '1-2') {
        const lab = page.getByTestId('handout-lab-pole-map-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-zeta')).toHaveAttribute('step', '0.01');
        targetLabLocator = lab;
      } else if (id === '1-4') {
        const lab = page.getByTestId('handout-lab-bode-nyquist-dual-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('lab-metric-pm')).toBeVisible();
        expect(await lab.getByTestId('slider-T').count()).toBe(0);
        targetLabLocator = lab;
      } else if (id === '1-5') {
        const lab = page.getByTestId('handout-lab-three-domain-sweep-lab');
        const k42Trigger = page
          .getByTestId('handout-param-trigger-three-domain-sweep-lab')
          .filter({ hasText: 'K=42' })
          .first();
        await k42Trigger.scrollIntoViewIfNeeded();
        await k42Trigger.click();
        await lab.scrollIntoViewIfNeeded();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('42');
        await expect(lab.getByTestId('lab-stability-badge')).toContainText('临界等幅振荡');
        await expect(lab.getByTestId('lab-metric-pm')).toBeVisible();

        const k46Trigger = page
          .getByTestId('handout-param-trigger-three-domain-sweep-lab')
          .filter({ hasText: 'K=46' })
          .first();
        await k46Trigger.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('46');
        await expect(lab.getByTestId('lab-stability-badge')).toContainText('失稳越界');

        // Switch back to K=42 for crisp critical screenshot
        await k42Trigger.click();
        await expect(lab.getByTestId('lab-stability-badge')).toContainText('临界等幅振荡');
        targetLabLocator = lab;
      }

      await targetLabLocator.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${ARTIFACT_DIR}/verify-handout-${id}.png`,
      });

      const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/${id}/${id}-handout.pdf`);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const pdfBuf = await pdfRes.body();
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await page.goto(`${BASE_URL}/interactive-learning/lessons/${id}/handout-print`, {
        waitUntil: 'load',
      });
      const printReady = page.locator('main[data-handout-print-ready="true"]:visible');
      await expect(printReady).toBeVisible();
      expect(await printReady.locator('.katex-error').count()).toBe(0);
      expect(await printReady.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const printText = await printReady.innerText();
      expect(printText).toContain(`(${id}-1)`);
      for (const leaked of ['\\frac', '{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck']) {
        expect(printText).not.toContain(leaked);
      }
      await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
        'href',
        `/course-runtime/lessons/${id}/${id}-handout.pdf`,
      );
    }

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });
});

test.describe('Volume 2 Lessons (2-1, 2-2, 2-3, 2-4) Verification', () => {
  test('renders 2-1..2-4 e-books, interactive WASM labs (feasibleRegion & showNyquist), web-print equations, and PDFs cleanly', async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hubMain = page.getByRole('main');
    await expect(hubMain.getByTestId('handout-book-hub')).toBeVisible();
    for (const id of ['2-1', '2-2', '2-3', '2-4']) {
      await expect(hubMain.getByTestId(`handout-card-${id}`)).toBeVisible();
    }

    const lessons = ['2-1', '2-2', '2-3', '2-4'] as const;
    for (const id of lessons) {
      await page.goto(`${BASE_URL}/interactive-learning/handouts/${id}`, {
        waitUntil: 'domcontentloaded',
      });
      const reader = page.locator('[data-testid="interactive-handout-reader"]:visible');
      await expect(reader).toBeVisible();

      const bodyText = await reader.innerText();
      for (const leaked of ['{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', '\\frac', '\\text{', '$K$']) {
        expect(bodyText).not.toContain(leaked);
      }

      expect(await reader.locator('.katex-error').count()).toBe(0);
      expect(await reader.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const displayMathText = (await reader.locator('.katex-display').allInnerTexts()).join('\n');
      expect(displayMathText).toContain(`(${id}-1)`);

      const symbolRows = reader.locator('[data-testid^="handout-symbol-row-"]');
      expect(await symbolRows.count()).toBeGreaterThanOrEqual(5);
      await expect(symbolRows.first().locator('.katex').first()).toBeVisible();

      let targetLabLocator = reader.locator('[data-testid^="handout-lab-"]').first();
      if (id === '2-1') {
        const lab = page.getByTestId('handout-lab-2-1-ship-loop-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-gain')).toBeVisible();
        targetLabLocator = lab;
      } else if (id === '2-2') {
        const lab = page.getByTestId('handout-lab-2-2-feasible-lab');
        const passTrigger = page
          .getByTestId('handout-param-trigger-2-2-feasible-lab')
          .filter({ hasText: '满足例题二更严约束' })
          .first();
        await passTrigger.scrollIntoViewIfNeeded();
        await passTrigger.click();
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-zeta')).toHaveValue('0.6');
        await expect(lab).toContainText('已落入双指标可行域');
        targetLabLocator = lab;
      } else if (id === '2-3') {
        const lab = page.getByTestId('handout-lab-2-3-bode-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-gain')).toBeVisible();
        await expect(lab.getByTestId('slider-T')).toBeVisible();
        await expect(lab.getByTestId('bode-mag-path')).toBeVisible();
        await expect(lab.getByTestId('bode-phase-path')).toBeVisible();
        targetLabLocator = lab;
      } else if (id === '2-4') {
        const lab = page.getByTestId('handout-lab-2-4-nyquist-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('nyquist-curve-path')).toBeVisible();
        expect(await lab.getByTestId('slider-T').count()).toBe(0);
        const critTrigger = page
          .getByTestId('handout-param-trigger-2-4-nyquist-lab')
          .filter({ hasText: '临界压线' })
          .first();
        await critTrigger.scrollIntoViewIfNeeded();
        await critTrigger.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('7');
        await expect(lab.getByTestId('lab-metric-pm')).toContainText('0.0°');
        const defaultTrigger = page
          .getByTestId('handout-param-trigger-2-4-nyquist-lab')
          .filter({ hasText: '例题二工况' })
          .first();
        await defaultTrigger.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('4');
        targetLabLocator = lab;
      }

      await targetLabLocator.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${ARTIFACT_DIR}/verify-handout-${id}.png`,
      });

      const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/${id}/${id}-handout.pdf`);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const pdfBuf = await pdfRes.body();
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await page.goto(`${BASE_URL}/interactive-learning/lessons/${id}/handout-print`, {
        waitUntil: 'load',
      });
      const printReady = page.locator('main[data-handout-print-ready="true"]:visible');
      await expect(printReady).toBeVisible();
      expect(await printReady.locator('.katex-error').count()).toBe(0);
      expect(await printReady.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const printText = await printReady.innerText();
      expect(printText).toContain(`(${id}-1)`);
      for (const leaked of ['\\frac', '{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck']) {
        expect(printText).not.toContain(leaked);
      }
      await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
        'href',
        `/course-runtime/lessons/${id}/${id}-handout.pdf`,
      );
    }

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('2-2 classroom side rail syncs to current step and links cleanly to fullscreen e-book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `${BASE_URL}/interactive-learning/courses/unit-2-2-time-domain-response/student/demo?step=step-08`,
      { waitUntil: 'domcontentloaded' },
    );

    await page.getByRole('button', { name: '深读讲义' }).last().click();
    const railCompanion = page.getByTestId('classroom-handout-rail-companion');
    await expect(railCompanion).toBeVisible();
    await expect(railCompanion).toContainText('例题 2-2-1');
    await expect(railCompanion).toContainText('对应当前幕');

    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-classroom-2-2-handout-rail.png`,
    });

    const fullLink = railCompanion.getByTestId('handout-fullscreen-link');
    await expect(fullLink).toHaveAttribute('href', /\/interactive-learning\/handouts\/2-2\?step=step-08/);
  });
});

test.describe('Volume 3 Lessons (3-1..3-9) Verification', () => {
  test('renders 3-1..3-9 e-books, derivations, WASM labs, web-print equations, and PDFs cleanly', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const vol3Ids = ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9'] as const;

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hubMain = page.getByRole('main');
    await expect(hubMain.getByTestId('handout-book-hub')).toBeVisible();
    for (const id of vol3Ids) {
      const card = hubMain.getByTestId(`handout-card-${id}`);
      await expect(card).toBeVisible();
      await expect(card).toContainText('全互动精装');
    }

    for (const id of vol3Ids) {
      await page.goto(`${BASE_URL}/interactive-learning/handouts/${id}`, {
        waitUntil: 'domcontentloaded',
      });
      const reader = page.locator('[data-testid="interactive-handout-reader"]:visible');
      await expect(reader).toBeVisible();

      const bodyText = await reader.innerText();
      for (const leaked of [
        '{{tip|',
        '{{param|',
        ':::lab',
        ':::deepdive',
        ':::quickcheck',
        ':::derivation',
        '<!--',
        '\\frac',
        '\\text{',
        '$K$',
      ]) {
        expect(bodyText).not.toContain(leaked);
      }

      expect(await reader.locator('.katex-error').count()).toBe(0);
      expect(await reader.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const displayMathText = (await reader.locator('.katex-display').allInnerTexts()).join('\n');
      expect(displayMathText).toContain(`(${id}-1)`);

      const symbolRows = reader.locator('[data-testid^="handout-symbol-row-"]');
      expect(await symbolRows.count()).toBeGreaterThanOrEqual(5);
      await expect(symbolRows.first().locator('.katex').first()).toBeVisible();

      if (id === '3-7' || id === '3-8' || id === '3-9') {
        const deriv = reader.locator('[data-testid^="handout-derivation-"]').first();
        await deriv.scrollIntoViewIfNeeded();
        const expandBtn = deriv.getByRole('button', { name: '全部展开' });
        if ((await expandBtn.count()) > 0) {
          await expandBtn.click();
        }
        expect(await deriv.locator('.katex-error').count()).toBe(0);
        expect(await deriv.innerText()).not.toContain('$');
      }

      let targetLabLocator = reader.locator('[data-testid^="handout-lab-"]').first();
      await expect(targetLabLocator).toBeVisible();
      if (id === '3-7') {
        const lab = reader.getByTestId('handout-lab-3-7-pi-elim-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-kp')).toBeVisible();
        targetLabLocator = lab;
      } else if (id === '3-8') {
        const lab = reader.getByTestId('handout-lab-3-8-nyquist-stability-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('nyquist-curve-path')).toBeVisible();
        const safeBtn = reader
          .getByTestId('handout-param-trigger-3-8-nyquist-stability-lab')
          .filter({ hasText: '安全裕度' })
          .first();
        await safeBtn.scrollIntoViewIfNeeded();
        await safeBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('40');
        const unstableBtn = reader
          .getByTestId('handout-param-trigger-3-8-nyquist-stability-lab')
          .filter({ hasText: '顺时针双圈失稳' })
          .first();
        await unstableBtn.scrollIntoViewIfNeeded();
        await unstableBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('110');
        targetLabLocator = lab;
      } else if (id === '3-9') {
        const lab = reader.getByTestId('handout-lab-3-9-ship-baseline-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        const lowBtn = reader
          .getByTestId('handout-param-trigger-3-9-ship-baseline-lab')
          .filter({ hasText: '低增益保守' })
          .first();
        await lowBtn.scrollIntoViewIfNeeded();
        await lowBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('0.8');
        const highBtn = reader
          .getByTestId('handout-param-trigger-3-9-ship-baseline-lab')
          .filter({ hasText: '高增益强振荡' })
          .first();
        await highBtn.scrollIntoViewIfNeeded();
        await highBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('6');
        targetLabLocator = lab;
      }

      await targetLabLocator.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${ARTIFACT_DIR}/verify-handout-${id}.png`,
      });

      const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/${id}/${id}-handout.pdf`);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const pdfBuf = await pdfRes.body();
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await page.goto(`${BASE_URL}/interactive-learning/lessons/${id}/handout-print`, {
        waitUntil: 'load',
      });
      const printReady = page.locator('main[data-handout-print-ready="true"]:visible');
      await expect(printReady).toBeVisible();
      expect(await printReady.locator('.katex-error').count()).toBe(0);
      expect(await printReady.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const printText = await printReady.innerText();
      expect(printText).toContain(`(${id}-1)`);
      for (const leaked of ['\\frac', '{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', ':::derivation']) {
        expect(printText).not.toContain(leaked);
      }
      await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
        'href',
        `/course-runtime/lessons/${id}/${id}-handout.pdf`,
      );
    }

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('3-8 classroom side rail syncs to current step and links cleanly to fullscreen e-book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `${BASE_URL}/interactive-learning/courses/unit-3-8-frequency-domain-translation-judgment/student/demo?step=step-12`,
      { waitUntil: 'domcontentloaded' },
    );

    await page.getByRole('button', { name: '深读讲义' }).last().click();
    const railCompanion = page.getByTestId('classroom-handout-rail-companion');
    await expect(railCompanion).toBeVisible();
    await expect(railCompanion).toContainText('例题 3-8-3');
    await expect(railCompanion).toContainText('对应当前幕');

    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-classroom-3-8-handout-rail.png`,
    });

    const fullLink = railCompanion.getByTestId('handout-fullscreen-link');
    await expect(fullLink).toHaveAttribute('href', /\/interactive-learning\/handouts\/3-8\?step=step-12/);
  });
});

test.describe('Volume 4 Lessons (4-1..4-7) Verification', () => {
  test('renders 4-1..4-7 e-books, derivations, WASM labs, web-print equations, and PDFs cleanly', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    const vol4Ids = ['4-1', '4-2', '4-3', '4-4', '4-5', '4-6', '4-7'] as const;

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hubMain = page.getByRole('main');
    await expect(hubMain.getByTestId('handout-book-hub')).toBeVisible();
    for (const id of vol4Ids) {
      const card = hubMain.getByTestId(`handout-card-${id}`);
      await expect(card).toBeVisible();
      await expect(card).toContainText('全互动精装');
    }

    for (const id of vol4Ids) {
      await page.goto(`${BASE_URL}/interactive-learning/handouts/${id}`, {
        waitUntil: 'domcontentloaded',
      });
      const reader = page.locator('[data-testid="interactive-handout-reader"]:visible');
      await expect(reader).toBeVisible();

      const bodyText = await reader.innerText();
      for (const leaked of [
        '{{tip|',
        '{{param|',
        ':::lab',
        ':::deepdive',
        ':::quickcheck',
        ':::derivation',
        '<!--',
        '\\frac',
        '\\text{',
        '$K$',
      ]) {
        expect(bodyText).not.toContain(leaked);
      }

      expect(await reader.locator('.katex-error').count()).toBe(0);
      expect(await reader.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const displayMathText = (await reader.locator('.katex-display').allInnerTexts()).join('\n');
      expect(displayMathText).toContain(`(${id}-1)`);

      const symbolRows = reader.locator('[data-testid^="handout-symbol-row-"]');
      expect(await symbolRows.count()).toBeGreaterThanOrEqual(5);
      await expect(symbolRows.first().locator('.katex').first()).toBeVisible();

      const derivCount = await reader.locator('[data-testid^="handout-derivation-"]').count();
      if (derivCount > 0) {
        const deriv = reader.locator('[data-testid^="handout-derivation-"]').first();
        await deriv.scrollIntoViewIfNeeded();
        const expandBtn = deriv.getByRole('button', { name: '全部展开' });
        if ((await expandBtn.count()) > 0) {
          await expandBtn.click();
        }
        expect(await deriv.locator('.katex-error').count()).toBe(0);
        expect(await deriv.innerText()).not.toContain('$');
      }

      let targetLabLocator = reader.locator('[data-testid^="handout-lab-"]').first();
      await expect(targetLabLocator).toBeVisible();
      if (id === '4-6') {
        const lab = reader.getByTestId('handout-lab-4-6-pid-role-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('slider-kp')).toBeVisible();
        const presetBtn = lab.getByRole('button', { name: '弱积分低超调达标' });
        await presetBtn.scrollIntoViewIfNeeded();
        await presetBtn.click();
        await expect(lab.getByTestId('slider-kp')).toHaveValue('1.6');
        targetLabLocator = lab;
      } else if (id === '4-7') {
        const lab = reader.getByTestId('handout-lab-4-7-inertia-drift-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        await expect(lab.getByTestId('nyquist-curve-path')).toBeVisible();
        const presetBtn = lab.getByRole('button', { name: '降增益守住安全底线' });
        await presetBtn.scrollIntoViewIfNeeded();
        await presetBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('0.4');
        targetLabLocator = lab;
      }

      await targetLabLocator.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${ARTIFACT_DIR}/verify-handout-${id}.png`,
      });

      const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/${id}/${id}-handout.pdf`);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const pdfBuf = await pdfRes.body();
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await page.goto(`${BASE_URL}/interactive-learning/lessons/${id}/handout-print`, {
        waitUntil: 'load',
      });
      const printReady = page.locator('main[data-handout-print-ready="true"]:visible');
      await expect(printReady).toBeVisible();
      expect(await printReady.locator('.katex-error').count()).toBe(0);
      expect(await printReady.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const printText = await printReady.innerText();
      expect(printText).toContain(`(${id}-1)`);
      for (const leaked of ['\\frac', '{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', ':::derivation']) {
        expect(printText).not.toContain(leaked);
      }
      await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
        'href',
        `/course-runtime/lessons/${id}/${id}-handout.pdf`,
      );
    }

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('4-7 classroom side rail syncs to current step and links cleanly to fullscreen e-book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `${BASE_URL}/interactive-learning/courses/unit-4-7-destroyer-hifi-design-closure/student/demo?step=step-06`,
      { waitUntil: 'domcontentloaded' },
    );

    await page.getByRole('button', { name: '深读讲义' }).last().click();
    const railCompanion = page.getByTestId('classroom-handout-rail-companion');
    await expect(railCompanion).toBeVisible();
    await expect(railCompanion).toContainText('四、传统经典设计');
    await expect(railCompanion).toContainText('对应当前幕');

    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-classroom-4-7-handout-rail.png`,
    });

    const fullLink = railCompanion.getByTestId('handout-fullscreen-link');
    await expect(fullLink).toHaveAttribute('href', /\/interactive-learning\/handouts\/4-7\?step=step-06/);
  });
});

test.describe('Volume 5 Lessons (5-1..5-6) Verification', () => {
  test('renders 5-1..5-6 e-books, interactive WASM labs, web-print equations, and PDFs cleanly', async ({
    page,
  }) => {
    test.setTimeout(150_000);
    const unauthorizedResponses: string[] = [];
    const pageErrors: string[] = [];
    page.on('response', (res) => {
      if (res.status() === 401) {
        unauthorizedResponses.push(res.url());
      }
    });
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hubMain = page.getByRole('main');
    await expect(hubMain.getByTestId('handout-book-hub')).toBeVisible();
    const lessons = ['5-1', '5-2', '5-3', '5-4', '5-5', '5-6'] as const;
    for (const id of lessons) {
      await expect(hubMain.getByTestId(`handout-card-${id}`)).toBeVisible();
    }

    for (const id of lessons) {
      await page.goto(`${BASE_URL}/interactive-learning/handouts/${id}`, {
        waitUntil: 'domcontentloaded',
      });
      const reader = page.locator('[data-testid="interactive-handout-reader"]:visible');
      await expect(reader).toBeVisible();

      const bodyText = await reader.innerText();
      for (const leaked of ['{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', '\\frac', '\\text{', '$K$']) {
        expect(bodyText).not.toContain(leaked);
      }

      expect(await reader.locator('.katex-error').count()).toBe(0);
      expect(await reader.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const displayMathText = (await reader.locator('.katex-display').allInnerTexts()).join('\n');
      expect(displayMathText).toContain(`(${id}-1)`);

      const symbolRows = reader.locator('[data-testid^="handout-symbol-row-"]');
      expect(await symbolRows.count()).toBeGreaterThanOrEqual(5);
      await expect(symbolRows.first().locator('.katex').first()).toBeVisible();

      const derivCount = await reader.locator('[data-testid^="handout-derivation-"]').count();
      if (derivCount > 0) {
        const deriv = reader.locator('[data-testid^="handout-derivation-"]').first();
        await deriv.scrollIntoViewIfNeeded();
        const expandBtn = deriv.getByRole('button', { name: '全部展开' });
        if ((await expandBtn.count()) > 0) {
          await expandBtn.click();
        }
        expect(await deriv.locator('.katex-error').count()).toBe(0);
        expect(await deriv.innerText()).not.toContain('$');
      }

      let targetLabLocator = reader.locator('[data-testid^="handout-lab-"]').first();
      await expect(targetLabLocator).toBeVisible();
      if (id === '5-1') {
        const lab = reader.getByTestId('handout-lab-5-1-mismatch-margin-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        const presetBtn = lab.getByRole('button', { name: '保守裕度达标' });
        await presetBtn.scrollIntoViewIfNeeded();
        await presetBtn.click();
        await expect(lab.getByTestId('slider-gain')).toHaveValue('0.6');
        targetLabLocator = lab;
      } else if (id === '5-3') {
        const lab = reader.getByTestId('handout-lab-5-3-feasible-region-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        const presetBtn = lab.getByRole('button', { name: '高速高阻尼全达标' });
        await presetBtn.scrollIntoViewIfNeeded();
        await presetBtn.click();
        await expect(lab.getByTestId('slider-zeta')).toHaveValue('0.85');
        targetLabLocator = lab;
      } else if (id === '5-5') {
        const lab = reader.getByTestId('handout-lab-5-5-pid-baseline-lab');
        await lab.scrollIntoViewIfNeeded();
        await expect(lab).toBeVisible();
        const presetBtn = lab.getByRole('button', { name: '网格基准档位' });
        await presetBtn.scrollIntoViewIfNeeded();
        await presetBtn.click();
        await expect(lab.getByTestId('slider-kp')).toHaveValue('2.4');
        targetLabLocator = lab;
      } else if (id === '5-6') {
        const foLab = reader.getByTestId('handout-lab-5-6-first-order-lab');
        await foLab.scrollIntoViewIfNeeded();
        await expect(foLab).toBeVisible();
        const foBtn = foLab.getByRole('button', { name: '高热容货品核心' });
        await foBtn.scrollIntoViewIfNeeded();
        await foBtn.click();
        await expect(foLab.getByTestId('slider-T')).toHaveValue('4');

        const pidLab = reader.getByTestId('handout-lab-5-6-pid-surrogate-lab');
        await pidLab.scrollIntoViewIfNeeded();
        await expect(pidLab).toBeVisible();
        const pidBtn = pidLab.getByRole('button', { name: '加强微分抑峰' });
        await pidBtn.scrollIntoViewIfNeeded();
        await pidBtn.click();
        await expect(pidLab.getByTestId('slider-kp')).toHaveValue('3.6');
        await expect(pidLab.getByTestId('slider-kd')).toHaveValue('1.6');
        targetLabLocator = pidLab;
      }

      await targetLabLocator.scrollIntoViewIfNeeded();
      await page.screenshot({
        path: `${ARTIFACT_DIR}/verify-handout-${id}.png`,
      });

      const pdfRes = await page.request.get(`${BASE_URL}/course-runtime/lessons/${id}/${id}-handout.pdf`);
      expect(pdfRes.status()).toBe(200);
      expect(pdfRes.headers()['content-type']).toContain('application/pdf');
      const pdfBuf = await pdfRes.body();
      expect(pdfBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');

      await page.goto(`${BASE_URL}/interactive-learning/lessons/${id}/handout-print`, {
        waitUntil: 'load',
      });
      const printReady = page.locator('main[data-handout-print-ready="true"]:visible');
      await expect(printReady).toBeVisible();
      expect(await printReady.locator('.katex-error').count()).toBe(0);
      expect(await printReady.locator('.katex-display').count()).toBeGreaterThanOrEqual(1);
      const printText = await printReady.innerText();
      expect(printText).toContain(`(${id}-1)`);
      for (const leaked of ['\\frac', '{{tip|', '{{param|', ':::lab', ':::deepdive', ':::quickcheck', ':::derivation']) {
        expect(printText).not.toContain(leaked);
      }
      await expect(page.getByTestId('print-open-publication-pdf')).toHaveAttribute(
        'href',
        `/course-runtime/lessons/${id}/${id}-handout.pdf`,
      );
    }

    expect(unauthorizedResponses).toEqual([]);
    expect(pageErrors).toEqual([]);
  });

  test('5-6 classroom side rail syncs to current step and links cleanly to fullscreen e-book', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(
      `${BASE_URL}/interactive-learning/courses/unit-5-6-method-comparison-cold-chain/student/demo?step=step-06`,
      { waitUntil: 'domcontentloaded' },
    );

    await page.getByRole('button', { name: '深读讲义' }).last().click();
    const railCompanion = page.getByTestId('classroom-handout-rail-companion');
    await expect(railCompanion).toBeVisible();
    await expect(railCompanion).toContainText('一、同一冷链现场');
    await expect(railCompanion).toContainText('对应当前幕');

    await page.screenshot({
      path: `${ARTIFACT_DIR}/verify-classroom-5-6-handout-rail.png`,
    });

    const fullLink = railCompanion.getByTestId('handout-fullscreen-link');
    await expect(fullLink).toHaveAttribute('href', /\/interactive-learning\/handouts\/5-6\?step=step-06/);
  });

  test('renders live vector diagrams across 1-2 & 2-1 handouts and print pages cleanly with structural interactions', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });

    // 1. Hub cards render clean math (no raw "3^\\circ")
    await page.goto(`${BASE_URL}/interactive-learning/handouts`, { waitUntil: 'domcontentloaded' });
    const hub = page.getByTestId('handout-book-hub');
    await expect(hub).toBeVisible();
    const hubText = await hub.innerText();
    expect(hubText).not.toContain('^\\circ');
    expect(await hub.locator('.katex-error').count()).toBe(0);

    // 2. 1-2 live diagrams & direct closed-form analytic plot
    await page.goto(`${BASE_URL}/interactive-learning/handouts/1-2`, { waitUntil: 'domcontentloaded' });
    const reader12 = page.getByTestId('interactive-handout-reader');
    await expect(reader12).toBeVisible();
    await expect(reader12.getByTestId('handout-diagram-1-2-modeling-paths')).toBeVisible();
    await expect(reader12.getByTestId('handout-diagram-1-2-direct-solve-response')).toBeVisible();
    await expect(reader12.getByTestId('handout-diagram-1-2-block-to-sfg')).toBeVisible();
    await expect(reader12.getByTestId('handout-diagram-1-2-interactive-overview')).toBeVisible();
    expect(await reader12.locator('.katex-error').count()).toBe(0);

    // 3. 2-1 block-reduction & SFG Mason structural interactions + anchor navigation
    await page.goto(`${BASE_URL}/interactive-learning/handouts/2-1`, { waitUntil: 'domcontentloaded' });
    const reader21 = page.getByTestId('interactive-handout-reader');
    await expect(reader21).toBeVisible();

    const seriesDiag = reader21.getByTestId('handout-diagram-2-1-block-reduction-series');
    await seriesDiag.scrollIntoViewIfNeeded();
    await expect(seriesDiag).toBeVisible();
    await seriesDiag.getByRole('button', { name: '等效合并为单框' }).click();
    await expect(seriesDiag).toContainText('代数消元');

    const masonDiag = reader21.getByTestId('handout-diagram-2-1-block-vs-sfg-mason');
    await masonDiag.scrollIntoViewIfNeeded();
    await expect(masonDiag).toBeVisible();
    await masonDiag.getByRole('button', { name: /前向通路 P2/ }).click();
    await expect(masonDiag).toContainText('完全没有公共节点');
    await masonDiag.getByRole('button', { name: '对照方框图' }).click();
    await expect(masonDiag).toContainText('方框图视图');
    expect(await reader21.locator('.katex-error').count()).toBe(0);

    // Verify 2-1 overview anchor exists in DOM
    const masonAnchor = page.locator('#h6-当交叉回路增多-信号流图与梅森公式');
    await expect(masonAnchor).toBeAttached();

    // 4. Web print pages render inline SVG + precomputed WASM curves without raw directives
    await page.goto(`${BASE_URL}/interactive-learning/lessons/2-1/handout-print`, {
      waitUntil: 'domcontentloaded',
    });
    const print21 = page.locator('[data-handout-print-ready="true"]');
    await expect(print21).toBeVisible();
    await expect(print21.getByTestId('handout-diagram-2-1-block-vs-sfg-mason')).toBeVisible();
    expect(await print21.innerText()).not.toContain('LIVE_DIAGRAM:');
    expect(await print21.locator('.katex-error').count()).toBe(0);

    await page.goto(`${BASE_URL}/interactive-learning/lessons/1-4/handout-print`, {
      waitUntil: 'domcontentloaded',
    });
    const print14 = page.locator('[data-handout-print-ready="true"]');
    await expect(print14).toBeVisible();
    const fourViews = print14.getByTestId('handout-diagram-1-4-four-views');
    await expect(fourViews).toBeVisible();
    const curvePaths = fourViews.locator('svg g[clip-path] path');
    expect(await curvePaths.count()).toBeGreaterThanOrEqual(3);
    const firstPathD = await curvePaths.first().getAttribute('d');
    expect((firstPathD ?? '').length).toBeGreaterThan(20);
    expect(await print14.locator('.katex-error').count()).toBe(0);
  });
});
