import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  usePathname: () => '/interactive-learning/courses/unit-2-2-time-domain-response',
}));

vi.mock('next-auth/react', () => ({
  useSession: () => ({ data: null, status: 'unauthenticated' }),
}));

vi.mock('@/components/providers/global-ai-provider', () => ({
  useGlobalAI: () => ({
    updatePageContext: vi.fn(),
    clearDynamicPageContext: vi.fn(),
    startAssistantConversation: vi.fn(),
    openSidebar: vi.fn(),
  }),
}));

vi.mock('@/features/teacher/teacher-classroom-launcher', () => ({
  useTeacherClassroomLauncher: () => ({
    launch: vi.fn(),
  }),
}));

// StageThemeToggle uses useOptionalTheme safely without mocking

import type { InteractiveRuntimeManifest } from '@/lib/interactive-lesson-manifest';
import type { RuntimeLessonEntryBundle } from '@/lib/course-bundle';
import { ClassroomStudentStage } from '@/features/interactive/classroom-runtime/student-stage';
import { UnifiedCourseEntry } from '@/features/interactive/classroom-runtime/unified-course-entry';

const sampleManifest: InteractiveRuntimeManifest = {
  contractVersion: 2,
  lessonId: '2-2',
  courseTitle: '时域响应基础',
  courseRouteSegment: 'unit-2-2-time-domain-response',
  previewMode: {},
  mediaPolicy: {},
  telemetryStrategy: '',
  teacherInsightStrategy: '',
  requiredStepFields: [],
  stepOrder: ['step-01'],
  steps: [
    {
      id: 'step-01',
      title: '课前直觉投票：哪条曲线响应最快？',
      bopppsStage: 'Pre-assessment',
      stageLayout: 'live-poll-arena',
      beats: [{ id: 'b1', label: '读题作答', cue: '根据直觉选出最快收敛的一条' }],
      layout: { template: 'live-poll-arena', regions: [{ id: 'stage', width: 'full', order: 1 }] },
      modules: [],
      contentBlocks: {},
      evidenceSequence: [],
      interactionSpec: {
        interactionKind: 'single_choice',
        activityCards: [
          {
            id: 'q1',
            prompt: '哪条曲线对应最优欠阻尼？',
            responseKind: 'choice.single',
            submitScope: 'step',
            layoutSpan: 'full',
            referenceAnswer: 'B',
            options: [
              { value: 'A', label: '单调过阻尼' },
              { value: 'B', label: '适度欠阻尼' },
            ],
          },
        ],
      },
      teacherControls: {
        releaseActivity: 'teacher_toggle',
        openBrowse: 'teacher_toggle',
        teacherStepReveal: 'not_applicable',
        revealReferenceAnswer: 'teacher_toggle',
      },
      studentAccess: {},
      teacherInsightSpec: { widgets: [] },
      telemetrySpec: { summaryFields: [], misconceptionTags: [] },
      aiContextSpec: { pageGoal: '', deliveryMode: '' },
      interactiveFigureSpec: {},
      previewContract: { demoPath: '' },
      acceptanceChecks: [],
    },
  ],
};

describe('Classroom 2.0 Student Adaptive Runtime, Replay Transition, and Unified Entry', () => {
  it('renders live student stage without exposing raw sessionId or unreleased referenceAnswer', () => {
    const html = renderToStaticMarkup(
      <ClassroomStudentStage
        sessionId="sess-secret-999"
        routeSegment="unit-2-2-time-domain-response"
        manifest={sampleManifest}
        mediaBaseUrl="/api/course-assets/lessons/2-2"
        initialSessionStatus="ACTIVE"
        initialSubmittedAnswers={{ 'step-01': { q1: 'A' } }}
      />,
    );

    expect(html).toContain('classroom-student-stage');
    expect(html).toContain('mobile-student-focus-view');
    expect(html).toContain('anti-spoiler-banner');
    expect(html).not.toContain('sess-secret-999');
    expect(html).not.toContain('学生课堂台');
    expect(html).not.toContain('revealed-answer-banner');
    expect(html).not.toContain('参考答案已揭晓');
    expect(html).not.toContain('鲲灵');
  });

  it('automatically transitions FINISHED sessions to read-only ClassroomStudentReplayView', () => {
    const html = renderToStaticMarkup(
      <ClassroomStudentStage
        sessionId="sess-finished-1"
        routeSegment="unit-2-2-time-domain-response"
        manifest={sampleManifest}
        mediaBaseUrl="/api/course-assets/lessons/2-2"
        initialSessionStatus="FINISHED"
        initialSubmittedAnswers={{ 'step-01': { q1: 'B' } }}
      />,
    );

    expect(html).toContain('classroom-student-replay-view');
    expect(html).toContain('课后只读复盘模式');
    expect(html).toContain('参考答案：B');
    expect(html).not.toContain('student-submit-btn');
  });

  it('renders role-focused UnifiedCourseEntry for teacher, student, and guest', () => {
    const dummyRuntime = {
      canonicalId: '2-2',
      graphOverlay: { nodes: [{ name: '阻尼比' }, { name: '超调量' }] },
    } as unknown as RuntimeLessonEntryBundle;

    const teacherHtml = renderToStaticMarkup(
      <UnifiedCourseEntry
        initialRole="TEACHER"
        routeSegment="unit-2-2-time-domain-response"
        presetKey="unit-2-2"
        lessonRuntime={dummyRuntime}
        manifest={sampleManifest}
      />,
    );
    expect(teacherHtml).toContain('entry-teacher-action');
    expect(teacherHtml).toContain('发起互动课堂');
    expect(teacherHtml).not.toContain('entry-student-action');

    const studentHtml = renderToStaticMarkup(
      <UnifiedCourseEntry
        initialRole="STUDENT"
        routeSegment="unit-2-2-time-domain-response"
        presetKey="unit-2-2"
        lessonRuntime={dummyRuntime}
        manifest={sampleManifest}
      />,
    );
    expect(studentHtml).toContain('entry-student-action');
    expect(studentHtml).toContain('输入 6 位课堂口令加入');
    expect(studentHtml).not.toContain('entry-teacher-action');

    const guestHtml = renderToStaticMarkup(
      <UnifiedCourseEntry
        initialRole={null}
        routeSegment="unit-2-2-time-domain-response"
        presetKey="unit-2-2"
        lessonRuntime={dummyRuntime}
        manifest={sampleManifest}
      />,
    );
    expect(guestHtml).toContain('entry-student-action');
    expect(guestHtml).toContain('免登录自由体验演示模式');
  });
});
