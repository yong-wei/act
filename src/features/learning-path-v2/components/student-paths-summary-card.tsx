'use client';

import { useEffect, useState } from 'react';
import { Layers, Route } from 'lucide-react';

interface StudentPathSummaryItem {
  id: string;
  title: string;
  pathStatus: string;
  updatedAt: string;
  payload: {
    entryMode: string;
    archetype: string;
  };
  progress: {
    completed: number;
    total: number;
    percent: number;
  };
}

export function StudentPathsSummaryCard({
  classId,
  studentId,
}: {
  classId: string;
  studentId: string;
}) {
  const [paths, setPaths] = useState<StudentPathSummaryItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    void fetch(
      `/api/learning-path-v2/teacher/classes/${encodeURIComponent(classId)}/students/${encodeURIComponent(studentId)}`,
      { cache: 'no-store' },
    )
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { paths?: StudentPathSummaryItem[] } | null) => {
        if (!active) return;
        setPaths(data?.paths ?? []);
        setLoaded(true);
      })
      .catch(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [classId, studentId]);

  if (!loaded) return null;

  return (
    <section
      className="surface-card rounded-xl p-5"
      data-teacher-student-paths-summary="true"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-semibold text-foreground">
          <Route className="h-4 w-4 text-primary" />
          个性化学习路径进度（只读）
        </h2>
        <span className="inline-flex items-center gap-1 text-xs text-subtle">
          <Layers className="h-3.5 w-3.5" />
          共 {paths.length} 条自主路线
        </span>
      </div>

      {paths.length === 0 ? (
        <p className="mt-3 text-xs text-subtle">
          该生暂未开启自主学习路径，完成讲义或仿真后将自动汇聚至画像。
        </p>
      ) : (
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          {paths.map((item) => (
            <div
              key={item.id}
              className="rounded-lg border border-border/60 bg-background/40 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-foreground">{item.title}</span>
                <span className="rounded bg-primary/15 px-2 py-0.5 text-primary tabular-nums">
                  {item.progress.completed}/{item.progress.total} ({item.progress.percent}%)
                </span>
              </div>
              <p className="mt-1 text-[11px] text-subtle">
                最近推进：{new Date(item.updatedAt).toLocaleString('zh-CN')}
              </p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
