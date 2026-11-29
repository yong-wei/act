'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { BookOpen, FlaskConical, HelpCircle, Search, Sparkles, X } from 'lucide-react';

import { useOptionalGlobalAI } from '@/components/providers/global-ai-provider';
import type { InteractiveHandoutBookIndex } from '@/lib/interactive-handout/types';
import { PlainMathMarkdownText } from './handout-inline-renderer';

export interface HandoutSearchModalProps {
  bookIndex: InteractiveHandoutBookIndex;
  open: boolean;
  onClose: () => void;
  currentLessonId?: string;
}

interface SearchHit {
  lessonId: string;
  lessonTitle: string;
  volumeTitle: string;
  edition: 'interactive' | 'compat';
  anchorId: string;
  sectionTitle: string;
  excerpt: string;
  score: number;
}

export function HandoutSearchModal({
  bookIndex,
  open,
  onClose,
  currentLessonId,
}: HandoutSearchModalProps) {
  const ai = useOptionalGlobalAI();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [query, setQuery] = useState('');
  const [volumeFilter, setVolumeFilter] = useState<string>('all');
  const [onlyInteractive, setOnlyInteractive] = useState(false);

  useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, open]);

  const hits = useMemo<SearchHit[]>(() => {
    const q = query.trim().toLowerCase();
    const results: SearchHit[] = [];

    for (const lesson of bookIndex.lessons) {
      if (volumeFilter !== 'all' && lesson.volumeId !== volumeFilter) continue;
      if (onlyInteractive && lesson.edition !== 'interactive') continue;

      if (!q) {
        if (lesson.sections[0]) {
          results.push({
            lessonId: lesson.lessonId,
            lessonTitle: lesson.title,
            volumeTitle: lesson.volumeTitle,
            edition: lesson.edition,
            anchorId: lesson.sections[0].anchorId,
            sectionTitle: lesson.sections[0].title,
            excerpt: lesson.summary || lesson.sections[0].excerpt,
            score: lesson.lessonId === currentLessonId ? 10 : 1,
          });
        }
        continue;
      }

      const lessonHeaderHay = `${lesson.lessonId} ${lesson.title} ${lesson.keywords.join(' ')}`.toLowerCase();
      const lessonBoost = lessonHeaderHay.includes(q) ? 5 : 0;

      for (const sec of lesson.sections) {
        const titleLower = sec.title.toLowerCase();
        const bodyLower = sec.searchText.toLowerCase();
        const titleHit = titleLower.includes(q);
        const bodyIdx = bodyLower.indexOf(q);
        if (!titleHit && bodyIdx === -1 && lessonBoost === 0) continue;

        let snippet = sec.excerpt;
        if (bodyIdx >= 0) {
          const start = Math.max(0, bodyIdx - 32);
          const end = Math.min(sec.searchText.length, bodyIdx + q.length + 72);
          snippet = `${start > 0 ? '…' : ''}${sec.searchText.slice(start, end)}${end < sec.searchText.length ? '…' : ''}`;
        }

        results.push({
          lessonId: lesson.lessonId,
          lessonTitle: lesson.title,
          volumeTitle: lesson.volumeTitle,
          edition: lesson.edition,
          anchorId: sec.anchorId,
          sectionTitle: sec.title,
          excerpt: snippet,
          score: (titleHit ? 20 : 6) + lessonBoost + (lesson.edition === 'interactive' ? 3 : 0),
        });
      }
    }

    return results.sort((a, b) => b.score - a.score).slice(0, 36);
  }, [bookIndex.lessons, currentLessonId, onlyInteractive, query, volumeFilter]);

  if (!open) return null;

  const askKonlingFromSearch = () => {
    const q = query.trim();
    if (!q || !ai) return;
    ai.updatePageContext?.({
      topic: `全书检索：${q}`,
      systemPromptExtension: `读者在全书讲义检索「${q}」，请结合自动控制原理完整体系精准解答并指出对应章节。`,
      quickQuestions: [
        { label: `深度解释：${q}`, question: `我在讲义中检索「${q}」，请帮我用物理直觉和关键公式讲清核心概念与适用边界。` },
      ],
    });
    ai.openSidebar();
    onClose();
  };

  return (
    <div
      data-testid="handout-search-modal"
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/55 px-4 pt-16 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="全书讲义关键词检索"
        className="flex max-h-[78vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border shadow-2xl"
        style={{
          backgroundColor: 'var(--handout-surface, var(--stage-surface, #ffffff))',
          borderColor: 'var(--handout-border-strong, var(--stage-border-strong, #cbd5e1))',
          color: 'var(--handout-ink, var(--stage-ink, #0f172a))',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 border-b px-5 py-4"
          style={{ borderColor: 'var(--handout-border, var(--stage-border, #e2e8f0))' }}
        >
          <Search className="h-5 w-5 shrink-0 opacity-70" />
          <input
            ref={inputRef}
            data-testid="handout-search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="检索全书 31 讲标题、小节、公式与概念（例如：虚拟弹簧、极点、Bode）"
            className="min-w-0 flex-1 bg-transparent text-[15px] outline-none"
            style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空搜索词"
              className="rounded-lg p-1 opacity-60 hover:opacity-100"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border px-2 py-0.5 text-xs opacity-75"
            style={{ borderColor: 'var(--handout-border, var(--stage-border))' }}
          >
            Esc
          </button>
        </div>

        {/* Filters */}
        <div
          className="flex flex-wrap items-center gap-2 border-b px-5 py-2.5 text-xs"
          style={{
            backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
            borderColor: 'var(--handout-border, var(--stage-border))',
          }}
        >
          <button
            type="button"
            onClick={() => setVolumeFilter('all')}
            className="rounded-full border px-2.5 py-1 font-semibold"
            style={{
              backgroundColor: volumeFilter === 'all' ? 'var(--handout-accent-soft, var(--stage-accent-soft))' : 'transparent',
              borderColor: volumeFilter === 'all' ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-border, var(--stage-border))',
              color: volumeFilter === 'all' ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-ink-muted, var(--stage-ink-muted))',
            }}
          >
            全书 5 卷
          </button>
          {bookIndex.volumes.map((v) => (
            <button
              key={v.volumeId}
              type="button"
              onClick={() => setVolumeFilter(v.volumeId)}
              className="rounded-full border px-2.5 py-1 font-semibold"
              style={{
                backgroundColor: volumeFilter === v.volumeId ? 'var(--handout-accent-soft, var(--stage-accent-soft))' : 'transparent',
                borderColor: volumeFilter === v.volumeId ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-border, var(--stage-border))',
                color: volumeFilter === v.volumeId ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-ink-muted, var(--stage-ink-muted))',
              }}
            >
              {v.volumeNumber} · {v.title}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setOnlyInteractive((v) => !v)}
            className="ml-auto inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-semibold"
            style={{
              backgroundColor: onlyInteractive ? 'var(--handout-accent-soft, var(--stage-accent-soft))' : 'transparent',
              borderColor: onlyInteractive ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-border, var(--stage-border))',
              color: onlyInteractive ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-ink-muted, var(--stage-ink-muted))',
            }}
          >
            <FlaskConical className="h-3 w-3" />
            只看全互动精装
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3">
          {hits.length === 0 ? (
            <div className="py-12 text-center text-sm" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
              没有在讲义正文与小节标题中找到“{query}”。
            </div>
          ) : (
            <div className="space-y-1.5">
              {hits.map((hit) => (
                <Link
                  key={`${hit.lessonId}:${hit.anchorId}`}
                  href={`/interactive-learning/handouts/${hit.lessonId}#${hit.anchorId}`}
                  onClick={onClose}
                  data-testid={`handout-search-hit-${hit.lessonId}-${hit.anchorId}`}
                  className="block rounded-2xl border border-transparent px-4 py-3 transition-colors hover:border-sky-500/30"
                  style={{ backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))' }}
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className="rounded px-1.5 py-0.5 font-bold"
                      style={{
                        backgroundColor: 'var(--handout-accent-soft, var(--stage-accent-soft))',
                        color: 'var(--handout-accent, var(--stage-accent))',
                      }}
                    >
                      {hit.lessonId}
                    </span>
                    <span style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>{hit.volumeTitle}</span>
                    {hit.edition === 'interactive' && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        <Sparkles className="h-3 w-3" />
                        全互动精装
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-sm font-bold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
                    <BookOpen className="h-3.5 w-3.5 shrink-0 opacity-65" />
                    <span><PlainMathMarkdownText text={hit.sectionTitle} /></span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs leading-5" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
                    {hit.excerpt}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </div>

        {query.trim() && ai && (
          <div
            className="flex items-center justify-between border-t px-5 py-3 text-xs"
            style={{
              backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
              borderColor: 'var(--handout-border, var(--stage-border))',
            }}
          >
            <span style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
              想追问物理直觉或公式含义？
            </span>
            <button
              type="button"
              onClick={askKonlingFromSearch}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 font-bold text-white"
              style={{ backgroundColor: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              <HelpCircle className="h-3.5 w-3.5" />
              交给「控灵」深度解答
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
