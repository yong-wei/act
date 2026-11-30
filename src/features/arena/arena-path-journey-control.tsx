'use client';

import { useSearchParams } from 'next/navigation';
import { useCallback } from 'react';

import { JourneyCompanionBar } from '@/features/learning-path-v2/components/journey-companion-bar';
import { notifyPathJourneyRefresh } from '@/lib/path-bridge-v2';
import { buildArenaPathCompletionRequest, resolveArenaPathLaunchParams } from './arena-path-journey';

export function AdaptivePathJourneyControlForArenaTask({ taskId }: { taskId: string }) {
  const searchParams = useSearchParams();
  if (!searchParams) return null;
  if (!resolveArenaPathLaunchParams(searchParams, taskId)) return null;
  return <JourneyCompanionBar />;
}

export function useArenaPathLaunchContext(taskId: string) {
  const searchParams = useSearchParams();
  return Boolean(searchParams && resolveArenaPathLaunchParams(searchParams, taskId));
}

export function useArenaPathSubmissionCompletion(taskId: string) {
  const searchParams = useSearchParams();
  return useCallback(async (submissionId: string): Promise<boolean> => {
    const request = buildArenaPathCompletionRequest(searchParams, taskId, submissionId);
    if (!request) return false;
    try {
      const response = await fetch(request.href, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(request.body),
      });
      notifyPathJourneyRefresh();
      return response.ok;
    } catch {
      return false;
    }
  }, [searchParams, taskId]);
}
