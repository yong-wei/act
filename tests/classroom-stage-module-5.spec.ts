import { test } from '@playwright/test';

import { verifyClassroom2CourseExhaustively } from './helpers/classroom-stage-verifier';

test.describe('Classroom 2.0 Module 5 Exhaustive Step-by-Step Verification', () => {
  test('5-1: unit-5-1-linear-backbone-boundaries (all 14 steps & beats)', async ({ page }) => {
    test.setTimeout(133000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-1',
      routeSegment: 'unit-5-1-linear-backbone-boundaries',
      expectedStepCount: 14,
    });
  });

  test('5-2: unit-5-2-nonlinear-analysis-entry (all 18 steps & beats)', async ({ page }) => {
    test.setTimeout(171000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-2',
      routeSegment: 'unit-5-2-nonlinear-analysis-entry',
      expectedStepCount: 18,
    });
  });

  test('5-3: unit-5-3-mass-coordination-chain (all 15 steps & beats)', async ({ page }) => {
    test.setTimeout(142500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-3',
      routeSegment: 'unit-5-3-mass-coordination-chain',
      expectedStepCount: 15,
    });
  });

  test('5-4: unit-5-4-data-driven-mpc-transition (all 17 steps & beats)', async ({ page }) => {
    test.setTimeout(161500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-4',
      routeSegment: 'unit-5-4-data-driven-mpc-transition',
      expectedStepCount: 17,
    });
  });

  test('5-5: unit-5-5-policy-learning-entry-risk (all 17 steps & beats)', async ({ page }) => {
    test.setTimeout(161500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-5',
      routeSegment: 'unit-5-5-policy-learning-entry-risk',
      expectedStepCount: 17,
    });
  });

  test('5-6: unit-5-6-method-comparison-cold-chain (all 18 steps & beats)', async ({ page }) => {
    test.setTimeout(171000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '5-6',
      routeSegment: 'unit-5-6-method-comparison-cold-chain',
      expectedStepCount: 18,
    });
  });
});
