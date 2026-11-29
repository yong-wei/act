import { test } from '@playwright/test';

import { verifyClassroom2CourseExhaustively } from './helpers/classroom-stage-verifier';

test.describe('Classroom 2.0 Module 4 Exhaustive Step-by-Step Verification', () => {
  test('4-1: unit-4-1-design-task-expression (all 13 steps & beats)', async ({ page }) => {
    test.setTimeout(123500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-1',
      routeSegment: 'unit-4-1-design-task-expression',
      expectedStepCount: 13,
    });
  });

  test('4-2: unit-4-2-controller-selection-first-start (all 20 steps & beats)', async ({ page }) => {
    test.setTimeout(190000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-2',
      routeSegment: 'unit-4-2-controller-selection-first-start',
      expectedStepCount: 20,
    });
  });

  test('4-3: unit-4-3-initial-scheme-practice-first-validation (all 19 steps & beats)', async ({ page }) => {
    test.setTimeout(180500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-3',
      routeSegment: 'unit-4-3-initial-scheme-practice-first-validation',
      expectedStepCount: 19,
    });
  });

  test('4-4: unit-4-4-fixed-structure-optimization-modeling (all 14 steps & beats)', async ({ page }) => {
    test.setTimeout(133000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-4',
      routeSegment: 'unit-4-4-fixed-structure-optimization-modeling',
      expectedStepCount: 14,
    });
  });

  test('4-5: unit-4-5-constraint-aware-parameter-optimization (all 13 steps & beats)', async ({ page }) => {
    test.setTimeout(123500);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-5',
      routeSegment: 'unit-4-5-constraint-aware-parameter-optimization',
      expectedStepCount: 13,
    });
  });

  test('4-6: unit-4-6-fixed-structure-boundary-structural-encoding (all 11 steps & beats)', async ({ page }) => {
    test.setTimeout(120000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-6',
      routeSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding',
      expectedStepCount: 11,
    });
  });

  test('4-7: unit-4-7-destroyer-hifi-design-closure (all 12 steps & beats)', async ({ page }) => {
    test.setTimeout(120000);
    await verifyClassroom2CourseExhaustively(page, {
      lessonId: '4-7',
      routeSegment: 'unit-4-7-destroyer-hifi-design-closure',
      expectedStepCount: 12,
    });
  });
});
