'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

import { useOptionalTheme } from '@/components/providers/theme-provider';

/**
 * Lightweight Light/Dark mode toggle wired directly to the platform ThemeProvider.
 * Hydration-safe: keeps initial SSR/hydration markup deterministic until mounted.
 */
export function StageThemeToggle({ className = '' }: { className?: string }) {
  const ctx = useOptionalTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isDark = mounted && ctx?.theme === 'dark';

  const handleToggle = () => {
    if (!ctx) return;
    ctx.setTheme(isDark ? 'light' : 'dark');
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      data-testid="stage-theme-toggle"
      aria-label={isDark ? '切换浅色模式' : '切换深色模式'}
      title={isDark ? '切换为浅色瓷面主题' : '切换为深色石墨主题'}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${className}`}
      style={{
        backgroundColor: 'var(--stage-surface)',
        borderColor: 'var(--stage-border)',
        color: 'var(--stage-ink)',
      }}
    >
      {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-sky-600" />}
    </button>
  );
}
