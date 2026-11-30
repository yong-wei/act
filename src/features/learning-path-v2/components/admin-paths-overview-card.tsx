'use client';

import { useEffect, useState } from 'react';
import { Route, Search, Users } from 'lucide-react';

interface AdminPathOverviewResponse {
  stats: {
    totalPaths: number;
    uniqueStudents: number;
    activeCount: number;
    completedCount: number;
  };
  items: Array<{
    pathId: string;
    title: string;
    entryMode: string;
    archetype: string;
    pathStatus: string;
    progress: { completed: number; total: number; percent: number };
    updatedAt: string;
    student: { id: string; name: string; email: string | null };
  }>;
}

export function AdminPathsOverviewCard({ isDark }: { isDark: boolean }) {
  const [data, setData] = useState<AdminPathOverviewResponse | null>(null);
  const [query, setQuery] = useState('');

  useEffect(() => {
    let active = true;
    void fetch('/api/learning-path-v2/admin/overview', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((json: AdminPathOverviewResponse | null) => {
        if (active && json) setData(json);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  if (!data) return null;

  const filtered = data.items.filter((item) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      item.student.name.toLowerCase().includes(q) ||
      (item.student.email ?? '').toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q)
    );
  });

  return (
    <section
      className={`mt-6 rounded-2xl border p-5 ${
        isDark ? 'border-slate-800 bg-slate-900/70' : 'border-slate-200 bg-white'
      }`}
      data-admin-learning-paths-overview="true"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-base font-semibold">
            <Route className="h-4 w-4 text-cyan-400" />
            全校学生学习路径总览（只读）
          </h2>
          <p className="mt-1 text-xs opacity-75">
            覆盖 {data.stats.uniqueStudents} 名学生 · {data.stats.totalPaths} 条个性化路线（进行中 {data.stats.activeCount} / 已完成 {data.stats.completedCount}）
          </p>
        </div>

        <label className="relative flex items-center">
          <Search className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 opacity-60" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="按学生姓名、邮箱或路线检索..."
            className={`h-8 rounded-lg border pl-8 pr-3 text-xs ${
              isDark
                ? 'border-slate-700 bg-slate-950 text-slate-100'
                : 'border-slate-300 bg-slate-50 text-slate-900'
            }`}
          />
        </label>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-4 flex items-center gap-2 text-xs opacity-70">
          <Users className="h-4 w-4" />
          暂无符合条件的学习路径记录
        </div>
      ) : (
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-700/40 opacity-75">
              <tr>
                <th className="py-2 pr-3">学生</th>
                <th className="py-2 pr-3">路线名称</th>
                <th className="py-2 pr-3">进度</th>
                <th className="py-2 pr-3">状态</th>
                <th className="py-2">最近更新</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, 20).map((item) => (
                <tr key={item.pathId} className="border-b border-slate-800/30">
                  <td className="py-2 pr-3 font-medium">
                    {item.student.name}
                    {item.student.email ? (
                      <span className="ml-1.5 opacity-60">({item.student.email})</span>
                    ) : null}
                  </td>
                  <td className="py-2 pr-3">{item.title}</td>
                  <td className="py-2 pr-3 tabular-nums">
                    {item.progress.completed}/{item.progress.total} ({item.progress.percent}%)
                  </td>
                  <td className="py-2 pr-3">{item.pathStatus === 'completed' ? '已完成' : '进行中'}</td>
                  <td className="py-2 opacity-75">
                    {new Date(item.updatedAt).toLocaleString('zh-CN')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
