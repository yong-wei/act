import { describe, expect, it } from 'vitest';

import { compileAndValidatePathAssetIndex } from '../../../../scripts/learning-path/build-path-asset-index';

describe('Publish-Time Path Asset Index (v2)', () => {
  it('validates published index covering 231 handout sections, 32 courses, 140 vessel steps, and reference aids', () => {
    const index = compileAndValidatePathAssetIndex({
      write: false,
      validateOnly: true,
    });
    expect(index.schemaVersion).toBe('path-asset-index.v2');
    expect(index.stats.handoutSections).toBe(231);
    expect(index.stats.interactiveCourses).toBe(32);
    expect(index.stats.simulationSteps).toBe(140);
    expect(index.stats.interactiveTools).toBeGreaterThanOrEqual(7);
    expect(index.stats.referenceAidLinks).toBeGreaterThan(200);
    expect(index.assets.every((asset) => asset.skillUnitIds.length > 0)).toBe(true);
  });

  it('fails closed when a newly added or modified resource lacks a valid PBG skillUnitId binding', () => {
    expect(() =>
      compileAndValidatePathAssetIndex({
        write: false,
        extraAssets: [
          {
            id: 'handout:9-9#unbound',
            kind: 'handout_section',
            title: 'Unbound resource',
            href: '/interactive-learning/handouts/9-9#unbound',
            estimatedMinutes: 5,
            skillUnitIds: [],
          },
        ],
      }),
    ).toThrow(/Semantic binding gate failed/);

    expect(() =>
      compileAndValidatePathAssetIndex({
        write: false,
        extraAssets: [
          {
            id: 'handout:9-9#bad-id',
            kind: 'handout_section',
            title: 'Invalid binding',
            href: '/interactive-learning/handouts/9-9#bad-id',
            estimatedMinutes: 5,
            skillUnitIds: ['nonexistent-skill-unit'],
          },
        ],
      }),
    ).toThrow(/unknown PBG skillUnitIds/);
  });
});
