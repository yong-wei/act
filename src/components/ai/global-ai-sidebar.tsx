/**
 * 全局AI助手侧边栏
 *
 * 右侧边栏悬浮面板，集成Vercel AI SDK的useChat
 * 根据页面上下文动态构建系统提示词和可用工具
 */

'use client';

import { useChat } from '@/hooks/useLegacyChat';
import { useRef, useEffect, useState, useCallback, useMemo } from 'react';
import {
  Check,
  History,
  Loader2,
  Maximize2,
  MessageSquare,
  Minimize2,
  Pencil,
  Pin,
  Plus,
  Search,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { KonlingAvatar } from './konling-avatar';
import {
  KonlingChatMessageList,
  konlingPromptInputClassName,
  type KonlingStructuredActionRequest,
  type KonlingStructuredActionResult,
} from './konling-chat-renderer';
import { useAIThemeStyles, TRANSITION_CLASSES } from '@/lib/ai-theme-styles';
import { useGlobalAI } from '@/components/providers/global-ai-provider';
import { Button } from '@/components/ui/button';
import { KONLING_BRAND, getQuickQuestions } from '@/lib/ai-branding';
import {
  useKonlingConversationLibrary,
  visibleKonlingMessages,
} from '@/hooks/useKonlingConversationLibrary';
import { resolveRegisteredAIContextFromPath } from '@/lib/ai-context-resolver';
import { shouldStartTextbookCoachConversation } from '@/lib/textbook-resource-coach/session-switch';
import { platformLayerStyle } from '@/components/platform/platform-layers';
import { useOptionalPageFloatingControls } from '@/components/shared/page-floating-controls';
import { KonlingContinuityCard } from './konling-continuity-card';
import { KonlingChatFailureActions } from './konling-chat-failure-actions';
import { normalizeKonlingChatFailure } from '@/lib/konling-chat-failure';
import type { KonlingContinuitySnapshot } from '@/lib/konling-learning-continuity';

const FOCUSABLE_SELECTOR = 'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';
const MOBILE_HISTORY_QUERY = '(max-width: 767px)';
const presentedContinuitySnapshotIds = new Set<string>();
const handledPathSelectionKeys = new Set<string>();
const inflightPathSelectionKeys = new Set<string>();
const handledPathGenerationKeys = new Set<string>();

function getFocusableElements(container: HTMLElement) {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR))
    .filter((item) => !item.hasAttribute('disabled') && !item.closest('[inert]') && item.offsetParent !== null);
}

function recordValue(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.length > 0 ? value : null;
}

function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(query);
    const updateMatches = () => setMatches(mediaQuery.matches);
    updateMatches();
    mediaQuery.addEventListener('change', updateMatches);
    return () => mediaQuery.removeEventListener('change', updateMatches);
  }, [query]);

  return matches;
}

