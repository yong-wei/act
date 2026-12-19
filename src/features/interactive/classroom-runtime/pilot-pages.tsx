'use client';

import type { RuntimeLessonEntryBundle } from '@/lib/course-bundle';
import type { InteractiveHandoutDocument } from '@/lib/interactive-handout/types';
import { stripTeacherOnlyManifestFields } from '@/lib/interactive-lesson-manifest';
import type { LayeredGraphPayload } from '@/lib/layered-graph/contracts';

import {
  CLASSROOM_2_COURSES,
  getClassroom2CourseMeta,
  type Classroom2CourseMeta,
} from './course-catalog';
import { ClassroomStudentStage } from './student-stage';
import { ClassroomTeacherStage } from './teacher-stage';
import { UnifiedCourseEntry } from './unified-course-entry';

export interface Classroom2EntryPageProps {
  initialRole?: string;
  lessonRuntime: RuntimeLessonEntryBundle;
  routeSegment?: string;
}

export interface Classroom2StudentPageProps {
  sessionId: string;
  lessonRuntime: RuntimeLessonEntryBundle;
  routeSegment?: string;
  demoStepId?: string;
  initialSessionStatus?: string;
  initialSubmittedAnswers?: Record<string, Record<string, string>>;
  interactiveHandout?: InteractiveHandoutDocument | null;
  layeredGraphPayload?: LayeredGraphPayload;
  layeredResourceLaunchTargets?: Record<string, string | null>;
  layeredResourceRegistryIds?: Record<string, string>;
}

export interface Classroom2TeacherPageProps {
  sessionId: string;
  lessonRuntime: RuntimeLessonEntryBundle;
  routeSegment?: string;
  layeredGraphPayload?: LayeredGraphPayload;
  layeredResourceLaunchTargets?: Record<string, string | null>;
  layeredResourceRegistryIds?: Record<string, string>;
}

function resolveCourseMeta(
  lessonRuntime: RuntimeLessonEntryBundle,
  explicitRouteSegment?: string,
): Classroom2CourseMeta {
  const seg =
    explicitRouteSegment ??
    lessonRuntime.interactiveManifest?.courseRouteSegment ??
    'unit-1-1-see-the-full-picture';
  const catalogMeta = getClassroom2CourseMeta(seg);
  if (catalogMeta) return catalogMeta;
  const lessonId = lessonRuntime.interactiveManifest?.lessonId ?? seg;
  return {
    lessonId,
    routeSegment: seg,
    presetKey: seg.endsWith('-v1') ? seg : `${seg}-v1`,
    subtitle: lessonRuntime.interactiveManifest?.courseTitle ?? '自动控制原理互动演播课程',
  };
}

function renderEntry(config: Classroom2CourseMeta, props: Classroom2EntryPageProps) {
  const manifest = props.lessonRuntime.interactiveManifest;
  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-base">
        当前课程运行态清单尚未就绪，请重新导出后再访问。
      </div>
    );
  }
  const safeManifest = stripTeacherOnlyManifestFields(manifest);
  return (
    <UnifiedCourseEntry
      initialRole={props.initialRole}
      routeSegment={config.routeSegment}
      presetKey={config.presetKey}
      lessonRuntime={{
        ...props.lessonRuntime,
        interactiveManifest: safeManifest,
      }}
      manifest={safeManifest}
      subtitle={config.subtitle}
    />
  );
}

function renderStudent(config: Classroom2CourseMeta, props: Classroom2StudentPageProps) {
  const manifest = props.lessonRuntime.interactiveManifest;
  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-base">
        当前课程运行态清单尚未就绪。
      </div>
    );
  }
  const safeStudentManifest = stripTeacherOnlyManifestFields(manifest, {
    preserveReferenceAnswers: props.sessionId === 'demo' || props.initialSessionStatus === 'FINISHED',
  });
  return (
    <ClassroomStudentStage
      sessionId={props.sessionId}
      routeSegment={config.routeSegment}
      manifest={safeStudentManifest}
      mediaBaseUrl={`/course-runtime/lessons/${safeStudentManifest.lessonId}/media`}
      initialSessionStatus={props.initialSessionStatus}
      demoStepId={props.demoStepId}
      initialSubmittedAnswers={props.initialSubmittedAnswers}
      interactiveHandout={props.interactiveHandout}
    />
  );
}

function renderTeacher(config: Classroom2CourseMeta, props: Classroom2TeacherPageProps) {
  const manifest = props.lessonRuntime.interactiveManifest;
  if (!manifest) {
    return (
      <div className="flex min-h-screen items-center justify-center p-8 text-base">
        当前课程运行态清单尚未就绪。
      </div>
    );
  }
  return (
    <ClassroomTeacherStage
      sessionId={props.sessionId}
      routeSegment={config.routeSegment}
      manifest={manifest}
      mediaBaseUrl={`/course-runtime/lessons/${manifest.lessonId}/media`}
    />
  );
}

/**
 * Generic top-level RSC-safe Classroom 2.0 Entry / Student / Teacher components
 * supporting any course registered in `CLASSROOM_2_COURSES`.
 */
export function Classroom2CourseEntryPage(props: Classroom2EntryPageProps) {
  return renderEntry(resolveCourseMeta(props.lessonRuntime, props.routeSegment), props);
}

export function Classroom2CourseStudentPage(props: Classroom2StudentPageProps) {
  return renderStudent(resolveCourseMeta(props.lessonRuntime, props.routeSegment), props);
}

export function Classroom2CourseTeacherPage(props: Classroom2TeacherPageProps) {
  return renderTeacher(resolveCourseMeta(props.lessonRuntime, props.routeSegment), props);
}

// Explicit named pilot aliases retained for backward-compatible unit tests
export function Unit11Classroom2EntryPage(props: Classroom2EntryPageProps) {
  return renderEntry(CLASSROOM_2_COURSES['unit-1-1-see-the-full-picture']!, props);
}

export function Unit11Classroom2StudentPage(props: Classroom2StudentPageProps) {
  return renderStudent(CLASSROOM_2_COURSES['unit-1-1-see-the-full-picture']!, props);
}

export function Unit11Classroom2TeacherPage(props: Classroom2TeacherPageProps) {
  return renderTeacher(CLASSROOM_2_COURSES['unit-1-1-see-the-full-picture']!, props);
}

export function Unit22Classroom2EntryPage(props: Classroom2EntryPageProps) {
  return renderEntry(CLASSROOM_2_COURSES['unit-2-2-time-domain-response']!, props);
}

export function Unit22Classroom2StudentPage(props: Classroom2StudentPageProps) {
  return renderStudent(CLASSROOM_2_COURSES['unit-2-2-time-domain-response']!, props);
}

export function Unit22Classroom2TeacherPage(props: Classroom2TeacherPageProps) {
  return renderTeacher(CLASSROOM_2_COURSES['unit-2-2-time-domain-response']!, props);
}
