'use client';

import { Building2, Plus, RefreshCcw } from 'lucide-react';
import { useState } from 'react';

export type SchoolAuthTrack = 'CENTRAL_OIDC' | 'LOCAL_CREDENTIALS';

export type SchoolItem = {
  id: string;
  code: string;
  name: string;
  prefix: string;
  authTrack: SchoolAuthTrack;
  isInternal: boolean;
  isActive: boolean;
  _count?: {
    users: number;
    classes: number;
  };
};

type SchoolManagementPanelProps = {
  schools: SchoolItem[];
  loading: boolean;
  onRefresh: () => void;
  onNotice: (type: 'success' | 'error', message: string) => void;
};

export function SchoolManagementPanel({
  schools,
  loading,
  onRefresh,
  onNotice,
}: SchoolManagementPanelProps) {
  const [open, setOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    code: '',
    name: '',
    prefix: '',
    authTrack: 'LOCAL_CREDENTIALS' as SchoolAuthTrack,
  });

  const normalizedPrefixPreview = form.prefix.trim().toLowerCase();
  const hasUnderscore = normalizedPrefixPreview.includes('_');

  const handleCreateSchool = async () => {
    setSubmitting(true);
    try {
      const res = await fetch('/api/admin/schools', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const payload = await res.json().catch(() => null) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(payload?.error || '创建学校失败');
      }
      setForm({
        code: '',
        name: '',
        prefix: '',
        authTrack: 'LOCAL_CREDENTIALS',
      });
      setOpen(false);
      onNotice('success', '学校与前缀已创建');
      onRefresh();
    } catch (error) {
      onNotice('error', error instanceof Error ? error.message : '创建学校失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (school: SchoolItem) => {
    setTogglingId(school.id);
    try {
      const res = await fetch(`/api/admin/schools/${encodeURIComponent(school.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !school.isActive }),
      });
      const payload = await res.json().catch(() => null) as { error?: string } | null;
      if (!res.ok) {
        throw new Error(payload?.error || '更新学校状态失败');
      }
      onNotice('success', school.isActive ? `已停用学校 ${school.name}` : `已启用学校 ${school.name}`);
      onRefresh();
    } catch (error) {
      onNotice('error', error instanceof Error ? error.message : '更新学校状态失败');
    } finally {
      setTogglingId(null);
    }
  };

  return (
    <div className="admin-console-surface" data-admin-school-management="true">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <span className="admin-console-kicker">双轨学校治理</span>
          <h2 className="admin-console-title mt-1 flex items-center gap-2 text-xl font-semibold">
            <Building2 className="h-5 w-5" />
            学校与前缀管理
          </h2>
          <p className="admin-console-muted mt-1 text-xs">
            校内走统一身份中心；外校配置唯一小写字母数字前缀（禁用下划线），登录名严格按「前缀+学号/工号」生成。
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onRefresh}
            className="admin-console-button px-3 py-1.5 text-xs"
            aria-label="刷新学校列表"
          >
            <RefreshCcw className="h-3.5 w-3.5" />
            刷新学校
          </button>
          <button
            type="button"
            onClick={() => setOpen((prev) => !prev)}
            className="admin-console-button-primary px-3 py-1.5 text-xs"
            aria-label="新增合作学校"
          >
            <Plus className="h-3.5 w-3.5" />
            {open ? '收起表单' : '新增学校'}
          </button>
        </div>
      </div>

      {open ? (
        <div className="admin-console-surface-soft mt-4 grid gap-3">
          <div className="grid gap-3 md:grid-cols-2">
            <input
              aria-label="学校名称"
              value={form.name}
              onChange={(event) => setForm((prev) => ({ ...prev, name: event.target.value }))}
              placeholder="学校全称（如：海大合作学院）"
              className="admin-console-input"
            />
            <input
              aria-label="学校代码"
              value={form.code}
              onChange={(event) => setForm((prev) => ({ ...prev, code: event.target.value }))}
              placeholder="学校代码（如：hd）"
              className="admin-console-input"
            />
          </div>
          <div className="grid gap-3 md:grid-cols-2">
            <input
              aria-label="学校前缀"
              value={form.prefix}
              onChange={(event) => setForm((prev) => ({ ...prev, prefix: event.target.value }))}
              placeholder="账号前缀（2-16位小写字母数字，禁用 _）"
              className="admin-console-input"
            />
            <select
              aria-label="认证轨道"
              value={form.authTrack}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, authTrack: event.target.value as SchoolAuthTrack }))
              }
              className="admin-console-select"
            >
              <option value="LOCAL_CREDENTIALS">外校本地凭证（LOCAL_CREDENTIALS）</option>
              <option value="CENTRAL_OIDC">校内统一身份（CENTRAL_OIDC）</option>
            </select>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className={hasUnderscore ? 'text-red-400' : 'admin-console-muted'}>
              {hasUnderscore
                ? '前缀禁止包含下划线（_）'
                : normalizedPrefixPreview
                  ? `登录名示例：${normalizedPrefixPreview}20240001（无下划线）`
                  : '请输入学校前缀以预览登录名规则'}
            </span>
            <button
              type="button"
              disabled={submitting || hasUnderscore}
              onClick={handleCreateSchool}
              className="admin-console-button-primary px-3 py-1.5 text-xs disabled:opacity-50"
            >
              {submitting ? '保存中...' : '确认创建学校'}
            </button>
          </div>
        </div>
      ) : null}

      <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
        {loading ? (
          <p className="admin-console-muted text-xs">正在加载学校列表…</p>
        ) : schools.length === 0 ? (
          <p className="admin-console-muted text-xs">暂无学校配置，可点击右上角新增学校。</p>
        ) : (
          schools.map((school) => (
            <div key={school.id} className="admin-console-surface-soft flex flex-col justify-between gap-2 text-xs">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="admin-console-title font-semibold">{school.name}</span>
                  <span className="admin-console-chip">
                    {school.authTrack === 'CENTRAL_OIDC' ? '统一身份' : '本地凭证'}
                  </span>
                </div>
                <p className="admin-console-muted mt-1">
                  前缀：{school.prefix} · 代码：{school.code}
                  {school.isInternal ? ' · 校内默认' : ''}
                </p>
                <p className="admin-console-muted mt-1">
                  用户 {school._count?.users ?? 0} · 班级 {school._count?.classes ?? 0}
                </p>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className={school.isActive ? 'admin-console-muted' : 'text-red-400'}>
                  {school.isActive ? '启用中' : '已停用'}
                </span>
                {!school.isInternal ? (
                  <button
                    type="button"
                    disabled={togglingId === school.id}
                    onClick={() => handleToggleActive(school)}
                    className="admin-console-button px-2.5 py-1 text-xs"
                  >
                    {school.isActive ? '停用' : '启用'}
                  </button>
                ) : null}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
