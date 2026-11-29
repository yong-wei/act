'use client';

import { useCallback, useEffect, useState } from 'react';
import { Bookmark, Check, Loader2, LogIn, Plus, StickyNote, Tag, Trash2 } from 'lucide-react';
import Link from 'next/link';

import { emitHandoutLearningEvent, type HandoutSourceSurface } from './handout-telemetry';
import { PlainMathMarkdownText } from './handout-inline-renderer';

export interface LearningNoteRecord {
  id: string;
  lessonId: string | null;
  sectionAnchor: string | null;
  stepId: string | null;
  sourceSurface: string;
  tags: string[];
  content: string;
  updatedAt: string;
}

export interface HandoutNotesPanelProps {
  lessonId: string;
  sectionAnchor?: string | null;
  sectionTitle?: string | null;
  stepId?: string | null;
  sessionId?: string | null;
  sourceSurface: HandoutSourceSurface;
  isAuthenticated: boolean;
  compact?: boolean;
}

const NOTE_TAGS = ['重点', '疑问', '顿悟', '待复盘'] as const;

export function HandoutNotesPanel({
  lessonId,
  sectionAnchor,
  sectionTitle,
  stepId,
  sessionId,
  sourceSurface,
  isAuthenticated,
  compact = false,
}: HandoutNotesPanelProps) {
  const [notes, setNotes] = useState<LearningNoteRecord[]>([]);
  const [authBlocked, setAuthBlocked] = useState(false);
  const [loading, setLoading] = useState(false);
  const [draft, setDraft] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>(['重点']);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [justSaved, setJustSaved] = useState(false);

  const canUseNotesApi = isAuthenticated && !authBlocked;

  const loadNotes = useCallback(async () => {
    if (!canUseNotesApi) {
      setNotes([]);
      return;
    }
    setLoading(true);
    try {
      const qs = new URLSearchParams({ lessonId });
      if (sectionAnchor) qs.set('sectionAnchor', sectionAnchor);
      if (stepId) qs.set('stepId', stepId);
      const res = await fetch(`/api/learning-notes?${qs.toString()}`);
      if (res.status === 401) {
        setAuthBlocked(true);
        setNotes([]);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as { notes?: LearningNoteRecord[] };
      setNotes(data.notes ?? []);
    } catch {
      // Ignore transient network errors
    } finally {
      setLoading(false);
    }
  }, [canUseNotesApi, lessonId, sectionAnchor, stepId]);

  useEffect(() => {
    void loadNotes();
  }, [loadNotes]);

  const toggleTag = (tag: string) => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const handleSave = async () => {
    const trimmed = draft.trim();
    if (!trimmed || !isAuthenticated || saving) return;
    setSaving(true);
    setErrorMsg(null);
    try {
      const apiSurface =
        sourceSurface === 'classroom_rail'
          ? 'classroom_rail'
          : sourceSurface === 'handout_drawer'
            ? 'classroom_drawer'
            : 'handout_reader';

      const res = await fetch('/api/learning-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lessonId,
          sectionAnchor: sectionAnchor || undefined,
          stepId: stepId || undefined,
          sessionId: sessionId || undefined,
          sourceSurface: apiSurface,
          tags: selectedTags,
          content: trimmed,
        }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => ({}))) as { error?: string };
        setErrorMsg(data.error ?? '保存失败，请重试');
        return;
      }
      const data = (await res.json()) as { note: LearningNoteRecord };
      setNotes((prev) => [data.note, ...prev]);
      setDraft('');
      setJustSaved(true);
      window.setTimeout(() => setJustSaved(false), 1400);

      // Privacy boundary: ONLY emit anonymous anchor & tag-category counts, NEVER note body text.
      void emitHandoutLearningEvent({
        isAuthenticated,
        eventType: 'handout_note_activity',
        lessonId,
        sourceSurface,
        sectionAnchor: sectionAnchor ?? undefined,
        stepId: stepId ?? undefined,
        payload: {
          action: 'create',
          tagCount: selectedTags.length,
        },
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!isAuthenticated) return;
    const res = await fetch(`/api/learning-notes/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setNotes((prev) => prev.filter((n) => n.id !== id));
    }
  };

  return (
    <section
      data-testid="handout-notes-panel"
      className="rounded-2xl border p-4"
      style={{
        backgroundColor: 'var(--handout-surface, var(--stage-surface))',
        borderColor: 'var(--handout-border, var(--stage-border))',
      }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-bold" style={{ color: 'var(--handout-ink-strong, var(--stage-ink-strong))' }}>
          <StickyNote className="h-4 w-4" style={{ color: 'var(--handout-accent, var(--stage-accent))' }} />
          <span>{compact ? '本节随堂/精读笔记' : '本节笔记（与课堂双向互通）'}</span>
        </div>
        {sectionTitle && (
          <span
            className="max-w-[160px] truncate rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{
              backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
              color: 'var(--handout-ink-muted, var(--stage-ink-muted))',
            }}
            title={sectionTitle}
          >
            <PlainMathMarkdownText text={sectionTitle} />
          </span>
        )}
      </div>

      {!canUseNotesApi ? (
        <div
          data-testid="handout-notes-guest-card"
          className="rounded-xl border p-3.5 text-xs leading-6"
          style={{
            backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
            borderColor: 'var(--handout-border, var(--stage-border))',
            color: 'var(--handout-ink-muted, var(--stage-ink-muted))',
          }}
        >
          <p>登录后即可把随堂记下的疑点、公式感悟与课后精读笔记实时双向同步至个人成长档案。</p>
          <Link
            href={`/login?callbackUrl=${encodeURIComponent(`/interactive-learning/handouts/${lessonId}`)}`}
            className="mt-2 inline-flex items-center gap-1 font-bold underline underline-offset-4"
            style={{ color: 'var(--handout-accent, var(--stage-accent))' }}
          >
            <LogIn className="h-3.5 w-3.5" />
            去登录开启云端笔记
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            rows={compact ? 3 : 4}
            placeholder="记下这一节最核心的直觉、卡点或课堂提醒…"
            className="w-full resize-y rounded-xl border p-3 text-sm outline-none focus:ring-2 focus:ring-sky-500/30"
            style={{
              backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
              borderColor: 'var(--handout-border, var(--stage-border))',
              color: 'var(--handout-ink-strong, var(--stage-ink-strong))',
            }}
          />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {NOTE_TAGS.map((tag) => {
                const active = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: active ? 'var(--handout-accent-soft, var(--stage-accent-soft))' : 'transparent',
                      borderColor: active ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-border, var(--stage-border))',
                      color: active ? 'var(--handout-accent, var(--stage-accent))' : 'var(--handout-ink-muted, var(--stage-ink-muted))',
                    }}
                  >
                    <Tag className="h-2.5 w-2.5" />
                    {tag}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              disabled={saving || !draft.trim()}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-bold text-white disabled:opacity-40"
              style={{ backgroundColor: 'var(--handout-accent, var(--stage-accent, #0284c7))' }}
            >
              {saving ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : justSaved ? (
                <Check className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              {justSaved ? '已同步' : '保存笔记'}
            </button>
          </div>

          {errorMsg && <p className="text-xs text-rose-500">{errorMsg}</p>}

          <div className="space-y-2 pt-1">
            {loading ? (
              <p className="text-xs" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
                正在读取本节笔记…
              </p>
            ) : notes.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--handout-ink-muted, var(--stage-ink-muted))' }}>
                本节还没有笔记，你在课堂或电子书里记录的笔记会共同汇聚在此。
              </p>
            ) : (
              notes.map((note) => (
                <div
                  key={note.id}
                  className="rounded-xl border p-3 text-xs leading-6"
                  style={{
                    backgroundColor: 'var(--handout-surface-elevated, var(--stage-surface-elevated))',
                    borderColor: 'var(--handout-border, var(--stage-border))',
                    color: 'var(--handout-ink, var(--stage-ink))',
                  }}
                >
                  <div className="mb-1 flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1">
                      <Bookmark className="h-3 w-3 opacity-60" />
                      <span className="font-semibold opacity-75">
                        {note.sourceSurface.startsWith('classroom') ? '来自课堂' : '来自电子书'}
                      </span>
                      {note.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded px-1.5 py-0.2 text-[10px] font-bold"
                          style={{
                            backgroundColor: 'var(--handout-accent-soft, var(--stage-accent-soft))',
                            color: 'var(--handout-accent, var(--stage-accent))',
                          }}
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDelete(note.id)}
                      aria-label="删除笔记"
                      className="rounded p-1 opacity-55 hover:text-rose-500 hover:opacity-100"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="whitespace-pre-line">{note.content}</p>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
