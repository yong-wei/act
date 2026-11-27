import { test } from '@playwright/test';

import { verifyClassroom2CourseExhaustively } from './helpers/classroom-stage-verifier';

test.describe('Classroom 2.0 Module 2 Exhaustive Step-by-Step Verification', () => {
  test('2-1: modeling and transform language (all 16 steps & beats)', async ({ page }) => {
    test.setTimeout(140_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '2-1',
      routeSegment: 'unit-2-1-modeling-language',
      expectedStepCount: 16,
    });
  });

  test('2-3: frequency response and Bode intro (all 17 steps & beats)', async ({ page }) => {
    test.setTimeout(150_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '2-3',
      routeSegment: 'unit-2-3-frequency-response-bode-intro',
      expectedStepCount: 17,
    });
  });

  test('2-4: Nyquist and margin entry (all 17 steps & beats)', async ({ page }) => {
    test.setTimeout(150_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '2-4',
      routeSegment: 'unit-2-4-nyquist-margin-entry',
      expectedStepCount: 17,
    });
  });
});
