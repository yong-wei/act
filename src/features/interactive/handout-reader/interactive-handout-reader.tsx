'use client';

import 'katex/dist/katex.min.css';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSession } from 'next-auth/react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  FileDown,
  Menu,
  Moon,
  MonitorPlay,
  PanelRight,
  Search,
  Sparkles,
  Sun,
  ScrollText,
  Type,
  X,
} from 'lucide-react';

import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import { buildLessonHandoutPdfApiPath, buildLessonHandoutPrintPath } from '@/lib/handout-pdf';
import type {
  InteractiveHandoutBookIndex,
  InteractiveHandoutDocument,
} from '@/lib/interactive-handout/types';
import type { ControlStageLabLiveSummary } from '../classroom-runtime/control-stage-lab';
import { HandoutBlockHydrator } from './handout-block-hydrator';
import { PlainMathMarkdownText } from './handout-inline-renderer';
import { HandoutMultimodalBar } from './handout-multimodal-bar';
import { HandoutNotesPanel } from './handout-notes-panel';
import { HandoutSearchModal } from './handout-search-modal';
import { PURE_ONLINE_EXT_PARENT_MAP } from '../shared/lesson-multimodal-catalog';
import { JourneyCompanionBar } from '@/features/learning-path-v2/components/journey-companion-bar';
import {
  emitHandoutLearningEvent,
  readLocalHandoutProgress,
  syncHandoutProgressToServer,
  writeLocalHandoutProgress,
} from './handout-telemetry';

export type HandoutReaderTheme = 'porcelain' | 'paper' | 'dark';
export type HandoutFontScale = 'sm' | 'md' | 'lg';

export interface InteractiveHandoutReaderProps {
  document: InteractiveHandoutDocument;
  bookIndex: InteractiveHandoutBookIndex;
  initialStepId?: string;
  returnTo?: string;
  pathId?: string;
  nodeId?: string;
  sessionId?: string;
  antiSpoiler?: boolean;
  deepDiveLocked?: boolean;
  initialCompanion?: string;
}

const THEME_TOKENS: Record<
  HandoutReaderTheme,
  {
    label: string;
    vars: Record<string, string>;
  }
> = {
  porcelain: {
    label: '瓷白日间',
    vars: {
      '--handout-bg': '#f8fafc',
      '--handout-surface': '#ffffff',
      '--handout-surface-elevated': '#f1f5f9',
      '--handout-ink': '#1e293b',
      '--handout-ink-strong': '#0f172a',
      '--handout-ink-muted': '#475569',
      '--handout-border': '#e2e8f0',
      '--handout-border-strong': '#cbd5e1',
      '--handout-accent': '#0284c7',
      '--handout-accent-soft': 'rgba(2, 132, 199, 0.1)',
      '--handout-accent-border': 'rgba(2, 132, 199, 0.32)',
      '--handout-code-bg': '#e2e8f0',
      '--handout-code-block-bg': '#0f172a',
      '--handout-code-block-ink': '#e2e8f0',
      // Also bridge Classroom Stage CSS tokens cleanly for embedded ControlStageLab
      '--stage-bg': '#f8fafc',
      '--stage-surface': '#ffffff',
      '--stage-surface-elevated': '#f1f5f9',
      '--stage-ink': '#1e293b',
      '--stage-ink-strong': '#0f172a',
      '--stage-ink-muted': '#475569',
      '--stage-ink-subtle': '#64748b',
      '--stage-border': '#e2e8f0',
      '--stage-border-strong': '#cbd5e1',
      '--stage-accent': '#0284c7',
      '--stage-accent-soft': 'rgba(2, 132, 199, 0.1)',
      '--stage-accent-border': 'rgba(2, 132, 199, 0.35)',
      '--stage-stable': '#059669',
      '--stage-stable-soft': 'rgba(5, 150, 105, 0.1)',
      '--stage-amber': '#d97706',
      '--stage-amber-soft': 'rgba(217, 119, 6, 0.1)',
      '--stage-unstable': '#dc2626',
      '--stage-unstable-soft': 'rgba(220, 38, 38, 0.1)',
      '--stage-violet': '#7c3aed',
      '--stage-violet-soft': 'rgba(124, 58, 237, 0.1)',
      '--stage-grid-major': '#e2e8f0',
    },
  },
  paper: {
    label: '护眼纸感',
    vars: {
      '--handout-bg': '#f4efe6',
      '--handout-surface': '#fbf8f1',
      '--handout-surface-elevated': '#eee6d8',
      '--handout-ink': '#2c251d',
      '--handout-ink-strong': '#19140e',
      '--handout-ink-muted': '#635645',
      '--handout-border': '#dfd5c3',
      '--handout-border-strong': '#cbbfa9',
      '--handout-accent': '#0f766e',
      '--handout-accent-soft': 'rgba(15, 118, 110, 0.1)',
      '--handout-accent-border': 'rgba(15, 118, 110, 0.32)',
      '--handout-code-bg': '#e7decb',
      '--handout-code-block-bg': '#1e1b18',
      '--handout-code-block-ink': '#f5efe6',
      '--stage-bg': '#f4efe6',
      '--stage-surface': '#fbf8f1',
      '--stage-surface-elevated': '#eee6d8',
      '--stage-ink': '#2c251d',
      '--stage-ink-strong': '#19140e',
      '--stage-ink-muted': '#635645',
      '--stage-ink-subtle': '#7c6e5c',
      '--stage-border': '#dfd5c3',
      '--stage-border-strong': '#cbbfa9',
      '--stage-accent': '#0f766e',
      '--stage-accent-soft': 'rgba(15, 118, 110, 0.1)',
      '--stage-accent-border': 'rgba(15, 118, 110, 0.35)',
      '--stage-stable': '#15803d',
      '--stage-stable-soft': 'rgba(21, 128, 61, 0.1)',
      '--stage-amber': '#b45309',
      '--stage-amber-soft': 'rgba(180, 83, 9, 0.1)',
      '--stage-unstable': '#b91c1c',
      '--stage-unstable-soft': 'rgba(185, 28, 28, 0.1)',
      '--stage-violet': '#6d28d9',
      '--stage-violet-soft': 'rgba(109, 40, 217, 0.1)',
      '--stage-grid-major': '#dfd5c3',
    },
  },
  dark: {
    label: '深海暗黑',
    vars: {
      '--handout-bg': '#07111e',
      '--handout-surface': '#0d1b2d',
      '--handout-surface-elevated': '#13243b',
      '--handout-ink': '#d5e1ee',
      '--handout-ink-strong': '#f1f5f9',
      '--handout-ink-muted': '#94a3b8',
      '--handout-border': '#1e324c',
      '--handout-border-strong': '#2d486b',
      '--handout-accent': '#38bdf8',
      '--handout-accent-soft': 'rgba(56, 189, 248, 0.14)',
      '--handout-accent-border': 'rgba(56, 189, 248, 0.38)',
      '--handout-code-bg': '#1e293b',
      '--handout-code-block-bg': '#020617',
      '--handout-code-block-ink': '#e2e8f0',
      '--stage-bg': '#07111e',
      '--stage-surface': '#0d1b2d',
      '--stage-surface-elevated': '#13243b',
      '--stage-ink': '#d5e1ee',
      '--stage-ink-strong': '#f1f5f9',
      '--stage-ink-muted': '#94a3b8',
      '--stage-ink-subtle': '#64748b',
      '--stage-border': '#1e324c',
      '--stage-border-strong': '#2d486b',
      '--stage-accent': '#38bdf8',
      '--stage-accent-soft': 'rgba(56, 189, 248, 0.14)',
      '--stage-accent-border': 'rgba(56, 189, 248, 0.38)',
      '--stage-stable': '#34d399',
      '--stage-stable-soft': 'rgba(52, 211, 153, 0.14)',
      '--stage-amber': '#fbbf24',
      '--stage-amber-soft': 'rgba(251, 191, 36, 0.14)',
      '--stage-unstable': '#f87171',
      '--stage-unstable-soft': 'rgba(248, 113, 113, 0.14)',
      '--stage-violet': '#a78bfa',
      '--stage-violet-soft': 'rgba(167, 139, 250, 0.14)',
      '--stage-grid-major': '#1c304a',
    },
  },
};

