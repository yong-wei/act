/**
 * 主题感知样式工具
 *
 * 提供控灵 AI 助手与全平台明暗设计系统一致的自适应样式
 * （瓷白海蓝浅色主题 / 深海石墨霓虹青深色主题，SSR 首屏零闪烁）
 */

import { useEffect, useState } from 'react';
import { useTheme } from '@/components/providers/theme-provider';

export interface AIThemeStyles {
  container: string;
  header: string;
  message: {
    user: string;
    assistant: string;
  };
  input: string;
  button: string;
  buttonSecondary: string;
  border: string;
  text: {
    primary: string;
    secondary: string;
    muted: string;
  };
  icon: string;
  scrollThumb: string;
}

/**
 * 获取 AI 助手的全平台明暗自适应样式
 */
export function useAIThemeStyles(): AIThemeStyles {
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 水合前返回同时响应 .dark 的双态类，杜绝浅色模式首屏黑闪
  if (!mounted) {
    return getAdaptiveStyles();
  }

  return theme === 'light' ? getLightStyles() : getDarkStyles();
}

function getAdaptiveStyles(): AIThemeStyles {
  return {
    container: 'bg-white/95 dark:bg-slate-950/95 text-slate-900 dark:text-slate-100 border-slate-200/90 dark:border-slate-800/90 backdrop-blur-xl',
    header: 'bg-gradient-to-r from-sky-50/95 via-white to-cyan-50/80 dark:from-slate-900 dark:via-sky-950/55 dark:to-slate-900 border-b border-slate-200/85 dark:border-slate-800/90',
    message: {
      user: 'bg-gradient-to-br from-sky-600 to-blue-600 dark:from-sky-500 dark:to-blue-600 text-white shadow-sm',
      assistant: 'bg-slate-50/95 dark:bg-slate-900/90 text-slate-800 dark:text-slate-100 border border-slate-200/85 dark:border-slate-800 shadow-xs',
    },
    input: 'bg-slate-50/90 dark:bg-slate-900 border-slate-300 dark:border-slate-700/90 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white dark:focus:bg-slate-900 focus:border-sky-500 dark:focus:border-sky-400 focus:ring-sky-500/20',
    button: 'bg-sky-600 hover:bg-sky-700 dark:bg-sky-500 dark:hover:bg-sky-400 text-white dark:text-slate-950 shadow-sm',
    buttonSecondary: 'bg-white hover:bg-sky-50/90 dark:bg-slate-900/90 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200/90 dark:border-slate-700/85 shadow-2xs',
    border: 'border-slate-200/85 dark:border-slate-800/90',
    text: {
      primary: 'text-slate-900 dark:text-slate-50',
      secondary: 'text-sky-700 dark:text-sky-300',
      muted: 'text-slate-500 dark:text-slate-400',
    },
    icon: 'text-sky-600 dark:text-sky-400',
    scrollThumb: 'bg-slate-300 hover:bg-slate-400 dark:bg-slate-700 dark:hover:bg-slate-600',
  };
}

function getDarkStyles(): AIThemeStyles {
  return {
    container: 'bg-slate-950/95 text-slate-100 border-slate-800/90 backdrop-blur-xl',
    header: 'bg-gradient-to-r from-slate-900 via-sky-950/55 to-slate-900 border-b border-slate-800/90',
    message: {
      user: 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-sm',
      assistant: 'bg-slate-900/90 text-slate-100 border border-slate-800 shadow-xs',
    },
    input: 'bg-slate-900 border-slate-700/90 text-slate-100 placeholder:text-slate-500 focus:border-sky-400 focus:ring-sky-400/20',
    button: 'bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold shadow-sm',
    buttonSecondary: 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700/85',
    border: 'border-slate-800/90',
    text: {
      primary: 'text-slate-50',
      secondary: 'text-sky-300',
      muted: 'text-slate-400',
    },
    icon: 'text-sky-400',
    scrollThumb: 'bg-slate-700 hover:bg-slate-600',
  };
}

function getLightStyles(): AIThemeStyles {
  return {
    container: 'bg-white/95 text-slate-900 border-slate-200/90 backdrop-blur-xl',
    header: 'bg-gradient-to-r from-sky-50/95 via-white to-cyan-50/80 border-b border-slate-200/85',
    message: {
      user: 'bg-gradient-to-br from-sky-600 to-blue-600 text-white shadow-sm',
      assistant: 'bg-slate-50/95 text-slate-800 border border-slate-200/85 shadow-xs',
    },
    input: 'bg-slate-50/90 border-slate-300 text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-sky-500 focus:ring-sky-500/20',
    button: 'bg-sky-600 hover:bg-sky-700 text-white shadow-sm',
    buttonSecondary: 'bg-white hover:bg-sky-50/90 text-slate-700 border-slate-200/90 shadow-2xs',
    border: 'border-slate-200/85',
    text: {
      primary: 'text-slate-900',
      secondary: 'text-sky-700',
      muted: 'text-slate-500',
    },
    icon: 'text-sky-600',
    scrollThumb: 'bg-slate-300 hover:bg-slate-400',
  };
}

/**
 * 侧边栏悬浮面板尺寸配置
 */
export const SIDEBAR_SIZES = {
  collapsed: {
    width: '64px',
  },
  expanded: {
    mobile: { width: '100vw', height: '100vh' },
    tablet: { width: '380px', height: '100vh' },
    desktop: { width: '420px', height: '100vh' },
  },
} as const;

/**
 * 面板位置配置
 */
export const PANEL_POSITION = {
  right: 0,
  top: 0,
  height: '100vh',
  zIndex: 50,
} as const;

/**
 * 获取响应式宽度类
 */
export function getResponsiveWidthClasses(): string {
  return `
    w-screen h-screen
    sm:w-[380px] sm:h-screen
    lg:w-[420px] lg:h-screen
  `;
}

/**
 * 头像尺寸映射
 */
export const AVATAR_SIZE_CLASSES: Record<'sm' | 'md' | 'lg' | 'xl', string> = {
  sm: 'h-8 w-8',
  md: 'h-11 w-11',
  lg: 'h-16 w-16',
  xl: 'h-32 w-32',
};

/**
 * 获取头像边框样式
 */
export function getAvatarBorderStyles(): string {
  return 'rounded-full border-2 border-sky-500/35 dark:border-sky-400/45 shadow-md ring-2 ring-sky-500/10 dark:ring-sky-400/15';
}

/**
 * 获取浮动按钮样式
 */
export function getFloatingButtonStyles(isDark: boolean): string {
  const base = 'fixed bottom-20 right-6 z-50 flex h-12 w-12 items-center justify-center rounded-full transition-all duration-300 hover:scale-105';
  const colors = isDark
    ? 'bg-gradient-to-br from-sky-500 to-blue-600 text-white shadow-lg shadow-sky-500/25'
    : 'bg-gradient-to-br from-sky-600 to-blue-600 text-white shadow-lg shadow-sky-600/25';
  return `${base} ${colors}`;
}

/**
 * 获取未读消息角标样式
 */
export function getUnreadBadgeStyles(_isDark: boolean): string {
  return 'absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-xs font-bold text-white shadow-sm';
}

/**
 * 过渡动画配置
 */
export const TRANSITION_CLASSES = {
  panel: 'transition-all duration-300 ease-out',
  button: 'transition-transform duration-200 ease-out',
  message: 'transition-opacity duration-200',
  fadeIn: 'animate-in fade-in slide-in-from-right-4 duration-300',
  slideIn: 'animate-in slide-in-from-right-full duration-300',
  slideOut: 'animate-out slide-out-to-right-full duration-200',
} as const;
