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

  it('aligns key 2026 vol-2 and vol-3 skill units with their actual lesson topics (Kimi Round 1 P1)', () => {
    const pbg = buildAndValidatePbg({ write: false, validateOnly: true });
    const unitsById = new Map(pbg.skillUnits.map((unit) => [unit.id, unit]));
    const unitsForLesson = (lessonId: string) =>
      pbg.skillUnits.filter((unit) => unit.lessonIds.includes(lessonId)).map((unit) => unit.id);

    expect(unitsById.get('su-2-1-block-mason')?.lessonIds).toEqual(['2-2']);
    expect(unitsForLesson('2-2')).toContain('su-2-1-block-mason');
    expect(unitsById.get('su-2-2-time-domain-metrics')?.lessonIds).toEqual(['2-3']);
    expect(unitsById.get('su-2-3-freq-bode-basics')?.lessonIds).toEqual(['2-4']);
    expect(unitsById.get('su-3-2-routh-criterion')?.lessonIds).toEqual(['3-1']);
    expect(unitsForLesson('3-2')).toContain('su-3-3-rl-conditions-rules');
    expect(unitsForLesson('3-2')).not.toContain('su-3-2-routh-criterion');
    expect(unitsById.get('su-3-7-system-type-steady-error')?.lessonIds).toEqual(['3-5']);
    expect(unitsById.get('su-3-8-nyquist-bode-stability')?.lessonIds).toEqual(['3-6']);
    expect(unitsById.get('su-3-2-routh-criterion')?.sectionAnchors.some((a) => a.startsWith('3-2#'))).toBe(false);
    expect(unitsById.get('su-3-3-rl-conditions-rules')?.sectionAnchors.some((a) => a.startsWith('3-2#'))).toBe(true);
    expect(unitsById.get('su-2-1-block-mason')?.sectionAnchors.some((a) => a.startsWith('2-2#'))).toBe(true);
    expect(unitsById.get('su-4-2-analytical-tuning-feedforward')?.lessonIds).toEqual(['4-4']);
    expect(unitsById.get('su-4-7-hifi-identification-robust-loop')?.lessonIds).toEqual(['4-5']);
    expect(unitsById.get('su-4-4-multiobjective-pareto')?.lessonIds).toEqual(['4-6']);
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