export function InteractiveHandoutReader({
  document: doc,
  bookIndex,
  initialStepId,
  returnTo,
  pathId,
  nodeId,
  sessionId,
  antiSpoiler = false,
  deepDiveLocked = false,
  initialCompanion,
}: InteractiveHandoutReaderProps) {
  const { status: sessionStatus, data: sessionData } = useSession();
  const isAuthenticated = sessionStatus === 'authenticated' && Boolean(sessionData?.user);
  const ai = useOptionalGlobalAI();
  const [liveUnlockedDeepDives, setLiveUnlockedDeepDives] = useState<Record<string, string>>({});
  const [liveExercisesUnlocked, setLiveExercisesUnlocked] = useState<boolean>(!deepDiveLocked);

  useEffect(() => {
    setLiveExercisesUnlocked(!deepDiveLocked);
  }, [deepDiveLocked]);

  useEffect(() => {
    if (!sessionId || !deepDiveLocked) return undefined;
    let cancelled = false;
    void fetch(`/api/session/${sessionId}/reveal`, { cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok || cancelled) return;
        const json = (await res.json()) as {
          exercisesUnlocked?: boolean;
          unlockedDeepDives?: Record<string, string>;
        };
        if (cancelled) return;
        if (json.unlockedDeepDives) {
          setLiveUnlockedDeepDives(json.unlockedDeepDives);
        }
        if (json.exercisesUnlocked === true) {
          setLiveExercisesUnlocked(true);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [deepDiveLocked, sessionId]);

  const [theme, setTheme] = useState<HandoutReaderTheme>('porcelain');
  const [fontScale, setFontScale] = useState<HandoutFontScale>('md');
  const [leftTocOpen, setLeftTocOpen] = useState(true);
  const [rightRailOpen, setRightRailOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const [activeAnchor, setActiveAnchor] = useState<string>(
    (initialStepId && doc.stepMap[initialStepId]?.anchorId) ||
      doc.sections[0]?.anchorId ||
      '',
  );
  const [readAnchors, setReadAnchors] = useState<string[]>([]);
  const [completedSections, setCompletedSections] = useState<string[]>([]);
  const [interactedSections, setInteractedSections] = useState<string[]>([]);
  const [activeDwellSeconds, setActiveDwellSeconds] = useState(0);
  const [scrollPercent, setScrollPercent] = useState(0);
  const [widgetOverrides, setWidgetOverrides] = useState<
    Record<string, { params: Record<string, number>; seq: number }>
  >({});
  const [paramBanner, setParamBanner] = useState<string | null>(null);
  const activeLabSummariesRef = useRef<Record<string, ControlStageLabLiveSummary>>({});
  const readAnchorsRef = useRef<Set<string>>(new Set());
  const completedSectionsRef = useRef<Set<string>>(new Set());
  const interactedSectionsRef = useRef<Set<string>>(new Set());
  const sectionDwellRef = useRef<Record<string, number>>({});
  const deltaSecondsRef = useRef<number>(0);

  // Restore saved reader theme & font scale + reading progress
  useEffect(() => {
    try {
      const savedTheme = window.localStorage.getItem('act-handout-theme') as HandoutReaderTheme | null;
      if (savedTheme && savedTheme in THEME_TOKENS) {
        setTheme(savedTheme);
      } else if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        setTheme('dark');
      }
      const savedFont = window.localStorage.getItem('act-handout-font-scale') as HandoutFontScale | null;
      if (savedFont === 'sm' || savedFont === 'md' || savedFont === 'lg') {
        setFontScale(savedFont);
      }
    } catch {
      // Ignore storage errors
    }

    const local = readLocalHandoutProgress(doc.lessonId);
    if (local?.readSectionAnchors) {
      local.readSectionAnchors.forEach((a) => readAnchorsRef.current.add(a));
      setReadAnchors(Array.from(readAnchorsRef.current));
    }
    if (local?.completedBlockIds) {
      for (const bid of local.completedBlockIds) {
        if (bid.startsWith('section-complete:')) {
          completedSectionsRef.current.add(bid.slice('section-complete:'.length));
        } else if (bid.startsWith('section-interact:')) {
          interactedSectionsRef.current.add(bid.slice('section-interact:'.length));
        }
      }
      setCompletedSections(Array.from(completedSectionsRef.current));
      setInteractedSections(Array.from(interactedSectionsRef.current));
    }
  }, [doc.lessonId]);

  useEffect(() => {
    try {
      window.localStorage.setItem('act-handout-theme', theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Fetch server progress for authenticated users
  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetch(`/api/handout-progress?lessonId=${encodeURIComponent(doc.lessonId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            progress?: {
              readSectionAnchors?: string[];
              completedBlockIds?: string[];
              lastSectionAnchor?: string | null;
            };
          } | null,
        ) => {
          if (cancelled || !data?.progress) return;
          for (const a of data.progress.readSectionAnchors ?? []) {
            readAnchorsRef.current.add(a);
          }
          for (const bid of data.progress.completedBlockIds ?? []) {
            if (bid.startsWith('section-complete:')) {
              completedSectionsRef.current.add(bid.slice('section-complete:'.length));
            } else if (bid.startsWith('section-interact:')) {
              interactedSectionsRef.current.add(bid.slice('section-interact:'.length));
            }
          }
          setReadAnchors(Array.from(readAnchorsRef.current));
          setCompletedSections(Array.from(completedSectionsRef.current));
          setInteractedSections(Array.from(interactedSectionsRef.current));
        },
      )
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [doc.lessonId, isAuthenticated]);

  // Global Cmd+K / Ctrl+K shortcut for book-wide search
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Scroll to initial step or hash on mount
  useEffect(() => {
    const hashAnchor = window.location.hash ? decodeURIComponent(window.location.hash.slice(1)) : '';
    const targetAnchor = hashAnchor || (initialStepId ? doc.stepMap[initialStepId]?.anchorId : '');
    if (!targetAnchor) return;
    const t = window.setTimeout(() => {
      const el = window.document.getElementById(targetAnchor);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setActiveAnchor(targetAnchor);
      }
    }, 120);
    return () => window.clearTimeout(t);
  }, [doc.stepMap, initialStepId]);

  // Track visible section & scroll progress
  useEffect(() => {
    const onScroll = () => {
      const totalHeight = window.document.documentElement.scrollHeight - window.innerHeight;
      if (totalHeight > 0) {
        const pct = Math.max(0, Math.min(100, Math.round((window.scrollY / totalHeight) * 100)));
        setScrollPercent(pct);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('id');
            if (id) {
              setActiveAnchor(id);
              if (!readAnchorsRef.current.has(id)) {
                readAnchorsRef.current.add(id);
                setReadAnchors(Array.from(readAnchorsRef.current));
                void emitHandoutLearningEvent({
                  isAuthenticated,
                  eventType: 'handout_section_read',
                  lessonId: doc.lessonId,
                  sourceSurface: 'handout_reader',
                  sectionAnchor: id,
                });
              }
            }
          }
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0.05 },
    );

    for (const sec of doc.sections) {
      const el = window.document.getElementById(sec.anchorId);
      if (el) observer.observe(el);
    }

    return () => {
      window.removeEventListener('scroll', onScroll);
      observer.disconnect();
    };
  }, [doc.lessonId, doc.sections, isAuthenticated]);

  const broadcastPathRefresh = useCallback(
    (source: string, anchor?: string) => {
      if (typeof window === 'undefined') return;
      window.dispatchEvent(
        new CustomEvent('act:learning-path-v2:refresh', {
          detail: { source, lessonId: doc.lessonId, anchor },
        }),
      );
    },
    [doc.lessonId],
  );

  const buildCompletedBlockIdsPayload = useCallback(() => {
    return [
      ...Array.from(completedSectionsRef.current).map((a) => `section-complete:${a}`),
      ...Array.from(interactedSectionsRef.current).map((a) => `section-interact:${a}`),
    ];
  }, []);

  const markSectionComplete = useCallback(
    async (anchor: string) => {
      if (!anchor || completedSectionsRef.current.has(anchor)) return;
      completedSectionsRef.current.add(anchor);
      setCompletedSections(Array.from(completedSectionsRef.current));
      const allBlocks = buildCompletedBlockIdsPayload();
      const anchors = Array.from(readAnchorsRef.current);
      if (!anchors.includes(anchor)) {
        readAnchorsRef.current.add(anchor);
        anchors.push(anchor);
        setReadAnchors(anchors);
      }
      writeLocalHandoutProgress({
        lessonId: doc.lessonId,
        lastSectionAnchor: anchor,
        lastStepId: null,
        readSectionAnchors: anchors,
        completedBlockIds: allBlocks,
        scrollPercent,
        completionPercent: doc.sections.length
          ? Math.min(100, Math.round((completedSectionsRef.current.size / doc.sections.length) * 100))
          : scrollPercent,
        activeReadSeconds: deltaSecondsRef.current,
        popoverOpenCount: 0,
        labInteractCount: 0,
        quickCheckCompletedCount: 0,
        quickCheckCorrectCount: 0,
      });
      if (isAuthenticated) {
        await syncHandoutProgressToServer(isAuthenticated, {
          lessonId: doc.lessonId,
          lastSectionAnchor: anchor,
          readSectionAnchors: [anchor],
          completedBlockIds: [`section-complete:${anchor}`],
          scrollPercent,
          totalSections: doc.sections.length,
          activeReadSecondsDelta: 1,
          lastPathId: pathId ?? null,
          lastNodeId: nodeId ?? null,
        });
        broadcastPathRefresh('handout-section-complete', anchor);
      }
    },
    [
      broadcastPathRefresh,
      buildCompletedBlockIdsPayload,
      doc.lessonId,
      doc.sections.length,
      isAuthenticated,
      nodeId,
      pathId,
      scrollPercent,
    ],
  );

  const markSectionInteract = useCallback(
    async (anchor: string) => {
      if (!anchor || interactedSectionsRef.current.has(anchor)) return;
      interactedSectionsRef.current.add(anchor);
      setInteractedSections(Array.from(interactedSectionsRef.current));
      if (isAuthenticated) {
        await syncHandoutProgressToServer(isAuthenticated, {
          lessonId: doc.lessonId,
          completedBlockIds: [`section-interact:${anchor}`],
          labInteractDelta: 1,
          lastPathId: pathId ?? null,
          lastNodeId: nodeId ?? null,
        });
        broadcastPathRefresh('handout-section-interact', anchor);
      }
    },
    [broadcastPathRefresh, doc.lessonId, isAuthenticated, nodeId, pathId],
  );

  useEffect(() => {
    setActiveDwellSeconds(sectionDwellRef.current[activeAnchor] ?? 0);
  }, [activeAnchor]);

  // Accumulate active read seconds & per-section dwell (>=12s auto marks section complete)
  useEffect(() => {
    void emitHandoutLearningEvent({
      isAuthenticated,
      eventType: 'handout_open',
      lessonId: doc.lessonId,
      sourceSurface: 'handout_reader',
      stepId: initialStepId,
    });

    const secTimer = window.setInterval(() => {
      if (window.document.visibilityState !== 'visible') return;
      deltaSecondsRef.current += 1;
      if (activeAnchor) {
        const nextDwell = (sectionDwellRef.current[activeAnchor] ?? 0) + 1;
        sectionDwellRef.current[activeAnchor] = nextDwell;
        setActiveDwellSeconds(nextDwell);
        if (nextDwell >= 12 && !completedSectionsRef.current.has(activeAnchor)) {
          void markSectionComplete(activeAnchor);
        }
      }
    }, 1000);

    const syncTimer = window.setInterval(() => {
      const anchors = Array.from(readAnchorsRef.current);
      const completedBlocks = buildCompletedBlockIdsPayload();
      const completionPercent = doc.sections.length
        ? Math.min(100, Math.round((completedSectionsRef.current.size / doc.sections.length) * 100))
        : scrollPercent;
      writeLocalHandoutProgress({
        lessonId: doc.lessonId,
        lastSectionAnchor: activeAnchor || null,
        lastStepId: null,
        readSectionAnchors: anchors,
        completedBlockIds: completedBlocks,
        scrollPercent,
        completionPercent,
        activeReadSeconds: deltaSecondsRef.current,
        popoverOpenCount: 0,
        labInteractCount: 0,
        quickCheckCompletedCount: 0,
        quickCheckCorrectCount: 0,
      });

      if (isAuthenticated && (deltaSecondsRef.current > 0 || anchors.length > 0)) {
        const delta = deltaSecondsRef.current;
        deltaSecondsRef.current = 0;
        void syncHandoutProgressToServer(isAuthenticated, {
          lessonId: doc.lessonId,
          lastSectionAnchor: activeAnchor || null,
          readSectionAnchors: anchors,
          completedBlockIds: completedBlocks,
          scrollPercent,
          totalSections: doc.sections.length,
          activeReadSecondsDelta: delta,
          lastPathId: pathId ?? null,
          lastNodeId: nodeId ?? null,
        });
      }
    }, 15000);

    return () => {
      window.clearInterval(secTimer);
      window.clearInterval(syncTimer);
    };
  }, [
    activeAnchor,
    buildCompletedBlockIdsPayload,
    doc.lessonId,
    doc.sections.length,
    initialStepId,
    isAuthenticated,
    markSectionComplete,
    nodeId,
    pathId,
    scrollPercent,
  ]);

  const currentSection = useMemo(
    () => doc.sections.find((s) => s.anchorId === activeAnchor) ?? doc.sections[0] ?? null,
    [activeAnchor, doc.sections],
  );

  // Sync currently scrolled section + active embedded lab parameters into global Konling AI context
  const updatePageContext = ai?.updatePageContext;
  const clearDynamicPageContext = ai?.clearDynamicPageContext;

  useEffect(() => {
    if (!updatePageContext || !currentSection) return;
    const labSnippets = Object.entries(activeLabSummariesRef.current)
      .slice(0, 2)
      .map(([id, s]) => `${id}:${JSON.stringify(s.params)}`);

    updatePageContext({
      courseId: `interactive-handout-${doc.lessonId}`,
      courseTitle: doc.title,
      topic: `${doc.lessonId} · ${currentSection.title}`,
      stepId: currentSection.stepIds[0] ?? doc.lessonId,
      systemPromptExtension: [
        `学生正在全屏电子书阅读「${doc.title}」的章节《${currentSection.title}》`,
        currentSection.plainText.slice(0, 320),
        labSnippets.length > 0 ? `当前实验参数：${labSnippets.join('；')}` : '',
      ]
        .filter(Boolean)
        .join('\n'),
      quickQuestions: [
        {
          label: `讲透这一节核心直觉`,
          question: `我正在读《${currentSection.title}》，请用最贴近物理直觉的方式再帮我梳理一遍这一节的关键因果链。`,
        },
        {
          label: `常见卡点与误区`,
          question: `读到《${currentSection.title}》时，学习者最容易混淆的物理或数学细节有哪些？`,
        },
      ],
    });
  }, [clearDynamicPageContext, currentSection, doc.lessonId, doc.title, updatePageContext]);

  useEffect(() => {
    return () => {
      clearDynamicPageContext?.();
    };
  }, [clearDynamicPageContext]);

  const handleTriggerParam = useCallback(
    (widgetId: string, params: Record<string, number>, label: string) => {
      setWidgetOverrides((prev) => ({
        ...prev,
        [widgetId]: { params, seq: Date.now() },
      }));
      setParamBanner(`已同步实验参数：${label}`);
      window.setTimeout(() => {
        setParamBanner((cur) => (cur === `已同步实验参数：${label}` ? null : cur));
      }, 2600);

      const labEl =
        window.document.querySelector(`[data-testid="handout-lab-${widgetId}"]`) ??
        window.document.querySelector(`[data-testid="handout-compare-loop-${widgetId}"]`);
      if (labEl) {
        const rect = labEl.getBoundingClientRect();
        if (rect.bottom < 0 || rect.top > window.innerHeight * 0.85) {
          labEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }

      void emitHandoutLearningEvent({
        isAuthenticated,
        eventType: 'handout_param_trigger',
        lessonId: doc.lessonId,
        sourceSurface: 'handout_reader',
        sectionAnchor: activeAnchor,
        payload: { widgetId, params },
      });
      if (activeAnchor) void markSectionInteract(activeAnchor);
    },
    [activeAnchor, doc.lessonId, isAuthenticated, markSectionInteract],
  );

  const handleOpenPopover = useCallback(
    (term: string, refLessonId?: string) => {
      void emitHandoutLearningEvent({
        isAuthenticated,
        eventType: 'handout_popover_open',
        lessonId: doc.lessonId,
        sourceSurface: 'handout_reader',
        sectionAnchor: activeAnchor,
        payload: { term, refLessonId },
      });
      void syncHandoutProgressToServer(isAuthenticated, {
        lessonId: doc.lessonId,
        popoverOpenDelta: 1,
      });
    },
    [activeAnchor, doc.lessonId, isAuthenticated],
  );

  const handleExpandDeepDive = useCallback(
    (blockId: string, title: string) => {
      void emitHandoutLearningEvent({
        isAuthenticated,
        eventType: 'handout_deepdive_expand',
        lessonId: doc.lessonId,
        sourceSurface: 'handout_reader',
        sectionAnchor: activeAnchor,
        payload: { blockId, title },
      });
    },
    [activeAnchor, doc.lessonId, isAuthenticated],
  );

  const handleQuickCheckSubmit = useCallback(
    (cardId: string, selectedValue: string, isCorrect: boolean) => {
      void emitHandoutLearningEvent({
        isAuthenticated,
        eventType: 'handout_quickcheck_submit',
        lessonId: doc.lessonId,
        sourceSurface: 'handout_reader',
        sectionAnchor: activeAnchor,
        payload: {
          cardId,
          selectedValue,
          isCorrect,
          score: isCorrect ? 100 : 0,
        },
      });
      void syncHandoutProgressToServer(isAuthenticated, {
        lessonId: doc.lessonId,
        completedBlockIds: activeAnchor ? [`section-interact:${activeAnchor}`] : undefined,
        quickCheckCompletedDelta: 1,
        quickCheckCorrectDelta: isCorrect ? 1 : 0,
      }).then(() => {
        if (activeAnchor) {
          interactedSectionsRef.current.add(activeAnchor);
          setInteractedSections(Array.from(interactedSectionsRef.current));
          broadcastPathRefresh('handout-quickcheck-submit', activeAnchor);
        }
      });
    },
    [activeAnchor, broadcastPathRefresh, doc.lessonId, isAuthenticated],
  );

  const lessonIdx = bookIndex.lessons.findIndex((l) => l.lessonId === doc.lessonId);
  const prevLesson = lessonIdx > 0 ? bookIndex.lessons[lessonIdx - 1] : null;
  const nextLesson =
    lessonIdx >= 0 && lessonIdx < bookIndex.lessons.length - 1
      ? bookIndex.lessons[lessonIdx + 1]
      : null;

  const fontSizeClass =
    fontScale === 'sm' ? 'text-[15.5px]' : fontScale === 'lg' ? 'text-[18.5px]' : 'text-[16.5px]';

  const completionPct = doc.sections.length
    ? Math.min(100, Math.round((completedSections.length / doc.sections.length) * 100))
    : scrollPercent;

  return (
    <div
      data-testid="interactive-handout-reader"
      data-handout-theme={theme}
      className={`min-h-screen w-full transition-colors duration-200 ${fontSizeClass}`}
      style={{
        ...(THEME_TOKENS[theme].vars as React.CSSProperties),
        backgroundColor: 'var(--handout-bg)',
        color: 'var(--handout-ink)',
      }}
    >
      {/* Top sticky reading progress bar */}
      <div className="fixed top-0 right-0 left-0 z-40 h-1 bg-transparent">
        <div
          className="h-full transition-all duration-200"
          style={{
            width: `${scrollPercent}%`,
            backgroundColor: 'var(--handout-accent)',
          }}
        />
      </div>

      {/* Top minimal E-Book Bar */}
      <header
        className="sticky top-0 z-30 border-b backdrop-blur-md"
        style={{
          backgroundColor: 'var(--handout-surface)',
          borderColor: 'var(--handout-border)',
        }}
      >
        <div className="mx-auto flex h-14 max-w-[1600px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setLeftTocOpen((v) => !v)}
              aria-label="切换全书目录侧栏"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border"
              style={{ borderColor: 'var(--handout-border)' }}
            >
              <Menu className="h-4 w-4" />
            </button>

            {returnTo ? (
              <Link
                href={returnTo}
                className="inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold"
                style={{
                  borderColor: 'var(--handout-accent-border)',
                  backgroundColor: 'var(--handout-accent-soft)',
                  color: 'var(--handout-accent)',
                }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                返回课堂继续演播
              </Link>
            ) : (
              <Link
                href="/interactive-learning/handouts"
                className="inline-flex items-center gap-1.5 text-xs font-semibold hover:opacity-80"
                style={{ color: 'var(--handout-ink-muted)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                整本讲义目录
              </Link>
            )}

            <span className="hidden truncate text-xs font-medium md:inline" style={{ color: 'var(--handout-ink-muted)' }}>
              / {doc.volumeTitle} / <strong style={{ color: 'var(--handout-ink-strong)' }}>{doc.lessonId}</strong>
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              data-testid="handout-open-search-btn"
              className="inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: 'var(--handout-surface-elevated)',
                borderColor: 'var(--handout-border)',
                color: 'var(--handout-ink-muted)',
              }}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">全书检索</span>
              <kbd className="hidden rounded border px-1 text-[10px] sm:inline" style={{ borderColor: 'var(--handout-border-strong)' }}>
                ⌘K
              </kbd>
            </button>

            {/* 3-theme switch: Porcelain / Paper / Dark */}
            <div
              role="group"
              aria-label="阅读主题切换"
              className="inline-flex items-center rounded-xl border p-0.5"
              style={{
                backgroundColor: 'var(--handout-surface-elevated)',
                borderColor: 'var(--handout-border)',
              }}
            >
              {[
                { id: 'porcelain' as const, icon: Sun, title: '瓷白日间' },
                { id: 'paper' as const, icon: ScrollText, title: '护眼纸感' },
                { id: 'dark' as const, icon: Moon, title: '深海暗黑' },
              ].map((t) => {
                const Icon = t.icon;
                const active = theme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    data-testid={`handout-theme-${t.id}`}
                    title={t.title}
                    aria-label={t.title}
                    onClick={() => setTheme(t.id)}
                    className="rounded-lg p-1.5 transition-colors"
                    style={{
                      backgroundColor: active ? 'var(--handout-surface)' : 'transparent',
                      color: active ? 'var(--handout-accent)' : 'var(--handout-ink-muted)',
                    }}
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </button>
                );
              })}
            </div>

            {/* Font scale */}
            <button
              type="button"
              onClick={() =>
                setFontScale((prev) => (prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'))
              }
              title="切换正文字号"
              className="hidden items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold sm:inline-flex"
              style={{ borderColor: 'var(--handout-border)', color: 'var(--handout-ink-muted)' }}
            >
              <Type className="h-3.5 w-3.5" />
              {fontScale === 'sm' ? '小' : fontScale === 'lg' ? '大' : '标准'}
            </button>

            {!((antiSpoiler || deepDiveLocked) && !liveExercisesUnlocked) && (
              <>
                <a
                  href={buildLessonHandoutPdfApiPath(doc.lessonId, sessionId)}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="handout-pdf-print-link"
                  title="打开出版级 PDF 打印版"
                  className="hidden items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold md:inline-flex"
                  style={{ borderColor: 'var(--handout-border)', color: 'var(--handout-ink-muted)' }}
                >
                  <FileDown className="h-3.5 w-3.5" />
                  PDF 打印版
                </a>
                <Link
                  href={buildLessonHandoutPrintPath(doc.lessonId, { sessionId })}
                  target="_blank"
                  data-testid="handout-web-print-link"
                  className="sr-only"
                >
                  Web 打印版
                </Link>
              </>
            )}

            {PURE_ONLINE_EXT_PARENT_MAP[doc.lessonId] ? (
              <Link
                href={`/interactive-learning/courses/${PURE_ONLINE_EXT_PARENT_MAP[doc.lessonId]!.parentRouteSegment}`}
                className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white lg:inline-flex"
                style={{ backgroundColor: 'var(--handout-accent)' }}
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                {PURE_ONLINE_EXT_PARENT_MAP[doc.lessonId]!.parentLabel}
              </Link>
            ) : (
              <Link
                href={`/interactive-learning/courses/${doc.routeSegment}/student/demo`}
                className="hidden items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-white lg:inline-flex"
                style={{ backgroundColor: 'var(--handout-accent)' }}
              >
                <MonitorPlay className="h-3.5 w-3.5" />
                互动课堂
              </Link>
            )}

            <button
              type="button"
              onClick={() => setRightRailOpen((v) => !v)}
              aria-label="切换笔记与符号伴读栏"
              className="inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold"
              style={{
                backgroundColor: rightRailOpen ? 'var(--handout-accent-soft)' : 'transparent',
                borderColor: rightRailOpen ? 'var(--handout-accent-border)' : 'var(--handout-border)',
                color: rightRailOpen ? 'var(--handout-accent)' : 'var(--handout-ink-muted)',
              }}
            >
              <PanelRight className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">笔记</span>
            </button>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] px-4 pt-3 sm:px-6">
        <JourneyCompanionBar />
      </div>

      {/* Main 3-pane Reader Layout */}
      <div className="mx-auto flex max-w-[1600px]">
        {/* Left Collapsible Full-Book + Chapter TOC */}
        {leftTocOpen && (
          <aside
            data-testid="handout-toc-sidebar"
            className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-72 shrink-0 flex-col overflow-y-auto border-r px-4 py-5 lg:flex"
            style={{
              backgroundColor: 'var(--handout-surface)',
              borderColor: 'var(--handout-border)',
            }}
          >
            <div className="mb-4 rounded-2xl border p-3" style={{ backgroundColor: 'var(--handout-surface-elevated)', borderColor: 'var(--handout-border)' }}>
              <div className="flex items-center justify-between text-xs font-bold">
                <span style={{ color: 'var(--handout-ink-strong)' }}>本讲阅读进度</span>
                <span style={{ color: 'var(--handout-accent)' }}>{completionPct}%</span>
              </div>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full transition-all"
                  style={{ width: `${completionPct}%`, backgroundColor: 'var(--handout-accent)' }}
                />
              </div>
            </div>

            <div className="mb-5">
              <div className="mb-2 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--handout-ink-muted)' }}>
                本讲小节导航
              </div>
              <nav className="space-y-1">
                {doc.sections.map((sec) => {
                  const isActive = sec.anchorId === activeAnchor;
                  const isCompleted = completedSections.includes(sec.anchorId);
                  return (
                    <a
                      key={sec.anchorId}
                      href={`#${sec.anchorId}`}
                      onClick={(e) => {
                        e.preventDefault();
                        const el = window.document.getElementById(sec.anchorId);
                        if (el) {
                          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                          setActiveAnchor(sec.anchorId);
                        }
                      }}
                      className={`flex items-start gap-2 rounded-xl px-2.5 py-2 text-xs leading-5 transition-colors ${
                        sec.level === 3 ? 'pl-5' : ''
                      }`}
                      style={{
                        backgroundColor: isActive ? 'var(--handout-accent-soft)' : 'transparent',
                        color: isActive ? 'var(--handout-accent)' : 'var(--handout-ink-muted)',
                        fontWeight: isActive ? 700 : 500,
                      }}
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                      ) : (
                        <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-50" />
                      )}
                      <span className="line-clamp-2"><PlainMathMarkdownText text={sec.title} /></span>
                    </a>
                  );
                })}
              </nav>
            </div>

            <div className="border-t pt-4" style={{ borderColor: 'var(--handout-border)' }}>
              <div className="mb-2 text-[11px] font-bold tracking-wider uppercase" style={{ color: 'var(--handout-ink-muted)' }}>
                全书 6 卷 38 讲（含拓展）
              </div>
              <div className="space-y-3">
                {bookIndex.volumes.map((vol) => (
                  <div key={vol.volumeId} className="space-y-1">
                    <div className="text-xs font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                      {vol.volumeNumber} · {vol.title}
                    </div>
                    <div className="space-y-0.5 pl-1">
                      {vol.lessonIds.map((lid) => {
                        const l = bookIndex.lessons.find((item) => item.lessonId === lid);
                        if (!l) return null;
                        const active = lid === doc.lessonId;
                        return (
                          <Link
                            key={lid}
                            href={`/interactive-learning/handouts/${lid}`}
                            className="flex items-center justify-between gap-1.5 rounded-lg px-2 py-1 text-[11.5px] transition-colors"
                            style={{
                              backgroundColor: active ? 'var(--handout-accent-soft)' : 'transparent',
                              color: active ? 'var(--handout-accent)' : 'var(--handout-ink-muted)',
                              fontWeight: active ? 700 : 400,
                            }}
                          >
                            <span className="truncate">{l.title}</span>
                            {l.edition === 'interactive' && (
                              <Sparkles className="h-3 w-3 shrink-0 text-emerald-500" />
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        )}

        {/* Center Optimal Reading Column (70-74ch measure) */}
        <main className="min-w-0 flex-1 px-5 py-8 sm:px-10 md:py-12">
          <article className="mx-auto max-w-[74ch]">
            {/* Floating parameter confirmation toast */}
            {paramBanner && (
              <div
                data-testid="handout-param-toast"
                className="fixed bottom-6 left-1/2 z-40 flex -translate-x-1/2 items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold shadow-lg"
                style={{
                  backgroundColor: 'var(--handout-surface)',
                  borderColor: 'var(--handout-accent-border)',
                  color: 'var(--handout-accent)',
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{paramBanner}</span>
              </div>
            )}

            <header
              className="mb-10 border-b pb-8"
              style={{ borderColor: 'var(--handout-border)' }}
            >
              <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-bold">
                <span
                  className="rounded-full px-3 py-1"
                  style={{
                    backgroundColor: 'var(--handout-accent-soft)',
                    color: 'var(--handout-accent)',
                  }}
                >
                  {doc.volumeTitle}
                </span>
                <span
                  className="rounded-full border px-3 py-1"
                  style={{
                    borderColor: 'var(--handout-border)',
                    color: 'var(--handout-ink-muted)',
                  }}
                >
                  {doc.edition === 'interactive' ? '全互动精装版' : '兼容基础版 · 精装升级中'}
                </span>
                <span style={{ color: 'var(--handout-ink-muted)' }}>
                  约 {doc.estimatedMinutes} 分钟 · {doc.stats.labCount > 0 ? `${doc.stats.labCount} 个实时实验` : '完整推演'}
                </span>
              </div>

              <h1
                className="text-3xl font-extrabold tracking-tight leading-tight sm:text-4xl"
                style={{ color: 'var(--handout-ink-strong)' }}
              >
                {doc.title}
              </h1>

              {doc.subtitle && (
                <p
                  className="mt-3 text-lg leading-relaxed"
                  style={{ color: 'var(--handout-ink-muted)' }}
                >
                  {doc.subtitle}
                </p>
              )}
            </header>

            <HandoutMultimodalBar
              lessonId={doc.lessonId}
              lessonTitle={doc.title}
              lockedForQuiz={Boolean((antiSpoiler || deepDiveLocked) && !liveExercisesUnlocked)}
              initialCompanion={initialCompanion}
            />

            <div className="space-y-10">
              {doc.sections.map((section) => {
                const primaryStep = section.stepRefs[0];
                return (
                  <section
                    key={section.anchorId}
                    id={section.anchorId}
                    className="scroll-mt-20"
                  >
                    {section.order > 0 && (
                      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                        {section.level === 2 ? (
                          <h2
                            className="text-2xl font-extrabold tracking-tight"
                            style={{ color: 'var(--handout-ink-strong)' }}
                          >
                            <PlainMathMarkdownText text={section.title} />
                          </h2>
                        ) : (
                          <h3
                            className="text-xl font-bold"
                            style={{ color: 'var(--handout-ink-strong)' }}
                          >
                            <PlainMathMarkdownText text={section.title} />
                          </h3>
                        )}

                        {primaryStep && (
                          <Link
                            href={`/interactive-learning/courses/${doc.routeSegment}/student/demo?step=${encodeURIComponent(primaryStep.stepId)}`}
                            className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors hover:opacity-85"
                            style={{
                              borderColor: 'var(--handout-border)',
                              color: 'var(--handout-ink-muted)',
                            }}
                            title="前往互动课堂对应幕次观看演示"
                          >
                            <MonitorPlay className="h-3 w-3" />
                            对应课堂 {primaryStep.stepId.replace('step-', '第')} 幕
                          </Link>
                        )}
                      </div>
                    )}

                    {section.blocks.map((block) => {
                      const unlockedMarkdown =
                        block.type === 'deepdive' ? liveUnlockedDeepDives[block.blockKey] : undefined;
                      const effectiveBlock = unlockedMarkdown
                        ? { ...block, markdown: unlockedMarkdown }
                        : block;
                      const blockLocked =
                        deepDiveLocked && !liveExercisesUnlocked && !unlockedMarkdown;
                      return (
                        <HandoutBlockHydrator
                          key={block.id}
                          block={effectiveBlock}
                          widgetOverrides={widgetOverrides}
                          antiSpoiler={antiSpoiler && !liveExercisesUnlocked}
                          deepDiveLocked={blockLocked}
                          onTriggerParam={handleTriggerParam}
                          onOpenPopover={handleOpenPopover}
                          onExpandDeepDive={handleExpandDeepDive}
                          onLabInteract={(widgetId, summary) => {
                            activeLabSummariesRef.current[widgetId] = summary;
                            void markSectionInteract(section.anchorId);
                          }}
                          onQuickCheckSubmit={handleQuickCheckSubmit}
                        />
                      );
                    })}

                    {section.order > 0 ? (() => {
                      const secDone = completedSections.includes(section.anchorId);
                      const hasInteractive = section.blocks.some(
                        (b) => b.type === 'lab' || b.type === 'quickcheck' || b.type === 'compare-loop',
                      );
                      const secInteracted = interactedSections.includes(section.anchorId);
                      const secDwell =
                        section.anchorId === activeAnchor
                          ? activeDwellSeconds
                          : sectionDwellRef.current[section.anchorId] ?? 0;
                      return (
                        <div
                          data-handout-section-status={section.anchorId}
                          className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs"
                          style={{
                            borderColor: 'var(--handout-border)',
                            backgroundColor: 'var(--handout-surface-elevated)',
                          }}
                        >
                          {secDone ? (
                            <span className="inline-flex items-center gap-1.5 font-medium text-emerald-600 dark:text-emerald-400">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              本节精读已达标
                              {hasInteractive && !secInteracted
                                ? ' · 建议再完成节内微实验或随堂检测'
                                : ''}
                            </span>
                          ) : (
                            <>
                              <span style={{ color: 'var(--handout-ink-muted)' }}>
                                精读进度：停留 {secDwell}/12 秒自动达标
                              </span>
                              {secDwell >= 5 ? (
                                <button
                                  type="button"
                                  data-testid={`handout-confirm-section-${section.anchorId}`}
                                  onClick={() => void markSectionComplete(section.anchorId)}
                                  className="rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors"
                                  style={{
                                    borderColor: 'var(--handout-accent-border)',
                                    backgroundColor: 'var(--handout-accent-soft)',
                                    color: 'var(--handout-accent)',
                                  }}
                                >
                                  我已读懂本节
                                </button>
                              ) : null}
                            </>
                          )}
                        </div>
                      );
                    })() : null}
                  </section>
                );
              })}
            </div>

            {/* Chapter Footer Navigation */}
            <footer
              className="mt-14 grid gap-4 border-t pt-8 sm:grid-cols-2"
              style={{ borderColor: 'var(--handout-border)' }}
            >
              {prevLesson ? (
                <Link
                  href={`/interactive-learning/handouts/${prevLesson.lessonId}`}
                  className="group rounded-2xl border p-4 transition-colors hover:border-sky-500/40"
                  style={{
                    backgroundColor: 'var(--handout-surface)',
                    borderColor: 'var(--handout-border)',
                  }}
                >
                  <div className="flex items-center gap-1 text-xs font-semibold" style={{ color: 'var(--handout-ink-muted)' }}>
                    <ChevronLeft className="h-3.5 w-3.5" />
                    上一讲
                  </div>
                  <div className="mt-1 font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                    {prevLesson.title}
                  </div>
                </Link>
              ) : (
                <div />
              )}

              {nextLesson && (
                <Link
                  href={`/interactive-learning/handouts/${nextLesson.lessonId}`}
                  className="group rounded-2xl border p-4 text-right transition-colors hover:border-sky-500/40"
                  style={{
                    backgroundColor: 'var(--handout-surface)',
                    borderColor: 'var(--handout-border)',
                  }}
                >
                  <div className="flex items-center justify-end gap-1 text-xs font-semibold" style={{ color: 'var(--handout-ink-muted)' }}>
                    下一讲
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                  <div className="mt-1 font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                    {nextLesson.title}
                  </div>
                </Link>
              )}
            </footer>
          </article>
        </main>

        {/* Right Collapsible Companion Rail: Section Notes & Quick Info */}
        {rightRailOpen && (
          <aside
            data-testid="handout-notes-sidebar"
            className="sticky top-14 h-[calc(100vh-3.5rem)] w-80 shrink-0 overflow-y-auto border-l p-4 xl:w-96"
            style={{
              backgroundColor: 'var(--handout-surface)',
              borderColor: 'var(--handout-border)',
            }}
          >
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--handout-ink-muted)' }}>
                <BookOpen className="h-3.5 w-3.5" />
                伴读笔记与符号
              </div>
              <button
                type="button"
                onClick={() => setRightRailOpen(false)}
                aria-label="关闭右侧伴读栏"
                className="rounded-lg p-1 opacity-60 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-4">
              <HandoutNotesPanel
                lessonId={doc.lessonId}
                sectionAnchor={currentSection?.anchorId}
                sectionTitle={currentSection?.title}
                stepId={currentSection?.stepIds[0] ?? null}
                sourceSurface="handout_reader"
                isAuthenticated={isAuthenticated}
              />

              <div
                className="rounded-2xl border p-4 text-xs leading-6"
                style={{
                  backgroundColor: 'var(--handout-surface-elevated)',
                  borderColor: 'var(--handout-border)',
                  color: 'var(--handout-ink-muted)',
                }}
              >
                <div className="mb-1 font-bold" style={{ color: 'var(--handout-ink-strong)' }}>
                  控灵伴读已就绪
                </div>
                当前滚动至《<PlainMathMarkdownText text={currentSection?.title ?? doc.title} />》，点击右下角「控灵」即可直接围绕本节推导或上方实验参数提问。
              </div>
            </div>
          </aside>
        )}
      </div>

      <HandoutSearchModal
        bookIndex={bookIndex}
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        currentLessonId={doc.lessonId}
      />
    </div>
  );
}
