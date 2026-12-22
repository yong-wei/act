import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import {
  buildAndValidatePbg,
  validatePbgInvariants,
} from '../../../../scripts/learning-path/build-pbg';
import { HANDOUT_LESSON_META } from '../../../lib/interactive-handout/volumes';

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
    expect(() => validatePbgInvariants(pbg, 38, 638)).not.toThrow();
  });

  it('synchronizes handout-book-index.json with all 38 active runtime handout titles', () => {
    const bookIndex = JSON.parse(
      fs.readFileSync(
        path.join(REPO_ROOT, 'course-content/runtime/handout-book-index.json'),
        'utf8',
      ),
    ) as { lessons: Array<{ lessonId: string; title: string }> };
    const indexByLessonId = new Map(bookIndex.lessons.map((item) => [item.lessonId, item.title]));

    expect(HANDOUT_LESSON_META).toHaveLength(38);
    expect(bookIndex.lessons).toHaveLength(38);
    for (const meta of HANDOUT_LESSON_META) {
      const handout = JSON.parse(
        fs.readFileSync(
          path.join(
            REPO_ROOT,
            'course-content/runtime/lessons',
            meta.lessonId,
            'interactive-handout.json',
          ),
          'utf8',
        ),
      ) as { title: string };
      expect(indexByLessonId.get(meta.lessonId)).toBe(handout.title);
    }
  });
});
