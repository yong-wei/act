import { test } from '@playwright/test';

import { verifyClassroom2CourseExhaustively } from './helpers/classroom-stage-verifier';

test.describe('Classroom 2.0 Module 3 Exhaustive Step-by-Step Verification', () => {
  test('3-1: unit-3-1-pure-pole-stability-and-dynamics (all 15 steps & beats)', async ({ page }) => {
    test.setTimeout(142500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-1',
      routeSegment: 'unit-3-1-pure-pole-stability-and-dynamics',
      expectedStepCount: 15,
    });
  });

  test('3-2: unit-3-2-routh-stability-boundary (all 13 steps & beats)', async ({ page }) => {
    test.setTimeout(123500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-2',
      routeSegment: 'unit-3-2-routh-stability-boundary',
      expectedStepCount: 13,
    });
  });

  test('3-3: unit-3-3-root-locus-rules (all 15 steps & beats)', async ({ page }) => {
    test.setTimeout(142500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-3',
      routeSegment: 'unit-3-3-root-locus-rules',
      expectedStepCount: 15,
    });
  });

  test('3-4: unit-3-4-root-locus-reading-validation (all 16 steps & beats)', async ({ page }) => {
    test.setTimeout(152000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-4',
      routeSegment: 'unit-3-4-root-locus-reading-validation',
      expectedStepCount: 16,
    });
  });

  test('3-5: unit-3-5-zero-dynamic-improvement (all 15 steps & beats)', async ({ page }) => {
    test.setTimeout(142500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-5',
      routeSegment: 'unit-3-5-zero-dynamic-improvement',
      expectedStepCount: 15,
    });
  });

  test('3-6: unit-3-6-zero-design-workshop (all 15 steps & beats)', async ({ page }) => {
    test.setTimeout(142500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-6',
      routeSegment: 'unit-3-6-zero-design-workshop',
      expectedStepCount: 15,
    });
  });

  test('3-7: unit-3-7-steady-error-low-frequency-compensation (all 17 steps & beats)', async ({ page }) => {
    test.setTimeout(161500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-7',
      routeSegment: 'unit-3-7-steady-error-low-frequency-compensation',
      expectedStepCount: 17,
    });
  });

  test('3-8: unit-3-8-frequency-domain-translation-judgment (all 22 steps & beats)', async ({ page }) => {
    test.setTimeout(209000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-8',
      routeSegment: 'unit-3-8-frequency-domain-translation-judgment',
      expectedStepCount: 22,
    });
  });

  test('3-9: unit-3-9-cross-domain-mapping-lab (all 11 steps & beats)', async ({ page }) => {
    test.setTimeout(120000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '3-9',
      routeSegment: 'unit-3-9-cross-domain-mapping-lab',
      expectedStepCount: 11,
    });
  });
});
