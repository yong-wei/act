import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  buildAndValidatePbg,
  validatePbgInvariants,
} from '../../../../scripts/learning-path/build-pbg';

const REPO_ROOT = path.resolve(__dirname, '../../../..');

describe('Pedagogical Backbone Graph (PBG v1)', () => {
  it('satisfies 60-90 skill units, zero isolated core nodes, acyclic prerequisites, 140 vessel steps, and 100% ActKG core folding', () => {
    const pbg = buildAndValidatePbg({ write: false, validateOnly: true });
    expect(pbg.schemaVersion).toBe('pbg.v1');
    expect(pbg.skillUnits.length).toBeGreaterThanOrEqual(60);
    expect(pbg.skillUnits.length).toBeLessThanOrEqual(90);
    expect(pbg.vesselTracks).toHaveLength(7);
    expect(pbg.vesselTracks.filter((t) => t.tier === 'core')).toHaveLength(4);
    expect(pbg.vesselTracks.filter((t) => t.tier === 'extended')).toHaveLength(3);
    expect(pbg.vesselSteps).toHaveLength(140);
    expect(pbg.foldingSummary.coreProjectedCoveredCount).toBe(
      pbg.foldingSummary.coreProjectedTotalCount,
    );
    expect(() => validatePbgInvariants(pbg, 31, 231)).not.toThrow();
  });

  it('synchronizes course-content/syllabus-refactor/blueprint.md with all 31 runtime handout titles', () => {
    const blueprint = fs.readFileSync(
      path.join(REPO_ROOT, 'course-content/syllabus-refactor/blueprint.md'),
      'utf8',
    );
    const lessonDirs = fs
      .readdirSync(path.join(REPO_ROOT, 'course-content/runtime/lessons'))
      .filter((entry) =>
        fs.existsSync(
          path.join(REPO_ROOT, 'course-content/runtime/lessons', entry, 'interactive-handout.json'),
        ),
      )
      .sort();

    expect(lessonDirs).toHaveLength(31);
    for (const lessonId of lessonDirs) {
      const handout = JSON.parse(
        fs.readFileSync(
          path.join(REPO_ROOT, 'course-content/runtime/lessons', lessonId, 'interactive-handout.json'),
          'utf8',
        ),
      ) as { title: string };
      expect(blueprint).toContain(`\`${lessonId}\``);
      const normalizedTitle = handout.title.replace(/\|/g, '\\|');
      expect(
        blueprint.includes(handout.title) || blueprint.includes(normalizedTitle),
        `Missing synced handout title for ${lessonId}: ${handout.title}`,
      ).toBe(true);
    }
  });
});
