import {
  resolvePathBridgeContextFromSearchParams,
  type PathBridgeContext,
} from '@/lib/path-bridge-v2';

export const ARENA_PUBLICATION_CONTEXT_KEYS = ['publicationId', 'classId', 'seasonId'] as const;
type SearchParamReader = Pick<URLSearchParams, 'get'>;

export function buildArenaChallengeSearchParams(
  input: Record<string, string | string[] | undefined>,
): URLSearchParams {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(input)) {
    const firstValue = Array.isArray(value) ? value[0] : value;
    if (typeof firstValue === 'string') params.set(key, firstValue);
  }
  return params;
}

export function resolveArenaPathLaunchParams(
  searchParams: SearchParamReader,
  taskId: string,
): PathBridgeContext | null {
  const context = resolvePathBridgeContextFromSearchParams(searchParams);
  if (!context) return null;
  if (context.resourceType && context.resourceType !== 'arena_task') return null;
  if (context.nodeId !== `arena-task:${taskId}` && !context.nodeId.includes(taskId)) return null;
  return context;
}

export function appendArenaPathLaunchParams(
  target: URLSearchParams,
  context: PathBridgeContext,
): void {
  if (context.source) target.set('source', context.source);
  if (context.goalId) {
    target.set('goal', context.goalId);
    target.set('goalId', context.goalId);
  }
  target.set('pathId', context.pathId);
  target.set('nodeId', context.nodeId);
  if (context.routeIntent) target.set('intent', context.routeIntent);
  target.set('returnHref', context.returnHref);
  if (context.resourceType) target.set('resourceType', context.resourceType);
}

export function buildArenaPathCompletionRequest(
  searchParams: SearchParamReader,
  taskId: string,
  submissionId: string,
): {
  href: string;
  body: {
    action: 'complete';
    submissionId: string;
  };
} | null {
  const normalizedSubmissionId = submissionId.trim();
  const context = resolveArenaPathLaunchParams(searchParams, taskId);
  if (!context || !normalizedSubmissionId) return null;
  return {
    href: `/api/learning-path-v2/${encodeURIComponent(context.pathId)}/nodes/${encodeURIComponent(context.nodeId)}/progress`,
    body: {
      action: 'complete',
      submissionId: normalizedSubmissionId,
    },
  };
}
