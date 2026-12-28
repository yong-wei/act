'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { HardwareDimension, LevelTier, OdysseyStructureId } from '@/lib/control-engine/odyssey-types';
import { DEFAULT_HARDWARE_LEVELS } from '@/features/control-odyssey/domain/public-api';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import type {
  ControlBestScores,
  ControlProfileSnapshot,
  LegacyMigrationNotice,
  OdysseyWorkspaceActions,
} from '../ui/types';

export function useOdysseyProfile(
  actions: Pick<
    OdysseyWorkspaceActions,
    'getControlProfile' | 'purchaseStructure' | 'upgradeHardware' | 'acknowledgeLegacyMigrationNotice'
  >,
) {
  const [tierProgress, setTierProgress] = useState<Record<string, LevelTier>>({});
  const [personalBestScores, setPersonalBestScores] = useState<ControlBestScores>({});
  const [legacyMigrationNotice, setLegacyMigrationNotice] = useState<LegacyMigrationNotice | null>(null);
  const [shopError, setShopError] = useState<string | null>(null);
  const [isMutating, setIsMutating] = useState(false);

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const applyProfileSnapshot = useCallback((profile: ControlProfileSnapshot | null) => {
    if (!profile || !mountedRef.current) return;
    const store = useGameStore.getState();
    store.setControlCredits(profile.credits);
    store.setUnlockedStructures(profile.unlockedStructures ?? ['P']);
    store.setHardwareLevels(profile.hardwareLevels ?? DEFAULT_HARDWARE_LEVELS);
    setTierProgress(profile.tierProgress ?? {});
    if (profile.bestScores) {
      setPersonalBestScores(profile.bestScores);
    }
    setLegacyMigrationNotice(profile.legacyMigrationNotice ?? null);
  }, []);

  const refreshProfile = useCallback(async () => {
    try {
      const profile = await actions.getControlProfile();
      applyProfileSnapshot(profile);
      return profile;
    } catch (error) {
      console.error('Failed to load control profile', error);
      return null;
    }
  }, [actions, applyProfileSnapshot]);

  useEffect(() => {
    void refreshProfile();
  }, [refreshProfile]);

  const handlePurchaseStructure = useCallback(
    async (structureId: OdysseyStructureId) => {
      setIsMutating(true);
      setShopError(null);
      try {
        const profile = await actions.purchaseStructure(structureId);
        if (profile) {
          applyProfileSnapshot(profile);
        } else if (mountedRef.current) {
          setShopError('请先登录后解锁控制结构。');
        }
      } catch (error) {
        if (mountedRef.current) {
          setShopError(error instanceof Error ? error.message : '解锁失败，请稍后再试。');
        }
      } finally {
        if (mountedRef.current) setIsMutating(false);
      }
    },
    [actions, applyProfileSnapshot],
  );

  const handleUpgradeHardware = useCallback(
    async (hardware: HardwareDimension) => {
      setIsMutating(true);
      setShopError(null);
      try {
        const profile = await actions.upgradeHardware(hardware);
        if (profile) {
          applyProfileSnapshot(profile);
        } else if (mountedRef.current) {
          setShopError('请先登录后升级深海硬件。');
        }
      } catch (error) {
        if (mountedRef.current) {
          setShopError(error instanceof Error ? error.message : '升级失败，请稍后再试。');
        }
      } finally {
        if (mountedRef.current) setIsMutating(false);
      }
    },
    [actions, applyProfileSnapshot],
  );

  const [noticeAckError, setNoticeAckError] = useState<string | null>(null);

  const handleAcknowledgeLegacyNotice = useCallback(async () => {
    setIsMutating(true);
    setNoticeAckError(null);
    try {
      const profile = await actions.acknowledgeLegacyMigrationNotice();
      if (profile) {
        applyProfileSnapshot(profile);
        return true;
      }
      if (mountedRef.current) {
        setNoticeAckError('确认状态同步失败，请稍后重试。');
      }
      return false;
    } catch (error) {
      if (mountedRef.current) {
        setNoticeAckError(
          error instanceof Error ? error.message : '确认状态同步失败，请稍后重试。',
        );
      }
      return false;
    } finally {
      if (mountedRef.current) setIsMutating(false);
    }
  }, [actions, applyProfileSnapshot]);

  return {
    tierProgress,
    personalBestScores,
    legacyMigrationNotice,
    noticeAckError,
    shopError,
    setShopError,
    isMutating,
    applyProfileSnapshot,
    refreshProfile,
    handlePurchaseStructure,
    handleUpgradeHardware,
    handleAcknowledgeLegacyNotice,
  };
}
