'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useShallow } from 'zustand/react/shallow';
import { ArrowRight, Compass, Gamepad2, Layers, Play, Settings2, Sparkles } from 'lucide-react';
import {
  CONTROL_ODYSSEY_LEVELS,
  calculateOdysseyScore,
  getLevelConfigById,
  getTierConfig,
  resolveLevelUnlock,
} from '@/features/control-odyssey/domain/public-api';
import { preloadBrowserControlEngine } from '@/lib/control-engine/client';
import type { LevelTier } from '@/lib/control-engine/odyssey-types';
import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';
import { Button } from '@/components/ui/button';
import { useOdysseyAudio } from '../hooks/useOdysseyAudio';
import { useOdysseyKeyboard } from '../hooks/useOdysseyKeyboard';
import { useOdysseyProfile } from '../hooks/useOdysseyProfile';
import { useOdysseySync } from '../hooks/useOdysseySync';
import { AuvAvatar } from './AuvAvatar';
import { LiveTuningDrawer } from './LiveTuningDrawer';
import { MissionBriefingView } from './MissionBriefingView';
import {
  ODYSSEY_HERO_ART_SRC,
  ODYSSEY_HERO_LIGHT_ART_SRC,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import { ResultModal } from './ResultModal';
import { SeaChartLevelSelector } from './SeaChartLevelSelector';
import { ShopDialog } from './ShopDialog';
import { StageViewportView } from './StageViewportView';
import type {
  AiAdviceRequestPayload,
  AiAdviceResponsePayload,
  AiRecommendedParams,
  ControlConfigSnapshot,
  LeaderboardEntry,
  OdysseyViewState,
  OdysseyWorkspaceActions,
} from './types';

export interface ControlOdysseyWorkspaceProps {
  initialLevelId?: string;
  showEducation?: boolean;
  arenaTaskId?: string;
  assignedArenaLevelId?: string;
  publicationId?: string;
  hasArenaPathContext: boolean;
  completeArenaPath: (submissionId: string) => Promise<boolean>;
  actions: OdysseyWorkspaceActions;
}

const AI_ASSIST_COST = 20;
const TIER_ORDER: LevelTier[] = ['bronze', 'silver', 'gold'];

const TIER_LABELS: Record<LevelTier, string> = {
  bronze: '青铜',
  silver: '白银',
  gold: '黄金',
};

export const ControlOdysseyWorkspace: React.FC<ControlOdysseyWorkspaceProps> = ({
  initialLevelId = 'level-1',
  showEducation = true,
  arenaTaskId,
  assignedArenaLevelId,
  publicationId,
  hasArenaPathContext,
  completeArenaPath,
  actions,
}) => {
  const isArenaAssignedSession = Boolean(assignedArenaLevelId);
  const initialView: OdysseyViewState = isArenaAssignedSession
    ? 'MODE_SELECT'
    : showEducation
      ? 'INTRO'
      : 'LEVEL_SELECT';

  const {
    gameState,
    setGameState,
    setArenaAssigned,
    resetGame,
    metrics,
    controlMode,
    setControlMode,
    setCurrentLevelId,
    currentTier,
    setCurrentTier,
    controllerId,
    unlockedStructures,
    hardwareLevels,
    difficultyScale,
    setDifficultyScale,
    controlCredits,
    setControlCredits,
    runId,
    liveTuningOpen,
    setLiveTuningOpen,
    setGhostTrace,
    setGhostAppearance,
    applySanitizedConfig,
    lastCollisionDiagnosis,
  } = useGameStore(
    useShallow((state) => ({
      gameState: state.gameState,
      setGameState: state.setGameState,
      setArenaAssigned: state.setArenaAssigned,
      resetGame: state.resetGame,
      metrics: state.metrics,
      controlMode: state.controlMode,
      setControlMode: state.setControlMode,
      setCurrentLevelId: state.setCurrentLevelId,
      currentTier: state.currentTier,
      setCurrentTier: state.setCurrentTier,
      controllerId: state.controllerId,
      unlockedStructures: state.unlockedStructures,
      hardwareLevels: state.hardwareLevels,
      difficultyScale: state.difficultyScale,
      setDifficultyScale: state.setDifficultyScale,
      controlCredits: state.controlCredits,
      setControlCredits: state.setControlCredits,
      runId: state.runId,
      liveTuningOpen: state.liveTuningOpen,
      setLiveTuningOpen: state.setLiveTuningOpen,
      setGhostTrace: state.setGhostTrace,
      setGhostAppearance: state.setGhostAppearance,
      applySanitizedConfig: state.applySanitizedConfig,
      lastCollisionDiagnosis: state.lastCollisionDiagnosis,
    })),
  );

  const [currentView, setCurrentView] = useState<OdysseyViewState>(initialView);
  const workspaceRootRef = useRef<HTMLDivElement>(null);
  const stageFullscreenRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [scopeCycleNonce, setScopeCycleNonce] = useState(0);
  const [selectedLevelId, setSelectedLevelId] = useState<string>(
    assignedArenaLevelId ?? initialLevelId,
  );
  const [shopOpen, setShopOpen] = useState(false);
  const [detailsState, setDetailsState] = useState({ runId: '', visible: false });
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [isLoadingLeaderboard, setIsLoadingLeaderboard] = useState(false);
  const [topConfigs, setTopConfigs] = useState<ControlConfigSnapshot[]>([]);
  const [aiStatusByLevel, setAiStatusByLevel] = useState<
    Record<
      string,
      {
        configError: string | null;
        resultError: string | null;
        loadingContext: 'config' | 'result' | null;
      }
    >
  >({});
  const [aiHistoryByLevel, setAiHistoryByLevel] = useState<
    Record<string, { content: string; updatedAt: string; recommendedParams?: AiRecommendedParams | null }>
  >({});

  const profile = useOdysseyProfile(actions);
  const audio = useOdysseyAudio();

  // Keep store currentLevelId synced with selectedLevelId
  useEffect(() => {
    setCurrentLevelId(selectedLevelId);
  }, [selectedLevelId, setCurrentLevelId]);

  // Sync Arena assignment mode into store and restore profile constraints on exit
  useEffect(() => {
    setArenaAssigned(isArenaAssignedSession);
    return () => {
      setArenaAssigned(false);
    };
  }, [isArenaAssignedSession, setArenaAssigned]);

  // Enforce Arena session constraints (AUTO locked, difficulty 1.0)
  useEffect(() => {
    if (!isArenaAssignedSession) return;
    if (controlMode !== 'AUTO') setControlMode('AUTO');
    if (Math.abs(difficultyScale - 1) > 1e-6) setDifficultyScale(1);
  }, [isArenaAssignedSession, controlMode, difficultyScale, setControlMode, setDifficultyScale]);

  // Preload simulation kernel when entering INTRO or LEVEL_SELECT
  useEffect(() => {
    if (currentView === 'INTRO' || currentView === 'LEVEL_SELECT' || currentView === 'MODE_SELECT') {
      void preloadBrowserControlEngine().catch(() => undefined);
    }
  }, [currentView]);

  const levelsWithUnlock = useMemo(
    () =>
      CONTROL_ODYSSEY_LEVELS.map((level) => ({
        ...level,
        unlocked: resolveLevelUnlock(level.id, profile.personalBestScores)
          || Boolean(profile.tierProgress[level.id]),
      })),
    [profile.personalBestScores, profile.tierProgress],
  );

  const selectedLevel = useMemo(
    () => levelsWithUnlock.find((l) => l.id === selectedLevelId) ?? getLevelConfigById(selectedLevelId),
    [levelsWithUnlock, selectedLevelId],
  );

  // Clamp selected tier to unlocked tier unless Arena assigned
  const highestTier = profile.tierProgress[selectedLevelId] ?? 'bronze';
  const effectiveTier = isArenaAssignedSession
    ? currentTier
    : TIER_ORDER.indexOf(currentTier) <= TIER_ORDER.indexOf(highestTier)
      ? currentTier
      : highestTier;

  useEffect(() => {
    if (!isArenaAssignedSession && effectiveTier !== currentTier) {
      setCurrentTier(effectiveTier);
    }
  }, [isArenaAssignedSession, effectiveTier, currentTier, setCurrentTier]);

  const refreshTopConfigs = useCallback(
    async (levelId: string) => {
      try {
        const configs = await actions.getTopControlConfigs(levelId);
        setTopConfigs(configs);
        return configs;
      } catch {
        setTopConfigs([]);
        return [];
      }
    },
    [actions],
  );

  const refreshGhostTrace = useCallback(
    async (levelId: string, tier: LevelTier) => {
      try {
        if (actions.getPersonalBestGhostReplay) {
          const replay = await actions.getPersonalBestGhostReplay(levelId, tier);
          if (replay && replay.samples.length > 0) {
            setGhostTrace(replay.samples);
            setGhostAppearance(replay.appearance);
            return;
          }
          setGhostTrace(null);
          setGhostAppearance(null);
          return;
        }
        const trace = await actions.getPersonalBestGhostTrace(levelId, tier);
        setGhostTrace(trace);
        setGhostAppearance(null);
      } catch {
        setGhostTrace(null);
        setGhostAppearance(null);
      }
    },
    [actions, setGhostTrace, setGhostAppearance],
  );

  useEffect(() => {
    if (!selectedLevelId) return;
    void refreshTopConfigs(selectedLevelId);
  }, [selectedLevelId, refreshTopConfigs]);

  useEffect(() => {
    if (!selectedLevelId) return;
    let cancelled = false;
    void actions
      .getControlAiHistory(selectedLevelId)
      .then((history) => {
        if (cancelled) return;
        if (!history) {
          setAiHistoryByLevel((prev) => {
            const next = { ...prev };
            delete next[selectedLevelId];
            return next;
          });
        } else {
          setAiHistoryByLevel((prev) => ({
            ...prev,
            [selectedLevelId]: history,
          }));
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [selectedLevelId, actions]);

  const fetchLeaderboard = useCallback(
    async (levelId: string) => {
      setIsLoadingLeaderboard(true);
      try {
        const data = await actions.getLevelLeaderboard(levelId);
        setLeaderboardData(data);
      } catch {
        setLeaderboardData([]);
      } finally {
        setIsLoadingLeaderboard(false);
      }
    },
    [actions],
  );

  useEffect(() => {
    if (currentView === 'LEVEL_SELECT') {
      void fetchLeaderboard(selectedLevelId);
    }
  }, [currentView, selectedLevelId, fetchLeaderboard]);

  const sync = useOdysseySync({
    selectedLevelId,
    currentTier: effectiveTier,
    arenaTaskId,
    publicationId,
    hasArenaPathContext,
    completeArenaPath,
    personalBestScores: profile.personalBestScores,
    submitGameScore: actions.submitGameScore,
    refreshProfile: profile.refreshProfile,
    refreshTopConfigs,
    refreshGhostTrace,
  });

  // React Doctor regression-protected details visibility
  const showDetails = detailsState.runId === runId && detailsState.visible;
  const toggleDetails = useCallback(() => {
    setDetailsState((prev) => ({
      runId,
      visible: prev.runId === runId ? !prev.visible : true,
    }));
  }, [runId]);

  const startMission = useCallback(
    (levelIdOverride?: string) => {
      const targetLevel = levelIdOverride ?? selectedLevelId;
      const targetHighest = profile.tierProgress[targetLevel] ?? 'bronze';
      const targetTier = isArenaAssignedSession
        ? currentTier
        : TIER_ORDER.indexOf(currentTier) <= TIER_ORDER.indexOf(targetHighest)
          ? currentTier
          : targetHighest;

      const tierConfig = getTierConfig(targetLevel, targetTier);
      setCurrentLevelId(targetLevel);
      setCurrentTier(targetTier);
      setLiveTuningOpen(false);
      resetGame(tierConfig.distance);
      setGameState('RUNNING');
      setCurrentView('GAME');
      audio.playLaunch();
      void refreshGhostTrace(targetLevel, targetTier);
    },
    [
      selectedLevelId,
      profile.tierProgress,
      isArenaAssignedSession,
      currentTier,
      setCurrentLevelId,
      setCurrentTier,
      setLiveTuningOpen,
      resetGame,
      setGameState,
      audio,
      refreshGhostTrace,
    ],
  );

  const instantRestart = useCallback(() => {
    const tierConfig = getTierConfig(selectedLevelId, effectiveTier);
    resetGame(tierConfig.distance);
    setGameState('RUNNING');
    audio.playLaunch();
  }, [selectedLevelId, effectiveTier, resetGame, setGameState, audio]);

  const togglePause = useCallback(() => {
    if (gameState === 'RUNNING') setGameState('PAUSED');
    else if (gameState === 'PAUSED') setGameState('RUNNING');
  }, [gameState, setGameState]);

  const startOrResume = useCallback(() => {
    if (gameState === 'IDLE') {
      setGameState('RUNNING');
      audio.playLaunch();
    } else if (gameState === 'PAUSED') {
      setGameState('RUNNING');
    }
  }, [gameState, setGameState, audio]);

  const fullscreenSupported =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  useEffect(() => {
    if (typeof document === 'undefined') return undefined;
    const handleFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const exitNativeFullscreen = useCallback(() => {
    if (typeof document !== 'undefined' && document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
    }
  }, []);

  const toggleNativeFullscreen = useCallback(() => {
    if (typeof document === 'undefined') return;
    if (document.fullscreenElement) {
      void document.exitFullscreen().catch(() => undefined);
      return;
    }
    const target = stageFullscreenRef.current;
    if (target && typeof target.requestFullscreen === 'function') {
      void target.requestFullscreen().catch(() => undefined);
    }
  }, []);

  useEffect(() => {
    if (currentView !== 'GAME') {
      exitNativeFullscreen();
    }
  }, [currentView, exitNativeFullscreen]);

  const keyboard = useOdysseyKeyboard({
    enabled: currentView === 'GAME',
    gameState,
    modalOpen: shopOpen || Boolean(profile.legacyMigrationNotice && !profile.legacyMigrationNotice.acknowledged && profile.legacyMigrationNotice.refundedCredits > 0),
    onStart: startOrResume,
    onTogglePause: togglePause,
    onRestart: instantRestart,
    onToggleLiveTuning: () => {
      if (isArenaAssignedSession) return;
      setLiveTuningOpen(!liveTuningOpen);
    },
    onToggleFullscreen: toggleNativeFullscreen,
    onToggleScope: () => setScopeCycleNonce((n) => n + 1),
  });

  // Global AI optional synchronization (desensitized, zero internal IDs)
  const ai = useOptionalGlobalAI();
  const updateAiContext = ai?.updatePageContext;
  const clearAiContext = ai?.clearDynamicPageContext;
  const tierLabel = TIER_LABELS[effectiveTier] ?? effectiveTier;
  const odysseyUrl = arenaTaskId
    ? `/interactive-learning/control-odyssey?arenaTask=${encodeURIComponent(arenaTaskId)}`
    : '/interactive-learning/control-odyssey';

  useEffect(() => {
    if (!updateAiContext) return;
    const levelTitle = selectedLevel.name;
    updateAiContext({
      courseId: 'interactive',
      courseTitle: '控制奥德赛',
      pageType: 'practice',
      stepId: '/interactive-learning/control-odyssey',
      url: odysseyUrl,
      topic: `${levelTitle}（${tierLabel} · ${controlMode === 'AUTO' ? controllerId : '手动舵控'}）`,
      learningObjectives: selectedLevel.description ? [selectedLevel.description] : [],
      knowledgeType: 'C',
      quickQuestions: [
        {
          label: '当前海区怎么调参？',
          question: `在“${levelTitle}（${tierLabel}）”中，我使用 ${controllerId} 控制器，应如何权衡超调与调节时间？`,
        },
        {
          label: '暗流与延时怎么抑制？',
          question: '当深海航道出现暗流扰动或纯延时滞后时，测速反馈、前馈、串联校正与史密斯预估分别起什么作用？',
        },
      ],
      assistantEntryPoint: null,
      systemPromptExtension: `控制奥德赛当前状态：海域关卡=${levelTitle}，难度=${tierLabel}，模式=${controlMode}，控制器=${controllerId}。请提供启发式调参思路，不要直接给出唯一答案数值。`,
    });
  }, [
    controlMode,
    controllerId,
    odysseyUrl,
    selectedLevel.description,
    selectedLevel.name,
    tierLabel,
    updateAiContext,
  ]);

  useEffect(() => () => {
    clearAiContext?.();
  }, [clearAiContext]);

  const applyRecommendedParams = useCallback(
    (params: AiRecommendedParams) => {
      applySanitizedConfig({
        controlMode: 'AUTO',
        controllerId: params.controllerId,
        pidParams: {
          ...(params.pidParams ?? {}),
          ...(params.kp !== undefined ? { kp: params.kp } : {}),
          ...(params.ki !== undefined ? { ki: params.ki } : {}),
          ...(params.kd !== undefined ? { kd: params.kd } : {}),
          ...(params.derivativeTau !== undefined ? { derivativeTau: params.derivativeTau } : {}),
        },
        extraParams: {
          ...(params.extraParams ?? {}),
          ...(params.speedFeedbackTau !== undefined ? { speedFeedbackTau: params.speedFeedbackTau } : {}),
          ...(params.speedFeedbackGain !== undefined ? { speedFeedbackGain: params.speedFeedbackGain } : {}),
          ...(params.feedforwardGain !== undefined ? { feedforwardGain: params.feedforwardGain } : {}),
          ...(params.smithDelay !== undefined ? { smithDelay: params.smithDelay } : {}),
        },
        ...(params.compensator ? { compensator: params.compensator } : {}),
        ...(params.twoDof ? { twoDof: params.twoDof } : {}),
        ...(params.enableSpeedFeedback !== undefined ? { enableSpeedFeedback: params.enableSpeedFeedback } : {}),
        ...(params.enableFeedforward !== undefined ? { enableFeedforward: params.enableFeedforward } : {}),
        ...(params.enableSmithPredictor !== undefined ? { enableSmithPredictor: params.enableSmithPredictor } : {}),
      });
    },
    [applySanitizedConfig],
  );

  const pendingAiRequestRef = useRef<{ signature: string; requestId: string } | null>(null);

  const requestAiAdvice = useCallback(
    async (contextType: 'config' | 'result') => {
      const updateStatus = (
        patch: Partial<{ configError: string | null; resultError: string | null; loadingContext: 'config' | 'result' | null }>,
      ) => {
        setAiStatusByLevel((prev) => ({
          ...prev,
          [selectedLevelId]: {
            ...(prev[selectedLevelId] ?? { configError: null, resultError: null, loadingContext: null }),
            ...patch,
          },
        }));
      };

      if (controlCredits < AI_ASSIST_COST) {
        updateStatus(
          contextType === 'config'
            ? { configError: '积分不足，请先通过潜航闯关获取积分。' }
            : { resultError: '积分不足，请先通过潜航闯关获取积分。' },
        );
        return;
      }

      updateStatus({
        loadingContext: contextType,
        ...(contextType === 'config' ? { configError: null } : { resultError: null }),
      });

      const collisionSummary =
        contextType === 'result' && lastCollisionDiagnosis
          ? {
              causeCode: lastCollisionDiagnosis.causeCode,
              title: lastCollisionDiagnosis.title,
              explanation: lastCollisionDiagnosis.explanation,
              worldX: lastCollisionDiagnosis.worldX,
              edge: lastCollisionDiagnosis.edge,
            }
          : undefined;
      const requestSignature = JSON.stringify({
        levelId: selectedLevelId,
        tier: effectiveTier,
        contextType,
        metrics: contextType === 'result' ? metrics : null,
        collisionSummary: collisionSummary ?? null,
      });

      // Reuse the same requestId across retries of the same logical request until explicitly completed
      let requestId: string;
      if (pendingAiRequestRef.current?.signature === requestSignature) {
        requestId = pendingAiRequestRef.current.requestId;
      } else {
        requestId =
          typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
            ? crypto.randomUUID()
            : `ai-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
        pendingAiRequestRef.current = { signature: requestSignature, requestId };
      }

      try {
        const payload: AiAdviceRequestPayload & { requestId: string } = {
          levelId: selectedLevelId,
          tier: effectiveTier,
          contextType,
          requestId,
          ...(contextType === 'result' ? { metrics } : {}),
          ...(collisionSummary ? { collisionSummary } : {}),
        };

        const response = await fetch('/api/control-odyssey/ai-advice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });

        const data = (await response.json().catch(() => ({}))) as Partial<AiAdviceResponsePayload> & {
          error?: string;
          message?: string;
        };

        if (typeof data.credits === 'number') {
          setControlCredits(data.credits);
        }

        if (!response.ok || !data.content) {
          if (response.status === 400) {
            pendingAiRequestRef.current = null;
          }
          throw new Error(data.message || data.error || 'AI 顾问暂时无法响应，请稍后重试。');
        }

        pendingAiRequestRef.current = null;
        setAiHistoryByLevel((prev) => ({
          ...prev,
          [selectedLevelId]: {
            content: data.content!,
            updatedAt: data.updatedAt ?? new Date().toISOString(),
            recommendedParams: data.recommendedParams ?? null,
          },
        }));
      } catch (error) {
        const msg = error instanceof Error ? error.message : 'AI 请求失败，请稍后重试。';
        updateStatus(contextType === 'config' ? { configError: msg } : { resultError: msg });
      } finally {
        updateStatus({ loadingContext: null });
      }
    },
    [selectedLevelId, effectiveTier, controlCredits, metrics, lastCollisionDiagnosis, setControlCredits],
  );

  const handleApplyDiagnosisAndRestart = useCallback(() => {
    const adj = lastCollisionDiagnosis?.suggestedAdjustments;
    if (adj) {
      const curr = useGameStore.getState();
      applySanitizedConfig({
        controlMode: 'AUTO',
        pidParams: {
          kp: curr.pidParams.kp + (adj.kpDelta ?? 0),
          ki: curr.pidParams.ki + (adj.kiDelta ?? 0),
          kd: curr.pidParams.kd + (adj.kdDelta ?? 0),
        },
        ...(adj.enableCompensator
          ? { compensator: { kind: adj.enableCompensator } }
          : {}),
      });
    }
    instantRestart();
  }, [lastCollisionDiagnosis, applySanitizedConfig, instantRestart]);

  const currentLevelIndex = levelsWithUnlock.findIndex((l) => l.id === selectedLevelId);
  const nextLevel = currentLevelIndex >= 0 ? levelsWithUnlock[currentLevelIndex + 1] : undefined;
  const canAdvance = !isArenaAssignedSession && Boolean(nextLevel);
  const finalScoreValue = calculateOdysseyScore(metrics, effectiveTier, isArenaAssignedSession ? 1 : difficultyScale);
  const tierBestScore = profile.personalBestScores[selectedLevelId]?.tiers?.[effectiveTier] ?? 0;

  const currentAiStatus = aiStatusByLevel[selectedLevelId] ?? {
    configError: null,
    resultError: null,
    loadingContext: null,
  };
  const currentAiHistory = aiHistoryByLevel[selectedLevelId];

  const currentEvolution = useMemo(
    () => resolveSubmersibleEvolution(hardwareLevels),
    [hardwareLevels],
  );

  const resumeLevel = useMemo(() => {
    const unlocked = levelsWithUnlock.filter((l) => l.unlocked);
    return unlocked.length > 0 ? unlocked[unlocked.length - 1] : levelsWithUnlock[0];
  }, [levelsWithUnlock]);

  const hasProgress = useMemo(
    () => Object.keys(profile.personalBestScores).length > 0 || levelsWithUnlock.filter((l) => l.unlocked).length > 1,
    [profile.personalBestScores, levelsWithUnlock],
  );

  // Ensure topConfigs reference isn't unused (available to future tooltips or quick presets)
  void topConfigs;

  return (
    <div
      ref={workspaceRootRef}
      className="relative flex min-h-0 w-full flex-1 flex-col bg-background text-foreground"
    >
      {/* View 0: Full-Bleed Dual-Theme Modern Game Title Screen */}
      {currentView === 'INTRO' && (
        <div
          className="relative flex min-h-full w-full flex-1 flex-col justify-between overflow-hidden bg-sky-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100"
          data-odyssey-view="title-screen"
        >
          {/* Daylight Ocean Key Art (Light Mode) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ODYSSEY_HERO_LIGHT_ART_SRC}
            alt=""
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95 dark:hidden"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-white/94 via-sky-50/80 to-sky-100/15 dark:hidden" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-white/80 via-transparent to-white/25 dark:hidden" />

          {/* Abyssal Ocean Key Art (Dark Mode) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={ODYSSEY_HERO_ART_SRC}
            alt=""
            className="pointer-events-none absolute inset-0 hidden h-full w-full object-cover object-center opacity-88 dark:block"
          />
          <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-r from-slate-950/92 via-slate-950/60 to-slate-950/15 dark:block" />
          <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-slate-950/90 via-transparent to-slate-950/30 dark:block" />

          {/* Main Full-Width Content Grid */}
          <div className="relative z-10 grid flex-1 grid-cols-1 items-center gap-8 px-6 py-10 sm:px-10 lg:grid-cols-12 lg:px-14 xl:px-20">
            <div className="space-y-6 text-left lg:col-span-7">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-300/80 bg-white/85 px-4 py-1.5 text-xs font-bold text-sky-900 shadow-sm backdrop-blur-md dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-200">
                <Compass className="h-3.5 w-3.5 text-sky-600 dark:text-emerald-300" />
                <span>中国载人深潜谱系 · 江科大海工控制实训</span>
              </div>

              <h1 className="text-4xl font-black tracking-tight text-slate-900 sm:text-6xl dark:text-white">
                控制奥德赛
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-700 sm:text-base dark:text-slate-200/90">
                从裸金属仿生蛋形耐压壳试验艇起步，穿越浅海珊瑚湾、大陆架温跃层、深渊暗流峡谷、热液黑烟囱与极地冰盖裂隙；在真实控制闭环整定与硬件强化中，一路进化为全海深“奋斗者号”荣耀旗舰。
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Button
                  type="button"
                  onClick={() => setCurrentView('LEVEL_SELECT')}
                  className="h-12 gap-2 rounded-full bg-gradient-to-r from-sky-600 via-cyan-600 to-emerald-600 px-8 text-base font-extrabold text-[#ffffff] shadow-xl shadow-sky-600/25 transition hover:brightness-110 dark:from-emerald-400 dark:via-cyan-400 dark:to-sky-400 dark:text-[#020617] dark:shadow-[0_0_28px_rgba(16,185,129,0.4)]"
                >
                  进入深海海图选关
                  <ArrowRight className="h-5 w-5" />
                </Button>

                {hasProgress && resumeLevel && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSelectedLevelId(resumeLevel.id);
                      setGameState('IDLE');
                      setCurrentView('MODE_SELECT');
                    }}
                    className="h-12 gap-2 rounded-full border-sky-300 bg-white/85 px-6 text-sm font-bold text-sky-900 shadow-sm backdrop-blur-md hover:bg-white dark:border-emerald-400/40 dark:bg-emerald-500/15 dark:text-emerald-100 dark:hover:bg-emerald-500/25"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    继续上次潜航
                  </Button>
                )}

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    profile.setShopError(null);
                    setShopOpen(true);
                  }}
                  className="h-12 gap-2 rounded-full border-slate-300/90 bg-white/80 px-6 text-sm font-semibold text-slate-800 shadow-sm backdrop-blur-md hover:bg-white dark:border-cyan-400/40 dark:bg-slate-900/70 dark:text-cyan-100 dark:hover:bg-slate-800/80 dark:hover:text-white"
                >
                  <Sparkles className="h-4 w-4 text-amber-500 dark:text-amber-300" />
                  干船坞装备库
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 font-mono text-xs font-bold text-amber-700 dark:text-amber-300">
                    {controlCredits.toLocaleString()}
                  </span>
                </Button>
              </div>
            </div>

            {/* Live Current Evolving Submersible Showcase */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl border border-sky-200/90 bg-white/82 p-5 text-slate-900 shadow-2xl backdrop-blur-xl dark:border-cyan-400/25 dark:bg-slate-950/75 dark:text-slate-100">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-sky-800 dark:text-cyan-300">当前在役潜航器形态</span>
                  <span className="rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 font-mono text-[11px] font-bold text-emerald-700 dark:text-emerald-200">
                    {currentEvolution.code}
                  </span>
                </div>
                <div className="my-3.5 flex h-[146px] items-center justify-center rounded-2xl border border-sky-200/80 bg-[radial-gradient(circle_at_50%_45%,rgba(56,189,248,0.22),rgba(224,242,254,0.85))] dark:border-slate-800 dark:bg-[radial-gradient(circle_at_50%_45%,rgba(14,116,144,0.34),rgba(2,6,23,0.92))]">
                  <AuvAvatar
                    controlMode="AUTO"
                    controllerId={controllerId}
                    hardwareLevels={hardwareLevels}
                    animate={true}
                    className="!h-[112px] !w-[220px]"
                  />
                </div>
                <div className="text-base font-extrabold text-slate-900 dark:text-white">
                  {currentEvolution.name}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {currentEvolution.summary}
                </p>
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-200/90 pt-3 font-mono text-[11px] font-semibold text-slate-600 dark:border-slate-800 dark:text-slate-400">
                  <span>推力 Lv{hardwareLevels.actuator}</span>
                  <span>传感 Lv{hardwareLevels.sensor}</span>
                  <span>航电 Lv{hardwareLevels.avionics}</span>
                  <span className="text-amber-600 dark:text-amber-300">
                    {controlCredits.toLocaleString()} 积分
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Seamless Feature Strip */}
          <div className="relative z-10 grid w-full grid-cols-1 gap-3 border-t border-sky-900/10 bg-white/75 px-6 py-4 backdrop-blur-md dark:border-white/10 dark:bg-slate-950/75 sm:grid-cols-3 sm:px-10 lg:px-14 xl:px-20">
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-amber-500/15 p-2 text-amber-600 dark:text-amber-400">
                <Gamepad2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">手动舵控体验</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  直控垂直推力，在珊瑚礁与热液裂谷间直观感受惯性、纯延时与反向初动。
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-sky-500/15 p-2 text-sky-600 dark:text-cyan-400">
                <Settings2 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">全栈闭环整定</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  解锁 P/PI/PD/PID、Lead-Lag、测速反馈、前馈与史密斯预估，升级直显外型进化。
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="rounded-xl bg-emerald-500/15 p-2 text-emerald-600 dark:text-emerald-400">
                <Layers className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">全息残影与物理诊断</h3>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  与个人历史最佳真实涂装残影同屏竞速，触壁即时生成物理归因与一键调参重飞。
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View 1: Full-Viewport Interactive Sea-Chart Campaign Map */}
      {currentView === 'LEVEL_SELECT' && (
        <SeaChartLevelSelector
          levels={levelsWithUnlock}
          selectedLevelId={selectedLevelId}
          leaderboardData={leaderboardData}
          tierProgress={profile.tierProgress}
          personalBestScores={profile.personalBestScores}
          onSelectLevel={(id) => {
            setSelectedLevelId(id);
            setCurrentTier('bronze');
          }}
          onConfirmLevel={(levelIdOverride) => {
            if (levelIdOverride) setSelectedLevelId(levelIdOverride);
            setGameState('IDLE');
            setCurrentView('MODE_SELECT');
          }}
          isLoadingLeaderboard={isLoadingLeaderboard}
          controlCredits={controlCredits}
          hardwareLevels={hardwareLevels}
          legacyMigrationNotice={profile.legacyMigrationNotice}
          onOpenShop={() => {
            profile.setShopError(null);
            setShopOpen(true);
          }}
          onBackToIntro={showEducation ? () => setCurrentView('INTRO') : undefined}
        />
      )}

      {/* View 2: Full-Page Tactical Mission Briefing & Loadout Deck */}
      {currentView === 'MODE_SELECT' && (
        <MissionBriefingView
          level={selectedLevel}
          tierProgress={profile.tierProgress}
          clearedTiers={profile.personalBestScores[selectedLevel.id]?.tiers}
          isArenaAssigned={isArenaAssignedSession}
          onBackToSeaChart={() => setCurrentView('LEVEL_SELECT')}
          onStartMission={() => startMission()}
          onOpenShop={
            !isArenaAssignedSession
              ? () => {
                  profile.setShopError(null);
                  setShopOpen(true);
                }
              : undefined
          }
          onOpenGlobalAI={ai ? () => ai.openSidebar() : undefined}
          aiLoading={currentAiStatus.loadingContext === 'config'}
          aiError={currentAiStatus.configError}
          aiContent={currentAiHistory?.content ?? null}
          aiUpdatedAt={currentAiHistory?.updatedAt ?? null}
          aiRecommendedParams={currentAiHistory?.recommendedParams ?? null}
          onRequestAiAdvice={() => void requestAiAdvice('config')}
          onApplyRecommendedParams={(params) => applyRecommendedParams(params)}
          aiAssistCost={AI_ASSIST_COST}
        />
      )}

      {/* View 3: Full-Viewport Immersive Stage (+ Native Browser Fullscreen) */}
      {currentView === 'GAME' && (
        <div
          ref={stageFullscreenRef}
          className="fixed inset-0 z-40 flex h-dvh w-screen flex-col overflow-hidden bg-slate-950 text-foreground"
          data-odyssey-view="fullscreen-stage"
          data-odyssey-native-fullscreen={isFullscreen ? 'true' : 'false'}
        >
          <StageViewportView
            level={selectedLevel}
            isArenaAssigned={isArenaAssignedSession}
            readCommand={keyboard.readCommand}
            onTouchCommand={keyboard.setTouchCommand}
            audioCallbacks={{
              onWallWarning: audio.playWallWarning,
              onDisturbance: audio.playDisturbance,
              onCrash: audio.playCrash,
              onVictory: audio.playVictory,
            }}
            isMuted={audio.isMuted}
            onToggleMute={audio.toggleMute}
            isFullscreen={isFullscreen}
            fullscreenSupported={fullscreenSupported}
            onToggleFullscreen={toggleNativeFullscreen}
            scopeCycleNonce={scopeCycleNonce}
            onStartOrResume={startOrResume}
            onTogglePause={togglePause}
            onInstantRestart={instantRestart}
            onToggleLiveTuning={() => {
              if (isArenaAssignedSession) return;
              setLiveTuningOpen(!liveTuningOpen);
            }}
            onBack={() => {
              exitNativeFullscreen();
              setLiveTuningOpen(false);
              setGameState('IDLE');
              setCurrentView(isArenaAssignedSession ? 'MODE_SELECT' : 'LEVEL_SELECT');
            }}
            onOpenGlobalAI={ai ? () => ai.openSidebar() : undefined}
          />

          <LiveTuningDrawer
            open={!isArenaAssignedSession && liveTuningOpen && (gameState === 'IDLE' || gameState === 'RUNNING' || gameState === 'PAUSED')}
            onClose={() => setLiveTuningOpen(false)}
            isArenaAssigned={isArenaAssignedSession}
          />

          {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
            <ResultModal
              gameState={gameState}
              levelId={selectedLevelId}
              tier={effectiveTier}
              metrics={metrics}
              finalScore={finalScoreValue}
              tierBestScore={tierBestScore}
              previousTierBest={sync.previousTierBest}
              syncReward={sync.lastReward}
              syncState={sync.syncState}
              onRetrySync={sync.retrySync}
              showDetails={showDetails}
              onToggleDetails={toggleDetails}
              canAdvance={canAdvance}
              isArenaAssigned={isArenaAssignedSession}
              collisionDiagnosis={lastCollisionDiagnosis}
              onInstantRestart={instantRestart}
              onApplyDiagnosisAndRestart={handleApplyDiagnosisAndRestart}
              onAdvanceNextLevel={() => {
                if (!nextLevel) return;
                exitNativeFullscreen();
                setSelectedLevelId(nextLevel.id);
                setCurrentTier('bronze');
                setGameState('IDLE');
                setCurrentView('MODE_SELECT');
              }}
              onBackToMenu={() => {
                exitNativeFullscreen();
                setGameState('IDLE');
                setCurrentView(isArenaAssignedSession ? 'MODE_SELECT' : 'LEVEL_SELECT');
              }}
              onBackToConfig={() => {
                exitNativeFullscreen();
                setGameState('IDLE');
                setCurrentView('MODE_SELECT');
              }}
              aiLoading={currentAiStatus.loadingContext === 'result'}
              aiError={currentAiStatus.resultError}
              aiContent={currentAiHistory?.content ?? null}
              aiUpdatedAt={currentAiHistory?.updatedAt ?? null}
              aiRecommendedParams={currentAiHistory?.recommendedParams ?? null}
              controlCredits={controlCredits}
              aiAssistCost={AI_ASSIST_COST}
              onRequestAiAdvice={() => void requestAiAdvice('result')}
              onApplyRecommendedAndRestart={(params) => {
                applyRecommendedParams(params);
                instantRestart();
              }}
            />
          )}
        </div>
      )}

      {/* Proactive Legacy Upgrade Refund Notice Dialog */}
      {profile.legacyMigrationNotice && !profile.legacyMigrationNotice.acknowledged && profile.legacyMigrationNotice.refundedCredits > 0 && !shopOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="装备升级重置与积分全额返还公告"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-emerald-500/40 bg-card p-6 text-foreground shadow-2xl">
            <h2 className="text-xl font-bold text-foreground">控制奥德赛装备升级重置与积分全额返还</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              您原有的关卡进度与已解锁控制器已 100% 保留。历史投入旧版控制器升级的全部积分已按原价全额退还至您的账户余额：
            </p>
            <div className="my-4 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-center">
              <div className="text-xs text-muted-foreground">本次全额返还积分</div>
              <div className="mt-1 font-mono text-3xl font-black text-emerald-600 dark:text-emerald-400">
                +{profile.legacyMigrationNotice.refundedCredits.toLocaleString()}
              </div>
              {Object.keys(profile.legacyMigrationNotice.breakdown).length > 0 && (
                <div className="mt-2 flex flex-wrap justify-center gap-1.5 text-[11px] text-muted-foreground">
                  {Object.entries(profile.legacyMigrationNotice.breakdown).map(([key, amount]) => (
                    <span key={key} className="rounded bg-background/80 px-2 py-0.5 font-mono">
                      {key}: +{Number(amount).toLocaleString()}
                    </span>
                  ))}
                </div>
              )}
            </div>
            {profile.noticeAckError && (
              <div className="mb-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-700 dark:text-rose-200">
                {profile.noticeAckError}
              </div>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={profile.isMutating}
                onClick={async () => {
                  const ok = await profile.handleAcknowledgeLegacyNotice();
                  if (ok) {
                    profile.setShopError(null);
                    setShopOpen(true);
                  }
                }}
              >
                确认并前往装备库
              </Button>
              <Button
                type="button"
                disabled={profile.isMutating}
                onClick={() => void profile.handleAcknowledgeLegacyNotice()}
              >
                {profile.isMutating ? '确认中…' : '我知道了'}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Shop & Hardware Upgrade Dialog */}
      <ShopDialog
        open={shopOpen}
        onOpenChange={(open) => {
          setShopOpen(open);
          if (!open) profile.setShopError(null);
        }}
        controlCredits={controlCredits}
        unlockedStructures={unlockedStructures}
        hardwareLevels={hardwareLevels}
        legacyMigrationNotice={profile.legacyMigrationNotice}
        shopError={profile.shopError}
        isMutating={profile.isMutating}
        onPurchaseStructure={(id) => void profile.handlePurchaseStructure(id)}
        onUpgradeHardware={(dim) => void profile.handleUpgradeHardware(dim)}
        onAcknowledgeLegacyNotice={() => void profile.handleAcknowledgeLegacyNotice()}
      />
    </div>
  );
};
