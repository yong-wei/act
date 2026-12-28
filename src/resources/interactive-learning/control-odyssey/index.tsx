'use client';

import React, { useCallback, useMemo } from 'react';
import {
  acknowledgeLegacyMigrationNotice,
  getControlAiHistory,
  getControlProfile,
  getLevelLeaderboard,
  getPersonalBestGhostReplay,
  getPersonalBestGhostTrace,
  getTopControlConfigs,
  purchaseStructure,
  submitGameScore,
  upgradeHardware,
} from '@/app/actions/control-odyssey';
import {
  ControlOdysseyWorkspace,
  type OdysseyWorkspaceActions,
} from '@/features/control-odyssey/ui/public-api';
import {
  buildArenaPathCompletionRequest,
  resolveArenaPathLaunchParams,
} from '@/features/arena/arena-path-journey';
import { getOdysseyLevelForArenaTask } from '@/features/arena/odyssey/assignment';
import { notifyPathJourneyRefresh } from '@/lib/path-bridge-v2';

export interface ControlOdysseyProps {
  initialLevelId?: string;
  showEducation?: boolean;
  arenaTaskId?: string;
  publicationId?: string;
  searchParams?: URLSearchParams;
  completeArenaPath?: (submissionId: string) => Promise<boolean>;
}

export const ControlOdysseyGame: React.FC<ControlOdysseyProps> = ({
  initialLevelId = 'level-1',
  showEducation = true,
  arenaTaskId: propArenaTaskId,
  publicationId: propPublicationId,
  searchParams: propSearchParams,
  completeArenaPath: propCompleteArenaPath,
}) => {
  const effectiveSearchParams = useMemo(() => {
    if (propSearchParams) return propSearchParams;
    if (typeof window === 'undefined') return new URLSearchParams();
    return new URLSearchParams(window.location.search);
  }, [propSearchParams]);

  const arenaTaskId = propArenaTaskId ?? effectiveSearchParams.get('arenaTask')?.trim() ?? undefined;
  const assignedArenaLevelId = arenaTaskId ? getOdysseyLevelForArenaTask(arenaTaskId) : undefined;
  const publicationId = propPublicationId ?? effectiveSearchParams.get('publicationId')?.trim() ?? undefined;
  const hasArenaPathContext = Boolean(
    arenaTaskId && resolveArenaPathLaunchParams(effectiveSearchParams, arenaTaskId),
  );

  const completeArenaPath = useCallback(
    async (submissionId: string): Promise<boolean> => {
      if (propCompleteArenaPath) {
        return propCompleteArenaPath(submissionId);
      }
      if (!arenaTaskId) return false;
      const request = buildArenaPathCompletionRequest(effectiveSearchParams, arenaTaskId, submissionId);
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
    },
    [propCompleteArenaPath, arenaTaskId, effectiveSearchParams],
  );

  const actions = useMemo<OdysseyWorkspaceActions>(
    () => ({
      getControlProfile,
      purchaseStructure,
      upgradeHardware,
      acknowledgeLegacyMigrationNotice,
      submitGameScore,
      getLevelLeaderboard,
      getTopControlConfigs,
      getPersonalBestGhostTrace,
      getPersonalBestGhostReplay,
      getControlAiHistory,
    }),
    [],
  );

  const arenaBridgeHandlers = useMemo(
    () => ({
      completeArenaPath,
    }),
    [completeArenaPath],
  );

  return (
    <ControlOdysseyWorkspace
      initialLevelId={initialLevelId}
      showEducation={showEducation}
      arenaTaskId={arenaTaskId}
      assignedArenaLevelId={assignedArenaLevelId}
      publicationId={publicationId}
      hasArenaPathContext={hasArenaPathContext}
      completeArenaPath={arenaBridgeHandlers.completeArenaPath}
      actions={actions}
    />
  );
};
