'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { LevelTier } from '@/lib/control-engine/odyssey-types';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import {
  ODYSSEY_SYNC_STATE,
  synchronizeOdysseySubmission,
  type OdysseySyncState,
} from '@/resources/interactive-learning/control-odyssey/submission-recovery';
import type {
  ControlBestScores,
  ControlConfigSnapshot,
  ControlProfileSnapshot,
  OdysseyWorkspaceActions,
} from '../ui/types';

interface UseOdysseySyncOptions {
  selectedLevelId: string;
  currentTier: LevelTier;
  arenaTaskId?: string;
  publicationId?: string;
  hasArenaPathContext: boolean;
  completeArenaPath: (submissionId: string) => Promise<boolean>;
  personalBestScores: ControlBestScores;
  submitGameScore: OdysseyWorkspaceActions['submitGameScore'];
  refreshProfile: () => Promise<ControlProfileSnapshot | null>;
  refreshTopConfigs: (levelId: string) => Promise<ControlConfigSnapshot[] | void>;
  refreshGhostTrace?: (levelId: string, tier: LevelTier) => Promise<void>;
}

export interface OdysseySyncReward {
  creditsEarned: number;
  firstClearBonus: number;
}

export function useOdysseySync(options: UseOdysseySyncOptions) {
  const gameState = useGameStore((state) => state.gameState);
  const runId = useGameStore((state) => state.runId);

  const [syncState, setSyncState] = useState<OdysseySyncState>(ODYSSEY_SYNC_STATE.idle);
  const [syncRetryToken, setSyncRetryToken] = useState(0);
  const [previousTierBest, setPreviousTierBest] = useState<number>(0);
  const [lastReward, setLastReward] = useState<OdysseySyncReward | null>(null);

  const mountedRef = useRef(true);
  const activeRunIdRef = useRef(runId);
  const submittedRunIdRef = useRef<string | null>(null);
  const latestOptionsRef = useRef(options);

  activeRunIdRef.current = runId;
  latestOptionsRef.current = options;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (gameState !== 'VICTORY') {
      if (submittedRunIdRef.current !== runId) {
        submittedRunIdRef.current = null;
      }
      setLastReward(null);
      setSyncState(ODYSSEY_SYNC_STATE.idle);
      return;
    }

    if (submittedRunIdRef.current === runId) {
      return;
    }
    submittedRunIdRef.current = runId;

    const opts = latestOptionsRef.current;
    const targetRunId = runId;
    const targetLevelId = opts.selectedLevelId;
    const targetTier = opts.currentTier;
    const priorBest = opts.personalBestScores[targetLevelId]?.tiers?.[targetTier] ?? 0;
    setPreviousTierBest(priorBest);
    setLastReward(null);
    setSyncState(ODYSSEY_SYNC_STATE.pending);

    const runSync = async () => {
      try {
        const inputTrace = useGameStore.getState().inputTrace ?? undefined;
        const isArenaAssigned = Boolean(latestOptionsRef.current.arenaTaskId);
        const synchronization = await synchronizeOdysseySubmission({
          submit: () =>
            latestOptionsRef.current.submitGameScore(targetLevelId, {
              tier: targetTier,
              runId: targetRunId,
              inputTrace,
              arenaTaskId: latestOptionsRef.current.arenaTaskId,
              arenaAssigned: isArenaAssigned,
              publicationId: latestOptionsRef.current.publicationId,
            }),
          arenaTaskId: latestOptionsRef.current.arenaTaskId,
          hasArenaPathContext: latestOptionsRef.current.hasArenaPathContext,
          completeArenaPath: latestOptionsRef.current.completeArenaPath,
        });

        if (!mountedRef.current || activeRunIdRef.current !== targetRunId) {
          return;
        }

        if (synchronization.state.status === 'failed') {
          if (synchronization.state.retryable !== false) {
            submittedRunIdRef.current = null;
          }
          setSyncState(synchronization.state);
          return;
        }

        if (
          typeof window !== 'undefined'
          && (latestOptionsRef.current.arenaTaskId || synchronization.result?.arenaSubmissionId)
        ) {
          window.dispatchEvent(
            new CustomEvent('control-odyssey:arena-submitted', {
              detail: {
                levelId: targetLevelId,
                tier: targetTier,
                runId: targetRunId,
                arenaTaskId: latestOptionsRef.current.arenaTaskId,
                arenaSubmissionId: synchronization.result?.arenaSubmissionId,
              },
            }),
          );
        }

        await latestOptionsRef.current.refreshProfile();
        await latestOptionsRef.current.refreshTopConfigs(targetLevelId);
        if (latestOptionsRef.current.refreshGhostTrace) {
          await latestOptionsRef.current.refreshGhostTrace(targetLevelId, targetTier);
        }

        if (!mountedRef.current || activeRunIdRef.current !== targetRunId) {
          return;
        }
        const resolvedReward = synchronization.result?.runReward;
        const earned = typeof resolvedReward?.creditsEarned === 'number'
          ? resolvedReward.creditsEarned
          : typeof synchronization.result?.creditsEarned === 'number'
            ? synchronization.result.creditsEarned
            : 0;
        const bonus = typeof resolvedReward?.firstClearBonus === 'number'
          ? resolvedReward.firstClearBonus
          : typeof synchronization.result?.firstClearBonus === 'number'
            ? synchronization.result.firstClearBonus
            : 0;
        setLastReward(earned > 0 || bonus > 0 ? { creditsEarned: earned, firstClearBonus: bonus } : null);
        setSyncState(ODYSSEY_SYNC_STATE.succeeded);
      } catch (error) {
        if (submittedRunIdRef.current === targetRunId) {
          submittedRunIdRef.current = null;
        }
        if (!mountedRef.current || activeRunIdRef.current !== targetRunId) {
          return;
        }
        setSyncState({
          status: 'failed',
          message: error instanceof Error ? error.message : ODYSSEY_SYNC_STATE.failed.message,
          retryable: true,
        });
      }
    };

    void runSync();
  }, [gameState, runId, syncRetryToken]);

  const retrySync = useCallback(() => {
    submittedRunIdRef.current = null;
    setSyncState(ODYSSEY_SYNC_STATE.pending);
    setSyncRetryToken((value) => value + 1);
  }, []);

  return {
    syncState,
    previousTierBest,
    lastReward,
    retrySync,
  };
}
