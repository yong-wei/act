import { beforeEach, describe, expect, it } from 'vitest';

import {
  readClassroomPulseSummary,
  recordClassroomPulse,
  resetClassroomPulseMemoryForTests,
} from '@/features/classroom/session/adapters/pulse-window';
import { aggregateTeacherTelemetry } from '@/features/classroom/session/adapters/teacher-telemetry';
import {
  anonymizeTelemetryForProjection,
  normalizeTeacherSyncPayload,
} from '@/features/interactive/classroom-runtime/types';

describe('Classroom 2.0 dual-screen sync, pulse sliding window, and teacher telemetry aggregation', () => {
  beforeEach(() => {
    resetClassroomPulseMemoryForTests();
  });

  it('tracks understood and confused pulses in a 60s sliding window and evicts expired entries', async () => {
    const t0 = 1_700_000_000_000;
    await recordClassroomPulse({ sessionId: 's1', userId: 'u1', kind: 'understood', nowMs: t0 });
    await recordClassroomPulse({ sessionId: 's1', userId: 'u2', kind: 'confused', nowMs: t0 + 10_000 });
    await recordClassroomPulse({ sessionId: 's1', userId: 'u3', kind: 'confused', nowMs: t0 + 20_000 });

    const active = await readClassroomPulseSummary('s1', 60, t0 + 30_000);
    expect(active.understoodCount).toBe(1);
    expect(active.confusedCount).toBe(2);
    expect(active.confusedRatio).toBeCloseTo(0.667, 2);

    // After u1's pulse ages past 60s window, only u2 and u3 remain
    const later = await readClassroomPulseSummary('s1', 60, t0 + 65_000);
    expect(later.understoodCount).toBe(0);
    expect(later.confusedCount).toBe(2);
    expect(later.confusedRatio).toBe(1);
  });

  it('aggregates option histograms, hotspot heatmap buckets, parameter scatter points, and roster with anonymization', () => {
    const snapshot = aggregateTeacherTelemetry({
      sessionId: 'sess-100',
      status: 'ACTIVE',
      joinCode: '842910',
      activeStepId: 'step-09',
      rosterUsers: [
        { id: 'u1', name: '张同学' },
        { id: 'u2', name: '李同学' },
        { id: 'u3', name: '王同学' },
      ],
      responses: [
        {
          userId: 'u1',
          stepId: 'step-09',
          cardId: 'q1',
          responseKind: 'choice.single',
          answerPayload: { value: 'B' },
          submittedAt: new Date('2026-01-01T08:00:01Z'),
        },
        {
          userId: 'u2',
          stepId: 'step-09',
          cardId: 'q1',
          responseKind: 'choice.single',
          answerPayload: { value: 'B' },
          submittedAt: new Date('2026-01-01T08:00:02Z'),
        },
        {
          userId: 'u3',
          stepId: 'step-09',
          cardId: 'lab',
          responseKind: 'parameter.set',
          answerPayload: { answers: { zeta: '0.65', wn: '4.2', feasible_satisfied: 'true' } },
          submittedAt: new Date('2026-01-01T08:00:03Z'),
        },
      ],
      pulse: {
        windowSec: 60,
        understoodCount: 2,
        confusedCount: 1,
        confusedRatio: 0.333,
        updatedAt: Date.now(),
      },
    });

    expect(snapshot.totalJoined).toBe(3);
    expect(snapshot.submittedCountForStep).toBe(3);
    expect(snapshot.optionBuckets).toEqual([
      { value: 'B', label: 'B', count: 2, percentage: 100 },
    ]);
    expect(snapshot.scatterPoints).toEqual([
      { zeta: 0.65, wn: 4.2, satisfied: true, studentName: '王同学' },
    ]);
    expect(snapshot.roster?.length).toBe(3);

    const projected = anonymizeTelemetryForProjection(snapshot);
    expect(projected.roster).toBeUndefined();
    expect(projected.scatterPoints[0]).toEqual({ zeta: 0.65, wn: 4.2, satisfied: true });
    expect(JSON.stringify(projected)).not.toContain('王同学');
    expect(JSON.stringify(projected)).not.toContain('张同学');
  });

  it('normalizes extended teacherSync payload fields cleanly', () => {
    const sync = normalizeTeacherSyncPayload(
      {
        activeStepId: 'step-05',
        activeBeatIndex: 2,
        activeOverlay: 'stats',
        countdownEndsAt: 1700000060000,
        releasedStepIds: ['step-02', 'step-05'],
        revealedStepIds: ['step-02'],
        openBrowse: true,
      },
      'step-01',
    );
    expect(sync.activeStepId).toBe('step-05');
    expect(sync.activeBeatIndex).toBe(2);
    expect(sync.activeOverlay).toBe('stats');
    expect(sync.countdownEndsAt).toBe(1700000060000);
    expect(sync.releasedStepIds).toEqual(['step-02', 'step-05']);
    expect(sync.revealedStepIds).toEqual(['step-02']);
    expect(sync.openBrowse).toBe(true);
  });
});