export function GlobalAISidebar() {
  const styles = useAIThemeStyles();
  const panelRef = useRef<HTMLDivElement>(null);
  const maximizeControlRef = useRef<HTMLButtonElement>(null);
  const historyControlRef = useRef<HTMLButtonElement>(null);
  const librarySearchRef = useRef<HTMLInputElement>(null);
  const openerElementRef = useRef<HTMLElement | null>(null);
  const wasOpenRef = useRef(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const [mounted, setMounted] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [knowledgeInspectorAvoidanceActive, setKnowledgeInspectorAvoidanceActive] = useState(false);
  const [actionStatus, setActionStatus] = useState('控灵侧栏已就绪。');
  const [agentSessionId, setAgentSessionId] = useState<string | null>(null);
  const [smartPrepContext, setSmartPrepContext] = useState<Record<string, string> | null>(null);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [editingConversationId, setEditingConversationId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [continuitySnapshot, setContinuitySnapshot] = useState<KonlingContinuitySnapshot | null>(null);
  const floatingControls = useOptionalPageFloatingControls();
  const isNarrowViewport = useMediaQuery(MOBILE_HISTORY_QUERY);
  const isMobileHistoryDrawerOpen = isMaximized && isNarrowViewport && libraryOpen;

  const {
    pageContext,
    enabled,
    isOpen,
    closeSidebar,
    tools,
    systemPromptExtension,
    assistantEntryPoint,
    knowledgeWorkspaceHint,
    quickQuestions,
    clearUnread,
    pathname,
    isAuthenticated,
    pendingAssistantRequest,
    completeAssistantRequest,
    failAssistantRequest,
    setStreamingOrComposing,
    pendingKonlingConversationId,
    clearPendingKonlingConversation,
    simulationAnomalyContext,
    clearSimulationAnomalyContext,
    notifyAiTurnCompleted,
  } = useGlobalAI();

  useEffect(() => {
    setMounted(true);
  }, []);

  // 构建请求体
  const effectiveServerContext = smartPrepContext ?? assistantEntryPoint?.serverContext;
  const requestedAssistantBinding = useMemo(() => assistantEntryPoint ? {
    teachingAssistantModeId: assistantEntryPoint.mode,
    modeClientContextHints: effectiveServerContext ?? {},
  } : null, [assistantEntryPoint, effectiveServerContext]);
  const conversationPageId = useMemo(() => {
    const registeredRoute = resolveRegisteredAIContextFromPath(pathname);
    return registeredRoute?.courseId === pageContext?.courseId
      ? pathname
      : pageContext?.stepId || pageContext?.courseId;
  }, [pageContext?.courseId, pageContext?.stepId, pathname]);
  const isResourceCoachEntry = assistantEntryPoint?.mode === 'resource-coach';
  const isPathAdvisorEntry = assistantEntryPoint?.mode === 'path-advisor'
    || pageContext?.stepId === 'adaptive-path-center';
  const isGuestPreview = isAuthenticated === false;
  const {
    conversations,
    activeConversationId,
    activeConversation,
    activeAssistantBinding,
    search,
    setSearch,
    isLoading: isConversationLoading,
    isMutating: isConversationMutating,
    hasHydratedList,
    error: conversationError,
    refreshConversations,
    refreshActiveConversation,
    createConversation,
    ensureConversation,
    selectConversation,
    enterBlankConversation,
    renameConversation,
    setConversationPinned,
    deleteConversation,
  } = useKonlingConversationLibrary({
    enabled: mounted && enabled && !isGuestPreview,
    courseId: pageContext?.courseId,
    pageId: conversationPageId,
    pageContext: pageContext ?? undefined,
    classId: effectiveServerContext?.classId,
    resourceId: effectiveServerContext?.resourceId,
    pathNodeId: effectiveServerContext?.pathNodeId,
    assistantBinding: requestedAssistantBinding,
    autoSelectFirstConversation: !isResourceCoachEntry && !isPathAdvisorEntry,
  });
  const agentSessionStorageKey = useMemo(() => {
    if (assistantEntryPoint?.mode !== 'prep-coauthor') return null;
    return `konling:agent-session:smart-prep:${effectiveServerContext?.smartTaskId ?? 'bootstrap'}`;
  }, [assistantEntryPoint?.mode, effectiveServerContext?.smartTaskId]);

  useEffect(() => {
    setSmartPrepContext(null);
  }, [assistantEntryPoint]);

  useEffect(() => {
    if (!agentSessionStorageKey) {
      setAgentSessionId(null);
      return;
    }
    setAgentSessionId(window.localStorage.getItem(agentSessionStorageKey));
  }, [agentSessionStorageKey]);

  useEffect(() => {
    const handleConfirmed = (event: Event) => {
      const detail = (event as CustomEvent<{ taskId?: string; taskRevision?: number }>).detail;
      if (!detail?.taskId) return;
      const nextContext = { smartTaskId: detail.taskId, smartTaskRevision: String(detail.taskRevision ?? 1) };
      setSmartPrepContext(nextContext);
    };
    window.addEventListener('konling:smart-task-confirmed', handleConfirmed);
    return () => window.removeEventListener('konling:smart-task-confirmed', handleConfirmed);
  }, []);

  const handleChatResponse = useCallback((response: Response) => {
    const nextAgentSessionId = response.headers.get('X-Konling-Agent-Session-Id');
    if (!nextAgentSessionId) return;
    setAgentSessionId(nextAgentSessionId);
    if (agentSessionStorageKey) window.localStorage.setItem(agentSessionStorageKey, nextAgentSessionId);
  }, [agentSessionStorageKey]);

  async function handleStructuredAction(
    action: KonlingStructuredActionRequest,
  ): Promise<KonlingStructuredActionResult> {
    if (action.action === 'refresh') {
      try {
        await refreshActiveConversation();
        if (action.taskId) {
          window.dispatchEvent(new CustomEvent('konling:smart-task-refresh-requested', {
            detail: { taskId: action.taskId },
          }));
        }
        setActionStatus('已刷新任务和会话状态。');
        return { state: 'failed', message: '已刷新任务和会话状态。' };
      } catch {
        setActionStatus('刷新失败，请重新打开备课任务。');
        return { state: 'failed', message: '刷新失败，请重新打开备课任务。' };
      }
    }
    if (action.action === 'regenerate') {
      await append({
        role: 'user',
        content: '请基于当前最新备课任务状态重新生成一条可确认的建议。',
      });
      setActionStatus('正在重新生成建议。');
      return { state: 'failed', message: '正在重新生成建议。' };
    }
    const url = action.action === 'ignore'
      ? `/api/teacher/smart-lesson-tasks/konling-suggestions/${encodeURIComponent(action.suggestionId)}/ignore`
      : action.operation === 'bootstrap'
        ? `/api/teacher/smart-lesson-tasks/konling-suggestions/${encodeURIComponent(action.suggestionId)}/confirm`
        : `/api/teacher/smart-lesson-tasks/${encodeURIComponent(action.taskId ?? '')}/konling-suggestions/${encodeURIComponent(action.suggestionId)}/confirm`;
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({}),
    });
    const payload = await response.json();
    const conversationRefreshed = await refreshActiveConversation().then(() => true).catch(() => false);
    if (response.ok && action.action === 'ignore') {
      setActionStatus('已忽略控灵建议。');
      return { state: 'ignored', message: '已忽略此建议。' };
    }
    if (response.ok && payload.task?.id) {
      const detail = {
        taskId: payload.task.id,
        taskRevision: payload.task.revision,
        affectedStageId: payload.affectedStageId ?? 'topic-goals',
        task: payload.task,
      };
      if (agentSessionId) {
        window.localStorage.setItem(`konling:agent-session:smart-prep:${payload.task.id}`, agentSessionId);
      }
      window.dispatchEvent(new CustomEvent('konling:smart-task-confirmed', { detail }));
      const message = conversationRefreshed
        ? action.operation === 'bootstrap' ? '已创建备课任务。' : '建议已应用到备课任务。'
        : '建议已应用；会话刷新失败，可使用“刷新任务”恢复显示。';
      setActionStatus(message);
      return { state: 'applied', message, refreshRecovery: !conversationRefreshed };
    }
    const code = typeof payload?.error?.code === 'string' ? payload.error.code : '';
    const conflict = response.status === 409 || code.includes('conflict') || code.includes('revision');
    const message = conflict
      ? '任务已发生变化，此建议无法继续应用。'
      : '操作未完成，请刷新任务或重新生成建议。';
    setActionStatus(message);
    return { state: conflict ? 'conflict' : 'failed', message };
  }

  const sendAssistantBinding = requestedAssistantBinding?.teachingAssistantModeId === 'path-advisor'
    || requestedAssistantBinding?.modeClientContextHints?.resourceKind === 'structured-textbook-unit'
    ? requestedAssistantBinding
    : activeAssistantBinding;
  const anomalyGuardrailExtension = useMemo(() => {
    if (!simulationAnomalyContext) return '';
    return [
      '',
      '【仿真异常拐点启发模式 · 苏格拉底防代写护栏】',
      `当前对象与异常点：${simulationAnomalyContext.title}（第 ${simulationAnomalyContext.stepSeq} 步 · t=${simulationAnomalyContext.timeS.toFixed(1)}s）`,
      `物理现场快照：${simulationAnomalyContext.snapshotSummary}`,
      '严格约束：',
      '1. 采用苏格拉底式反问和分步物理机理拆解（惯性滞后、执行器限幅饱和、波频扰动、推力分配或水动力非线性）。',
      '2. 严禁代写实验步骤结论、严禁直接输出标准整定参数或可直接提交的结论文本。',
      '3. 先给出 1 条机理排查线索，再向学生提出 1~2 个可验证问题。',
    ].join('\n');
  }, [simulationAnomalyContext]);

  const effectiveSystemPromptExtension = useMemo(() => {
    const joined = `${systemPromptExtension ?? ''}${anomalyGuardrailExtension}`.trim();
    return joined || undefined;
  }, [systemPromptExtension, anomalyGuardrailExtension]);

  const chatBody = useMemo(() => ({
    pageContext,
    conversationId: activeConversationId ?? undefined,
    courseId: pageContext?.courseId,
    pageId: conversationPageId,
    resourceId: sendAssistantBinding?.modeClientContextHints.resourceId,
    pathNodeId: sendAssistantBinding?.modeClientContextHints.pathNodeId,
    tools, // 传递可用工具列表，让后端过滤
    systemPromptExtension: effectiveSystemPromptExtension,
    teachingAssistantModeId: sendAssistantBinding?.teachingAssistantModeId,
    agentSessionId: agentSessionId ?? undefined,
    modeClientContextHints: sendAssistantBinding?.modeClientContextHints,
    knowledgeWorkspaceHint: knowledgeWorkspaceHint ?? sendAssistantBinding?.modeClientContextHints,
  }), [pageContext, activeConversationId, conversationPageId, tools, effectiveSystemPromptExtension, sendAssistantBinding, knowledgeWorkspaceHint, agentSessionId]);

  const {
    messages,
    input,
    handleInputChange,
    handleSubmit,
    isLoading,
    error,
    reload,
    stop,
    append,
    setMessages,
  } = useChat({
    api: '/api/ai/chat',
    body: chatBody,
    onError: (err) => {
      console.error('Global AI chat error:', err);
    },
    onFinish: () => {
      void Promise.all([
        refreshConversations(),
        refreshActiveConversation(),
      ]).catch(() => undefined);
      notifyAiTurnCompleted();
      if (sendAssistantBinding?.teachingAssistantModeId === 'path-advisor') {
        window.dispatchEvent(new CustomEvent('konling:adaptive-path-updated', {
          detail: {
            mode: sendAssistantBinding.teachingAssistantModeId,
            courseId: pageContext?.courseId ?? null,
            pageId: pageContext?.stepId ?? null,
          },
        }));
      }
    },
    onResponse: handleChatResponse,
  });

  const chatFailure = error ? normalizeKonlingChatFailure(error) : null;

  // 陪伴气泡抑制信号：侧栏流式生成或用户输入期间回写 Provider，气泡不弹出/收起。
  const isComposingText = input.trim().length > 0;
  useEffect(() => {
    setStreamingOrComposing(isLoading || isComposingText);
  }, [isLoading, isComposingText, setStreamingOrComposing]);

  // 陪伴气泡点击后的会话定位：定位请求不依赖当前列表过滤，直接按 ID 拉取会话；
  // 列表并行刷新一次，让新建的陪伴会话出现在历史列表中。
  useEffect(() => {
    if (!pendingKonlingConversationId || !mounted || !enabled) return;
    const targetId = pendingKonlingConversationId;
    clearPendingKonlingConversation();
    void refreshConversations().catch(() => undefined);
    selectConversation(targetId);
  }, [pendingKonlingConversationId, mounted, enabled, clearPendingKonlingConversation, refreshConversations, selectConversation]);

  // 资源辅导入口：会话库水合完成后，按服务端验证的完整资源身份恢复精确匹配会话；
  // 无匹配时保持未落库空白态，首个问题提交时才创建并绑定会话。
  // 解析得出 matched/blank 前（或版本不可用、解析失败时）不得创建或提交会话。
  const [coachResolution, setCoachResolution] = useState<{
    key: string;
    state: 'loading' | 'matched' | 'blank' | 'unavailable' | 'superseded';
  } | null>(null);
  const textbookCoachResolveKeyRef = useRef<string | null>(null);
  // 匹配代次：用户手动选择或新建会话会使在途解析失效，过期结果不得覆盖更新的选择
  const textbookCoachGenerationRef = useRef(0);
  const coachResolveKey = useMemo(() => {
    if (assistantEntryPoint?.mode !== 'resource-coach' || !requestedAssistantBinding) return null;
    const hints = requestedAssistantBinding.modeClientContextHints;
    return [
      String(hints.unitId ?? ''),
      String(hints.sourceRevision ?? ''),
      String(hints.contentHash ?? ''),
      String(hints.anchorId ?? ''),
    ].join('\u001f');
  }, [assistantEntryPoint?.mode, requestedAssistantBinding]);
  useEffect(() => {
    if (!requestedAssistantBinding || assistantEntryPoint?.mode !== 'resource-coach') return;
    // 启用会话库的页面必须先完成列表水合；未启用的页面以服务端匹配查询为唯一真源
    if (enabled && !hasHydratedList) return;
    if (!shouldStartTextbookCoachConversation(assistantEntryPoint, activeAssistantBinding)) return;
    if (!coachResolveKey) return;
    const resolveKey = coachResolveKey;
    const hints = requestedAssistantBinding.modeClientContextHints;
    if (textbookCoachResolveKeyRef.current === resolveKey) return;
    textbookCoachResolveKeyRef.current = resolveKey;
    const resolveGeneration = textbookCoachGenerationRef.current + 1;
    textbookCoachGenerationRef.current = resolveGeneration;
    setCoachResolution({ key: resolveKey, state: 'loading' });
    const controller = new AbortController();
    const params = new URLSearchParams();
    for (const key of ['resourceKind', 'resourceId', 'bookId', 'edition', 'sourceRevision', 'unitId', 'contentHash', 'anchorId']) {
      const value = hints[key];
      if (typeof value === 'string' && value) params.set(key, value);
    }
    void fetch(`/api/ai/sessions/resource-coach-match?${params.toString()}`, {
      signal: controller.signal,
      cache: 'no-store',
    })
      .then(async (response) => {
        if (!response.ok) throw new Error('resource-coach match failed');
        return response.json() as Promise<{
          status: 'matched' | 'blank' | 'unavailable';
          conversation?: { id: string };
          reason?: string;
        }>;
      })
      .then((result) => {
        // 页面身份、解析键已变化或用户已手动选择时丢弃过期结果
        if (textbookCoachResolveKeyRef.current !== resolveKey) return;
        if (textbookCoachGenerationRef.current !== resolveGeneration) return;
        if (result.status === 'matched' && result.conversation?.id) {
          setCoachResolution({ key: resolveKey, state: 'matched' });
          selectConversation(result.conversation.id);
          return;
        }
        setCoachResolution({
          key: resolveKey,
          state: result.status === 'unavailable' ? 'unavailable' : 'blank',
        });
        enterBlankConversation();
        setMessages([]);
        if (result.status === 'unavailable') {
          setActionStatus('该教材版本已不可用，无法恢复原有辅导对话。');
        }
      })
      .catch((cause) => {
        if ((cause as Error | null)?.name === 'AbortError') return;
        // 解析失败保持显式不可用：允许身份变化后重试，但不得在结论未知时创建会话
        textbookCoachResolveKeyRef.current = null;
        setActionStatus('历史对话恢复失败，请稍后重试。');
      });
    return () => controller.abort();
  }, [
    activeAssistantBinding,
    assistantEntryPoint,
    coachResolveKey,
    enabled,
    enterBlankConversation,
    hasHydratedList,
    requestedAssistantBinding,
    selectConversation,
    setMessages,
  ]);

  // 首问提交门禁：仅当当前身份的解析结论为 blank（确认无匹配）或 matched 已完成恢复时才放行
  const coachSubmissionBlocked = Boolean(
    coachResolveKey
    && shouldStartTextbookCoachConversation(assistantEntryPoint, activeAssistantBinding)
    && (
      coachResolution?.key !== coachResolveKey
      || coachResolution.state === 'loading'
      || coachResolution.state === 'unavailable'
    ),
  );
  // 用户手动选择或新建会话：使在途解析失效，并解除首问门禁
  const supersedeCoachResolution = useCallback(() => {
    textbookCoachGenerationRef.current += 1;
    setCoachResolution((current) => current?.state === 'loading'
      ? { key: current.key, state: 'superseded' }
      : current);
  }, []);

  useEffect(() => {
    if (activeAssistantBinding?.teachingAssistantModeId !== 'path-advisor') return;
    for (const message of messages) {
      for (const invocation of message.toolInvocations ?? []) {
        if (
          (invocation.toolName !== 'generate_learning_path' && invocation.toolName !== 'revise_learning_path_options')
          || invocation.state !== 'result'
        ) continue;
        const result = recordValue(invocation.result);
        if (stringValue(result.generationStatus) !== 'persisted') continue;
        const batchId = stringValue(recordValue(result.candidateBatch).id);
        const pathId = stringValue(result.pathId);
        if (!batchId) continue;
        const key = `${message.id}:${invocation.toolName}:${batchId}`;
        if (handledPathGenerationKeys.has(key)) continue;
        handledPathGenerationKeys.add(key);
        setIsMaximized(false);
        window.dispatchEvent(new CustomEvent('konling:adaptive-path-updated', {
          detail: {
            mode: 'path-advisor',
            batchId,
            pathId,
            source: 'path-generation',
          },
        }));
        setActionStatus('学习路径已生成，请在路径页比较方案。');
      }
    }
  }, [activeAssistantBinding?.teachingAssistantModeId, messages]);

  useEffect(() => {
    if (activeAssistantBinding?.teachingAssistantModeId !== 'path-advisor') return;
    for (const message of messages) {
      for (const invocation of message.toolInvocations ?? []) {
        if (invocation.toolName !== 'select_learning_path' || invocation.state !== 'result') continue;
        const result = recordValue(invocation.result);
        if (result.status !== 'pending_commit') continue;
        const pathId = stringValue(result.pathId);
        const batchId = stringValue(result.batchId);
        const candidateId = stringValue(result.candidateId);
        const selectedOptionId = stringValue(result.selectedOptionId);
        const selectedStyleId = stringValue(result.selectedStyleId);
        const idempotencyKey = stringValue(result.idempotencyKey);
        const toolRunId = stringValue(result.toolRunId);
        if (!pathId || !batchId || !candidateId || !selectedOptionId || !selectedStyleId || !idempotencyKey || !toolRunId) continue;
        const key = `${message.id}:${batchId}:${candidateId}:${idempotencyKey}`;
        if (handledPathSelectionKeys.has(key) || inflightPathSelectionKeys.has(key)) continue;
        inflightPathSelectionKeys.add(key);
        void fetch(`/api/learning-paths/${encodeURIComponent(pathId)}/choices`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            action: 'selection',
            batchId,
            candidateId,
            selectedOptionId,
            selectedStyleId,
            idempotencyKey,
            toolRunId,
          }),
        }).then(async (response) => {
          if (!response.ok) throw new Error('路径选择同步失败');
          handledPathSelectionKeys.add(key);
          window.dispatchEvent(new CustomEvent('konling:adaptive-path-updated', {
            detail: { mode: 'path-advisor', batchId, candidateId, pathId, source: 'candidate-selection' },
          }));
          setActionStatus('路径选择已同步，等待你开始学习。');
        }).catch(() => {
          handledPathSelectionKeys.delete(key);
          setActionStatus('路径选择未能同步，请重试。');
        }).finally(() => {
          inflightPathSelectionKeys.delete(key);
        });
      }
    }
  }, [activeAssistantBinding?.teachingAssistantModeId, messages]);

  useEffect(() => {
    if (assistantEntryPoint?.mode !== 'path-advisor') return;
    const handlePathGenerationStatus = (event: Event) => {
      const detail = (event as CustomEvent<{
        message?: unknown;
        requestId?: unknown;
        status?: unknown;
      }>).detail;
      if (
        !detail ||
        typeof detail.message !== 'string' ||
        detail.message.length === 0 ||
        typeof detail.requestId !== 'string' ||
        typeof detail.status !== 'string'
      ) return;
      const statusMessage = detail.message;
      const messageId = `path-generation:${detail.requestId}:${detail.status}`;
      setMessages((current) => {
        const existingMessage = current.find((message) => message.id === messageId);
        if (existingMessage) {
          return current.map((message) => message.id === messageId
            ? {
                ...message,
                content: statusMessage,
                parts: [{ type: 'text', text: statusMessage }],
              }
            : message);
        }
        return [...current, {
            id: messageId,
            role: 'assistant',
            content: statusMessage,
            parts: [{ type: 'text', text: statusMessage }],
          }];
      });
    };
    window.addEventListener('konling:path-generation-status', handlePathGenerationStatus);
    return () => window.removeEventListener('konling:path-generation-status', handlePathGenerationStatus);
  }, [assistantEntryPoint?.mode, setMessages]);

  const handledAssistantRequestIdRef = useRef<number | null>(null);
  useEffect(() => {
    if (!pendingAssistantRequest || handledAssistantRequestIdRef.current === pendingAssistantRequest.id) return;
    if (assistantEntryPoint !== pendingAssistantRequest.entryPoint) return;
    handledAssistantRequestIdRef.current = pendingAssistantRequest.id;

    void (async () => {
      try {
        const binding = {
          teachingAssistantModeId: pendingAssistantRequest.entryPoint.mode,
          modeClientContextHints: pendingAssistantRequest.entryPoint.serverContext,
        };
        const conversation = await createConversation(binding);
        setMessages([]);
        await append(
          { role: 'user', content: pendingAssistantRequest.message },
          {
            ...chatBody,
            conversationId: conversation.id,
            teachingAssistantModeId: pendingAssistantRequest.entryPoint.mode,
            modeClientContextHints: pendingAssistantRequest.entryPoint.serverContext,
          },
        );
        completeAssistantRequest(pendingAssistantRequest.id);
      } catch (cause) {
        failAssistantRequest(pendingAssistantRequest.id, cause);
      }
    })();
  }, [
    append,
    assistantEntryPoint,
    chatBody,
    completeAssistantRequest,
    createConversation,
    failAssistantRequest,
    pendingAssistantRequest,
    setMessages,
  ]);

  useEffect(() => {
    if (!activeConversation || activeConversation.id !== activeConversationId) return;
    setMessages(visibleKonlingMessages(activeConversation.messages));
  }, [activeConversation, activeConversationId, setMessages]);

  // 自动滚动到底部
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleRestore = useCallback(() => {
    setLibraryOpen(false);
    setIsMaximized(false);
    window.requestAnimationFrame(() => maximizeControlRef.current?.focus());
  }, []);

  const closeMobileHistoryDrawer = useCallback(() => {
    setLibraryOpen(false);
    window.requestAnimationFrame(() => historyControlRef.current?.focus());
  }, []);

  const handleClose = useCallback(() => {
    setLibraryOpen(false);
    setIsMaximized(false);
    closeSidebar();
  }, [closeSidebar]);

  useEffect(() => {
    if (isOpen) return;
    setIsMaximized(false);
    setLibraryOpen(false);
  }, [isOpen]);

  // ESC键按当前呈现层级关闭
  useEffect(() => {
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !isOpen) return;
      if (isMobileHistoryDrawerOpen) {
        closeMobileHistoryDrawer();
        return;
      }
      if (isMaximized) {
        handleRestore();
        return;
      }
      handleClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [closeMobileHistoryDrawer, handleClose, handleRestore, isMaximized, isMobileHistoryDrawerOpen, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const panel = panelRef.current;
    if (!panel) return;

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;
      const focusable = getFocusableElements(panel);
      if (focusable.length === 0) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!panel.contains(document.activeElement) || document.activeElement === panel) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
        return;
      }
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    };

    panel.addEventListener('keydown', handleTab);
    return () => panel.removeEventListener('keydown', handleTab);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      const activeElement = document.activeElement;
      if (activeElement instanceof HTMLElement && activeElement !== document.body) {
        openerElementRef.current = activeElement;
      }
      wasOpenRef.current = true;
      const focusPanel = () => {
        const panel = panelRef.current;
        if (!panel) return;
        if (panel.contains(document.activeElement)) return;
        getFocusableElements(panel)[0]?.focus() ?? panel.focus();
      };
      const focusFrame = window.requestAnimationFrame(focusPanel);
      const focusRetry = window.setTimeout(focusPanel, 120);
      return () => {
        window.cancelAnimationFrame(focusFrame);
        window.clearTimeout(focusRetry);
      };
    }

    if (!wasOpenRef.current) return;
    wasOpenRef.current = false;
    window.requestAnimationFrame(() => {
      const opener = openerElementRef.current;
      if (opener?.isConnected && opener.offsetParent !== null) {
        opener.focus();
        return;
      }
      document.querySelector<HTMLElement>('[data-platform-floating-dock] button[data-platform-floating-dock-trigger-label]')?.focus();
    });
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || isMaximized) {
      setKnowledgeInspectorAvoidanceActive(false);
      return;
    }

    const updateAvoidance = () => {
      const hasDesktopInspector = window.matchMedia('(min-width: 1024px)').matches
        && Boolean(document.querySelector('[data-knowledge-inspector="floating-right-edge"]'));
      setKnowledgeInspectorAvoidanceActive(hasDesktopInspector);
    };

    updateAvoidance();
    window.addEventListener('resize', updateAvoidance);
    const observer = new MutationObserver(updateAvoidance);
    observer.observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ['data-knowledge-inspector'],
    });

    return () => {
      window.removeEventListener('resize', updateAvoidance);
      observer.disconnect();
    };
  }, [isMaximized, isOpen]);

  useEffect(() => {
    if (!isOpen || !isMaximized || !floatingControls) return;
    return floatingControls.setWorkspaceDockSuppressed(true);
  }, [floatingControls, isMaximized, isOpen]);

  useEffect(() => {
    if (!isOpen || !isMobileHistoryDrawerOpen) return;
    const frame = window.requestAnimationFrame(() => librarySearchRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [isMobileHistoryDrawerOpen, isOpen]);

  // 处理快捷问题
  const handleQuickQuestion = useCallback(
    async (question: string) => {
      if (isLoading || isConversationLoading || isConversationMutating) return;
      if (isGuestPreview) {
        setActionStatus('当前为演示访客模式，登录后即可向控灵发送实时提问并保存对话记录。');
        return;
      }
      if (coachSubmissionBlocked) {
        setActionStatus(coachResolution?.state === 'unavailable'
          ? '该教材版本已不可用，无法继续辅导。'
          : '正在恢复该教材版本的历史对话，请稍候。');
        return;
      }
      try {
        const conversation = await ensureConversation();
        await append(
          { role: 'user', content: question },
          { ...chatBody, conversationId: conversation.id },
        );
        clearUnread();
      } catch (cause) {
        setActionStatus(cause instanceof Error ? cause.message : '无法发送控灵问题。');
      }
    },
    [append, chatBody, clearUnread, coachResolution, coachSubmissionBlocked, ensureConversation, isConversationLoading, isConversationMutating, isGuestPreview, isLoading]
  );

  useEffect(() => {
    if (!isOpen || isGuestPreview) {
      setContinuitySnapshot(null);
      return;
    }
    const controller = new AbortController();
    void fetch('/api/ai/konling-continuity', { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => response.ok ? response.json() as Promise<KonlingContinuitySnapshot> : null)
      .then((snapshot) => {
        if (!snapshot || presentedContinuitySnapshotIds.has(snapshot.snapshotId)) return;
        presentedContinuitySnapshotIds.add(snapshot.snapshotId);
        setContinuitySnapshot(snapshot);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [isGuestPreview, isOpen]);

  async function reExplainContinuity(snapshot: KonlingContinuitySnapshot) {
    const response = await fetch('/api/ai/konling-continuity', { cache: 'no-store' });
    if (!response.ok) {
      setActionStatus('当前学习状态无法重新确认。');
      setContinuitySnapshot(null);
      return;
    }
    const current = await response.json() as KonlingContinuitySnapshot;
    if (current.snapshotId !== snapshot.snapshotId || current.state !== snapshot.state) {
      setActionStatus('学习状态已更新，请重新打开控灵查看最新建议。');
      setContinuitySnapshot(null);
      return;
    }
    const prompt = current.state === 'unfinished_task' && current.unfinishedTask
      ? `请重新讲解任务：${current.unfinishedTask.title}`
      : current.state === 'recent_mistake' && current.recentMistake
        ? `请讲解知识点：${current.recentMistake.knowledgeLabel}`
        : null;
    setContinuitySnapshot(null);
    if (prompt) void handleQuickQuestion(prompt);
  }

  const handleConversationSubmit = useCallback(async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isLoading || isConversationLoading || isConversationMutating) return;
    if (isGuestPreview) {
      setActionStatus('当前为演示访客模式，登录后即可向控灵发送实时提问并保存对话记录。');
      return;
    }
    if (coachSubmissionBlocked) {
      setActionStatus(coachResolution?.state === 'unavailable'
        ? '该教材版本已不可用，无法继续辅导。'
        : '正在恢复该教材版本的历史对话，请稍候。');
      return;
    }
    try {
      const conversation = await ensureConversation();
      const binding = sendAssistantBinding ?? conversation.assistantBinding;
      await handleSubmit(undefined, {
        ...chatBody, conversationId: conversation.id,
        teachingAssistantModeId: binding?.teachingAssistantModeId,
        modeClientContextHints: binding?.modeClientContextHints,
      });
      clearUnread();
    } catch (cause) {
      setActionStatus(cause instanceof Error ? cause.message : '无法发送控灵问题。');
    }
  }, [chatBody, clearUnread, coachResolution, coachSubmissionBlocked, ensureConversation, handleSubmit, isConversationLoading, isConversationMutating, isGuestPreview, isLoading, sendAssistantBinding]);

  const handleNewConversation = useCallback(async () => {
    if (isGuestPreview) {
      setActionStatus('当前为演示访客模式，登录后即可新建并保存控灵对话。');
      return;
    }
    supersedeCoachResolution();
    try {
      await createConversation(assistantEntryPoint?.mode === 'path-advisor' ? requestedAssistantBinding : null);
      setMessages([]);
      setEditingConversationId(null);
      setActionStatus('已新建空白对话。');
    } catch (cause) {
      setActionStatus(cause instanceof Error ? cause.message : '新建控灵会话失败。');
    }
  }, [assistantEntryPoint?.mode, createConversation, isGuestPreview, requestedAssistantBinding, setMessages, supersedeCoachResolution]);

  const handleSelectConversation = useCallback((conversationId: string) => {
    if (isLoading) return;
    supersedeCoachResolution();
    selectConversation(conversationId);
    setMessages([]);
    setEditingConversationId(null);
    setLibraryOpen(false);
    setActionStatus('已恢复所选对话。');
  }, [isLoading, selectConversation, setMessages, supersedeCoachResolution]);

  const handleRenameConversation = useCallback(async (conversationId: string) => {
    try {
      await renameConversation(conversationId, editingTitle);
      setEditingConversationId(null);
      setEditingTitle('');
      setActionStatus('对话标题已更新。');
    } catch (cause) {
      setActionStatus(cause instanceof Error ? cause.message : '对话重命名失败。');
    }
  }, [editingTitle, renameConversation]);

  const handleToggleConversationPinned = useCallback(async (conversationId: string, pinned: boolean) => {
    try {
      await setConversationPinned(conversationId, pinned);
      setActionStatus(pinned ? '对话已置顶。' : '已取消对话置顶。');
    } catch (cause) {
      setActionStatus(cause instanceof Error ? cause.message : '更新对话置顶状态失败。');
    }
  }, [setConversationPinned]);

  const handleDeleteConversation = useCallback(async (conversationId: string) => {
    if (isLoading || !window.confirm('确认删除此对话？此操作无法撤销。')) return;
    try {
      const deletedActiveConversation = await deleteConversation(conversationId);
      if (deletedActiveConversation) {
        // 仅活动会话被删除才更新选择，此时同步作废在途匹配；
        // 删除无关历史会话不影响在途解析与首问门禁
        supersedeCoachResolution();
        await createConversation(null);
        setMessages([]);
        setLibraryOpen(false);
        setActionStatus('当前对话已删除，已进入新的空白对话。');
      } else {
        setActionStatus('对话已删除。');
      }
    } catch (cause) {
      setActionStatus(cause instanceof Error ? cause.message : '删除控灵会话失败。');
    }
  }, [createConversation, deleteConversation, isLoading, setMessages, supersedeCoachResolution]);

  // 构建欢迎消息
  const welcomeMessage = useMemo(() => {
    if (!pageContext) {
      return KONLING_BRAND.welcomeMessages.default;
    }

    const { pageType, topic, courseTitle } = pageContext;
    switch (pageType) {
      case 'theory':
        return `你好，我是${KONLING_BRAND.name}。今天我们将探索「${topic || courseTitle}」，有任何问题随时问我。`;
      case 'practice':
        return `你好，我是${KONLING_BRAND.name}。让我协助你完成「${topic || courseTitle}」，遇到困难可以向我求助。`;
      case 'workspace':
        return `你好，我是${KONLING_BRAND.name}。我正在${topic || courseTitle}页面，有什么可以帮助你的吗？`;
      case 'quiz':
        return KONLING_BRAND.welcomeMessages.quiz;
      case 'reflection':
        return KONLING_BRAND.welcomeMessages.reflection;
      default:
        return KONLING_BRAND.welcomeMessages.default;
    }
  }, [pageContext]);

  const knowledgeWorkspaceContext = useMemo(() => {
    if (!pageContext || (pageContext.courseId !== 'knowledge' && pageContext.stepId !== '/knowledge')) return null;
    const status = knowledgeWorkspaceHint?.status ?? 'no-selection';
    if (status === 'selected-node') {
      return {
        status,
        label: '已选知识节点',
        description: pageContext.topic ? `当前选中：${pageContext.topic}` : '当前选中的知识节点已进入控灵上下文。',
      };
    }
    if (status === 'degraded') {
      return {
        status,
        label: '节点未解析',
        description: '请求的知识节点暂不可用，控灵将仅使用当前筛选与视图状态。',
      };
    }
    return {
      status,
      label: '未选择节点',
      description: '控灵仅接收图谱筛选与视图状态。',
    };
  }, [knowledgeWorkspaceHint, pageContext]);

  if (!mounted) return null;

  return (
    <>
      {/* 遮罩层 - 仅在移动端显示 */}
      {isOpen && !isMaximized && (
        <div aria-label="关闭 AI 侧栏" tabIndex={0} role="button" onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); event.currentTarget.click(); } }}
          className="fixed inset-0 bg-black/20 backdrop-blur-sm animate-in fade-in duration-200 sm:hidden"
          style={platformLayerStyle('overlay')}
          onClick={handleClose}
        />
      )}

      {/* 侧边栏面板 */}
      <div
        ref={panelRef}
        tabIndex={-1}
        style={{
          ...platformLayerStyle(isMaximized ? 'konlingWorkspace' : 'konlingSide'),
          paddingTop: 'env(safe-area-inset-top)',
          paddingBottom: 'env(safe-area-inset-bottom)',
          ...(knowledgeInspectorAvoidanceActive ? {
            top: '7rem',
            right: 'calc(1.5rem + clamp(22.5rem, 30vw, 28.75rem))',
            height: 'calc(100vh - 8rem)',
          } : {}),
        }}
        className={`
          fixed flex min-h-0 flex-col overflow-hidden
          ${isMaximized
            ? 'inset-0 h-[100dvh] w-screen'
            : 'right-0 top-0 h-[100dvh] w-screen sm:w-[380px] lg:w-[420px]'
          }
          ${styles.container}
          ${TRANSITION_CLASSES.panel}
          motion-reduce:transition-none
          ${isOpen
            ? 'visible translate-x-0 opacity-100'
            : 'invisible translate-x-0 opacity-0 pointer-events-none'
          }
          shadow-2xl
        `}
        data-global-ai-sidebar={isOpen ? 'open' : 'closed'}
        data-konling-assistant-surface="global-sidebar"
        data-konling-presentation-mode={isMaximized ? 'maximized' : 'side'}
        data-platform-layer={isMaximized ? 'konlingWorkspace' : 'konlingSide'}
        data-konling-motion-policy="geometry motion-reduce"
        role={isOpen ? 'dialog' : undefined}
        aria-modal={isOpen ? 'true' : undefined}
        aria-hidden={isOpen ? undefined : 'true'}
        inert={!isOpen}
        aria-label="控灵全局 AI 侧栏"
        data-konling-inspector-avoidance={knowledgeInspectorAvoidanceActive ? 'active' : 'inactive'}
        data-knowledge-mobile-inspector-policy={
          !isMaximized && (pageContext?.courseId === 'knowledge' || pageContext?.stepId === '/knowledge')
            ? 'suspend'
            : undefined
        }
      >
        {/* 头部 */}
        <div className={`flex items-center justify-between border-b px-4 py-3 ${styles.header}`}>
          <div className="flex min-w-0 items-center gap-3">
            <KonlingAvatar size="md" showStatus status="online" />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className={`text-sm font-bold tracking-tight ${styles.text.primary}`}>
                  {KONLING_BRAND.name}
                </h3>
                <span className="rounded-full border border-sky-500/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-semibold text-sky-700 dark:border-sky-400/30 dark:bg-sky-400/15 dark:text-sky-300">
                  页面感知
                </span>
              </div>
              <p
                className={`mt-0.5 truncate text-xs font-medium ${styles.text.secondary}`}
                title={pageContext?.topic || KONLING_BRAND.subtitle}
              >
                {pageContext?.topic
                  ? `当前: ${pageContext.topic.slice(0, 18)}${pageContext.topic.length > 18 ? '...' : ''}`
                  : KONLING_BRAND.subtitle}
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <button
              ref={historyControlRef}
              type="button"
              onClick={() => setLibraryOpen((current) => !current)}
              aria-label="打开控灵会话库"
              aria-expanded={libraryOpen}
              className={`rounded-lg p-2 transition-colors ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 ${isMaximized ? 'md:hidden' : ''}`}
              title="会话库"
            >
              <History className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => void handleNewConversation()}
              aria-label="新建控灵对话"
              disabled={isLoading || isConversationMutating}
              className={`rounded-lg p-2 transition-colors ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 disabled:opacity-40`}
              title="新建对话"
            >
              <Plus className="h-4 w-4" />
            </button>
            <button
              ref={maximizeControlRef}
              type="button"
              onClick={() => {
                if (isMaximized) {
                  handleRestore();
                  return;
                }
                setLibraryOpen(false);
                setIsMaximized(true);
              }}
              aria-label={isMaximized ? '恢复控灵侧栏' : '最大化控灵工作区'}
              className={`rounded-lg p-2 transition-colors ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100`}
              title={isMaximized ? '恢复侧栏' : '最大化'}
              data-konling-presentation-control={isMaximized ? 'restore' : 'maximize'}
            >
              {isMaximized ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
            <button type="button"
              onClick={handleClose}
              aria-label="关闭 AI 侧栏"
              className={`rounded-lg p-2 transition-colors ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100`}
              title="关闭 (ESC)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div
          className={`relative flex min-h-0 flex-1 overflow-hidden ${isMaximized ? '' : 'flex-col'}`}
          data-konling-workspace-body
        >
        {isMobileHistoryDrawerOpen && (
          <button
            type="button"
            aria-label="关闭控灵会话库"
            className="absolute inset-0 z-10 bg-black/30 md:hidden"
            onClick={closeMobileHistoryDrawer}
          />
        )}
        {(libraryOpen || isMaximized) && (
          <section
            aria-label="控灵会话库"
            className={[
              `p-3 ${styles.border}`,
              isMaximized
                ? `absolute inset-y-0 left-0 z-20 flex w-[min(86vw,20rem)] shrink-0 flex-col border-r shadow-2xl md:static md:z-auto md:flex md:w-80 md:shadow-none ${styles.container}`
                : 'w-full border-b',
              isMaximized && !libraryOpen ? 'hidden md:flex' : '',
            ].join(' ')}
            data-konling-conversation-library
            data-konling-conversation-library-mode={isMaximized ? 'workspace-rail' : 'side-disclosure'}
            data-konling-mobile-history-drawer={isMobileHistoryDrawerOpen ? 'open' : 'closed'}
          >
            <div className="relative">
              <Search
                aria-hidden="true"
                className={`absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 ${styles.text.muted}`}
              />
              <input
                ref={librarySearchRef}
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                aria-label="搜索对话标题"
                placeholder="搜索对话标题"
                className={`w-full rounded-md border py-2 pl-8 pr-3 text-xs focus:outline-none focus:ring-2 ${styles.input}`}
              />
            </div>
            <div
              className={`mt-2 space-y-1 overflow-y-auto ${isMaximized ? 'min-h-0 flex-1' : 'max-h-52'}`}
              data-konling-conversation-list
            >
              {isConversationLoading && conversations.length === 0 ? (
                <p className={`px-2 py-3 text-center text-xs ${styles.text.muted}`}>正在加载会话...</p>
              ) : conversations.length === 0 ? (
                <p className={`px-2 py-3 text-center text-xs ${styles.text.muted}`}>没有匹配的对话</p>
              ) : conversations.map((conversation) => {
                const isActive = conversation.id === activeConversationId;
                const isEditing = conversation.id === editingConversationId;
                const actionsDisabled = isLoading || isConversationMutating;
                return (
                  <div
                    key={conversation.id}
                    className={[
                      'group flex items-center gap-1 rounded-lg border px-2 py-1.5 transition-colors',
                      isActive
                        ? 'border-sky-500/45 bg-sky-500/10 dark:border-sky-400/45 dark:bg-sky-400/15'
                        : `${styles.border} bg-transparent hover:bg-slate-100/70 dark:hover:bg-slate-800/60`,
                    ].join(' ')}
                    data-konling-conversation-active={isActive ? 'true' : 'false'}
                  >
                    {isEditing ? (
                      <>
                        <input
                          value={editingTitle}
                          onChange={(event) => setEditingTitle(event.target.value)}
                          onKeyDown={(event) => {
                            if (event.key === 'Enter') void handleRenameConversation(conversation.id);
                            if (event.key === 'Escape') setEditingConversationId(null);
                          }}
                          aria-label="编辑对话标题"
                          className={`min-w-0 flex-1 rounded border px-2 py-1 text-xs ${styles.input}`}
                          autoFocus
                        />
                        <button
                          type="button"
                          onClick={() => void handleRenameConversation(conversation.id)}
                          disabled={!editingTitle.trim() || actionsDisabled}
                          aria-label="保存对话标题"
                          className={`rounded p-1.5 ${styles.text.secondary} disabled:opacity-40`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => handleSelectConversation(conversation.id)}
                          disabled={actionsDisabled}
                          className={`min-w-0 flex-1 truncate text-left text-xs ${styles.text.primary} disabled:opacity-40`}
                          title={conversation.title}
                        >
                          {conversation.pinned && <Pin className="mr-1 inline h-3 w-3 fill-current" />}
                          {conversation.title}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditingConversationId(conversation.id);
                            setEditingTitle(conversation.title);
                          }}
                          disabled={actionsDisabled}
                          aria-label={`重命名对话：${conversation.title}`}
                          className={`rounded-md p-1.5 ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 disabled:opacity-40`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleToggleConversationPinned(conversation.id, !conversation.pinned)}
                          disabled={actionsDisabled}
                          aria-label={`${conversation.pinned ? '取消置顶' : '置顶'}对话：${conversation.title}`}
                          className={`rounded-md p-1.5 ${styles.text.muted} hover:bg-slate-200/75 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100 disabled:opacity-40`}
                        >
                          <Pin className={`h-3.5 w-3.5 ${conversation.pinned ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDeleteConversation(conversation.id)}
                          disabled={actionsDisabled}
                          aria-label={`删除对话：${conversation.title}`}
                          className="rounded-md p-1.5 text-rose-600 hover:bg-rose-500/10 dark:text-rose-400 disabled:opacity-40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                );
              })}
            </div>
            {conversationError && (
              <p className="mt-2 text-xs text-rose-600 dark:text-rose-400" role="alert">{conversationError.message}</p>
            )}
          </section>
        )}

        <div
          className="flex min-w-0 flex-1 flex-col overflow-hidden"
          data-konling-active-conversation
          inert={isMobileHistoryDrawerOpen}
        >
        {/* 消息列表 */}
        <div
          className="min-w-0 flex-1 space-y-4 overflow-x-hidden overflow-y-auto p-4"
          data-konling-message-scroll-container
        >
          <div className="sr-only" role="status" aria-live="polite" data-ai-task-status="global-sidebar">
            {isLoading ? '控灵正在思考。' : chatFailure ? chatFailure.message : actionStatus}
          </div>
          {actionStatus && (
            <div
              className={`rounded-lg border px-3 py-2 text-sm ${styles.border} ${styles.text.secondary}`}
              role="status"
              data-konling-action-status
            >
              {actionStatus}
            </div>
          )}
          {continuitySnapshot && (
            <KonlingContinuityCard
              snapshot={continuitySnapshot}
              onDismiss={() => setContinuitySnapshot(null)}
              onReExplain={() => void reExplainContinuity(continuitySnapshot)}
              onGoalEntry={() => document.querySelector<HTMLInputElement>('input[name="global-ai-sidebar-input"]')?.focus()}
            />
          )}
          {messages.length === 0 ? (
            <div className="space-y-6">
              {/* 欢迎信息 */}
              <div className={`rounded-xl p-5 ${styles.message.assistant}`}>
                <div className="flex items-start gap-3">
                  <KonlingAvatar size="sm" />
                  <div>
                    <p className="text-sm leading-relaxed">{welcomeMessage}</p>
                    {knowledgeWorkspaceContext && (
                      <div
                        className={`mt-3 rounded-lg border px-3 py-2 text-xs ${styles.border} ${styles.text.secondary}`}
                        data-konling-knowledge-context={knowledgeWorkspaceContext.status}
                      >
                        <p className={`font-medium ${styles.text.primary}`}>知识图谱上下文 · {knowledgeWorkspaceContext.label}</p>
                        <p className="mt-1">{knowledgeWorkspaceContext.description}</p>
                      </div>
                    )}
                    {pageContext?.learningObjectives && pageContext.learningObjectives.length > 0 && (
                      <div className="mt-3">
                        <p className={`text-xs font-medium ${styles.text.secondary}`}>
                          学习目标:
                        </p>
                        <ul className={`mt-1 space-y-1 text-xs ${styles.text.muted}`}>
                          {pageContext.learningObjectives.slice(0, 2).map((obj, i) => (
                            <li key={i} className="flex items-start gap-1">
                              <Sparkles className="mt-0.5 h-3 w-3 flex-shrink-0" />
                              {obj}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 未登录演示访客引导卡片 */}
              {isGuestPreview && (
                <div
                  data-konling-guest-login-banner
                  className="rounded-xl border border-sky-200/90 bg-sky-50/85 p-4 text-xs text-slate-700 shadow-2xs dark:border-sky-400/30 dark:bg-sky-950/40 dark:text-slate-200"
                >
                  <p className="font-semibold text-sky-900 dark:text-sky-200">
                    登录账号后即可与控灵实时对话
                  </p>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                    当前为课程演示访客模式，控灵已同步本幕教学上下文与推荐追问；登录后可发起多轮辅导并保存学习会话。
                  </p>
                  <a
                    href={`/login?callbackUrl=${encodeURIComponent(pathname || '/')}`}
                    className="mt-3 inline-flex items-center rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-sky-700 dark:bg-sky-500 dark:text-slate-950 dark:hover:bg-sky-400"
                  >
                    前往登录启用控灵
                  </a>
                </div>
              )}

              {/* 快捷问题 */}
              <div className="space-y-3">
                <p className={`text-xs font-medium ${styles.text.muted} flex items-center gap-1.5`}>
                  <MessageSquare className="h-3.5 w-3.5" />
                  你可以问我:
                </p>
                <div className="flex flex-wrap gap-2">
                  {quickQuestions.map((q, i) => (
                    <button type="button"
                      key={i}
                      onClick={() => handleQuickQuestion(q.question)}
                      disabled={isLoading || isConversationLoading || isConversationMutating}
                      className={`
                        rounded-xl px-3.5 py-2 text-left text-xs font-medium transition-all
                        ${styles.buttonSecondary}
                        border
                        hover:border-sky-500/50 dark:hover:border-sky-400/55 disabled:opacity-40
                      `}
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <KonlingChatMessageList messages={messages} styles={styles} onStructuredAction={handleStructuredAction} />
              {isLoading && (
                <div className={`flex items-center gap-2 text-sm ${styles.text.muted}`}>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>控灵正在思考...</span>
                </div>
              )}
            </div>
          )}
          {chatFailure && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700 dark:border-rose-500/35 dark:bg-rose-950/50 dark:text-rose-200" role="alert">
              <p>{chatFailure.message}</p>
              <KonlingChatFailureActions
                category={chatFailure.category}
                onRetry={() => reload()}
                onNewConversation={() => void handleNewConversation()}
              />
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 仿真异常拐点快照与苏格拉底防代写护栏 */}
        {simulationAnomalyContext ? (
          <div
            data-socratic-guardrail
            className="mx-3 mb-2 shrink-0 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-xs text-amber-950 dark:text-amber-100"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex items-center gap-1 font-semibold">
                  <ShieldAlert className="size-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
                  <span>苏格拉底启发护栏已开启（屏蔽标准参数直出）</span>
                </p>
                <p className="font-medium text-foreground">
                  {simulationAnomalyContext.title} · t={simulationAnomalyContext.timeS.toFixed(1)}s
                </p>
                <p className="text-[11px] leading-4 text-muted-foreground">
                  {simulationAnomalyContext.snapshotSummary}
                </p>
              </div>
              <button
                type="button"
                aria-label="关闭拐点上下文"
                onClick={() => clearSimulationAnomalyContext?.()}
                className="rounded p-1 text-muted-foreground hover:bg-muted/60 hover:text-foreground"
              >
                <X className="size-3.5" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-send-anomaly-question
                disabled={isLoading || isConversationLoading || isConversationMutating}
                onClick={() => { void handleQuickQuestion(simulationAnomalyContext.question); }}
                className="inline-flex items-center gap-1 rounded border border-cyan-500/45 bg-cyan-500/15 px-2 py-1 text-[11px] font-medium text-cyan-900 transition hover:bg-cyan-500/25 disabled:opacity-50 dark:text-cyan-100"
              >
                <Sparkles className="size-3" aria-hidden="true" />
                <span>发送拐点追问</span>
              </button>
            </div>
          </div>
        ) : null}

        {/* 输入区 */}
        <form onSubmit={handleConversationSubmit} className={`shrink-0 border-t p-4 ${styles.border}`}>
          <div className="flex gap-2">
            <input
              type="text"
              name="global-ai-sidebar-input"
              aria-label="全局 AI 问题输入框"
              value={input}
              onChange={handleInputChange}
              placeholder="请输入你的问题..."
              className={`
                ${konlingPromptInputClassName} rounded-lg border px-4 py-2.5 text-sm
                focus:outline-none focus:ring-2
                ${styles.input}
              `}
              disabled={isLoading || isConversationLoading || isConversationMutating}
            />
            {isLoading ? (
              <Button
                type="button"
                onClick={stop}
                variant="secondary"
                size="icon"
                className="h-10 w-10"
              >
                <span className="sr-only">停止</span>
                <div className="h-3 w-3 rounded-full bg-current" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={!input.trim() || isConversationLoading || isConversationMutating}
                size="icon"
                className={`h-10 w-10 ${styles.button}`}
              >
                <span className="sr-only">发送 AI 问题</span>
                <Send className="h-4 w-4" />
              </Button>
            )}
          </div>
          <p className={`mt-2 text-center text-xs ${styles.text.muted}`}>
            按 Enter 发送，ESC {isMaximized ? '恢复侧栏' : '关闭面板'}
          </p>
        </form>
        </div>
        </div>
      </div>
    </>
  );
}

export default GlobalAISidebar;
