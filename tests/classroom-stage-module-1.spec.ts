import { test } from '@playwright/test';

import { verifyClassroom2CourseExhaustively } from './helpers/classroom-stage-verifier';

test.describe('Classroom 2.0 Module 1 Exhaustive Step-by-Step Verification', () => {
  test('1-2: modeling from object to system (all 14 steps & beats)', async ({ page }) => {
    test.setTimeout(120_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '1-2',
      routeSegment: 'unit-1-2-modeling-from-object-to-system',
      expectedStepCount: 14,
    });
  });

  test('1-3: parameter change and pole migration (all 11 steps & beats)', async ({ page }) => {
    test.setTimeout(120_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '1-3',
      routeSegment: 'unit-1-3-parameter-pole-migration',
      expectedStepCount: 11,
    });
  });

  test('1-4: time and frequency views (all 12 steps & beats)', async ({ page }) => {
    test.setTimeout(120_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '1-4',
      routeSegment: 'unit-1-4-time-frequency-views',
      expectedStepCount: 12,
    });
  });

  test('1-5: three-domain gain sweep (all 14 steps & beats)', async ({ page }) => {
    test.setTimeout(140_000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '1-5',
      routeSegment: 'unit-1-5-three-domain-gain-sweep',
      expectedStepCount: 14,
    });
  });
});
