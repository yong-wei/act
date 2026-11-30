import { isManifestCourseRouteSegment } from '@/features/interactive/shared/manifest-course-route-segments';

export function readGovernedCourseStudentDemoStep(target: string): string | null {
  try {
    const parsed = new URL(target, 'https://act.local');
    const match = /^\/interactive-learning\/courses\/([^/]+)\/student\/demo$/.exec(
      parsed.pathname,
    );
    if (!match || !isManifestCourseRouteSegment(match[1])) {
      return null;
    }
    const step = parsed.searchParams.get('step')?.trim();
    return step || null;
  } catch {
    return null;
  }
}
