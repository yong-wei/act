export interface PathBridgeContext {
  pathId: string;
  nodeId: string;
  returnHref: string;
  resourceType?: string | null;
  goalId?: string | null;
  source?: string | null;
  routeIntent?: string | null;
}

function firstParam(value: string | string[] | null | undefined): string | null {
  if (Array.isArray(value)) return value[0]?.trim() || null;
  return typeof value === 'string' ? value.trim() || null : null;
}

export function resolvePathBridgeContextFromRecord(
  params?: Record<string, string | string[] | undefined>,
): PathBridgeContext | null {
  if (!params) return null;
  const pathId = firstParam(params.pathId);
  const nodeId = firstParam(params.pathNodeId) ?? firstParam(params.nodeId);
  if (!pathId || !nodeId) return null;
  return {
    pathId,
    nodeId,
    returnHref: buildPathBridgeReturnHref(pathId, nodeId),
    resourceType: firstParam(params.resourceType),
    goalId: firstParam(params.goalId) ?? firstParam(params.goal),
    source: firstParam(params.source),
    routeIntent: firstParam(params.intent),
  };
}

export function resolvePathBridgeContextFromSearchParams(
  searchParams?: Pick<URLSearchParams, 'get'> | null,
): PathBridgeContext | null {
  if (!searchParams) return null;
  const pathId = searchParams.get('pathId')?.trim();
  const nodeId =
    searchParams.get('pathNodeId')?.trim() || searchParams.get('nodeId')?.trim();
  if (!pathId || !nodeId) return null;
  return {
    pathId,
    nodeId,
    returnHref: buildPathBridgeReturnHref(pathId, nodeId),
    resourceType: searchParams.get('resourceType')?.trim() || null,
    goalId: searchParams.get('goalId')?.trim() || searchParams.get('goal')?.trim() || null,
    source: searchParams.get('source')?.trim() || null,
    routeIntent: searchParams.get('intent')?.trim() || null,
  };
}

export function buildPathBridgeReturnHref(pathId?: string | null, nodeId?: string | null): string {
  if (!pathId) return '/learning-path';
  const query = new URLSearchParams({ pathId });
  if (nodeId) query.set('nodeId', nodeId);
  return `/learning-path?${query.toString()}`;
}

export function buildPathBridgeLaunchHref(
  targetHref: string,
  context: PathBridgeContext,
): string {
  const url = new URL(targetHref, 'https://act.local');
  url.searchParams.set('pathId', context.pathId);
  url.searchParams.set('nodeId', context.nodeId);
  if (context.resourceType) url.searchParams.set('resourceType', context.resourceType);
  if (context.goalId) url.searchParams.set('goalId', context.goalId);
  if (context.source) url.searchParams.set('source', context.source);
  return `${url.pathname}${url.search}`;
}

export function notifyPathJourneyRefresh(): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent('act:learning-path-v2:refresh'));
}

export async function completePathBridgeNode(
  pathId: string,
  nodeId: string,
  action: 'complete' | 'skip' = 'complete',
): Promise<boolean> {
  try {
    const res = await fetch(
      `/api/learning-path-v2/${encodeURIComponent(pathId)}/nodes/${encodeURIComponent(nodeId)}/progress`,
      {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ action }),
      },
    );
    if (res.ok) notifyPathJourneyRefresh();
    return res.ok;
  } catch {
    return false;
  }
}
