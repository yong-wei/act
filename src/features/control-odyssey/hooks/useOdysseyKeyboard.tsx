'use client';

import { useCallback, useEffect, useRef } from 'react';
import type { GameState } from '@/resources/interactive-learning/control-odyssey/store/game-store';

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || typeof target !== 'object') return false;
  const el = target as HTMLElement;
  const tag = el.tagName?.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
    return true;
  }
  return Boolean(el.isContentEditable);
}

interface UseOdysseyKeyboardOptions {
  enabled: boolean;
  gameState: GameState;
  modalOpen?: boolean;
  onStart: () => void;
  onTogglePause: () => void;
  onRestart: () => void;
  onToggleLiveTuning: () => void;
  onToggleFullscreen?: () => void;
  onToggleScope?: () => void;
}

export function useOdysseyKeyboard({
  enabled,
  gameState,
  modalOpen = false,
  onStart,
  onTogglePause,
  onRestart,
  onToggleLiveTuning,
  onToggleFullscreen,
  onToggleScope,
}: UseOdysseyKeyboardOptions) {
  const keyInputRef = useRef({ up: false, down: false });
  const touchCommandRef = useRef<-1 | 0 | 1>(0);
  const latestRef = useRef({
    enabled,
    gameState,
    modalOpen,
    onStart,
    onTogglePause,
    onRestart,
    onToggleLiveTuning,
    onToggleFullscreen,
    onToggleScope,
  });
  latestRef.current = {
    enabled,
    gameState,
    modalOpen,
    onStart,
    onTogglePause,
    onRestart,
    onToggleLiveTuning,
    onToggleFullscreen,
    onToggleScope,
  };

  useEffect(() => {
    if (!enabled) {
      keyInputRef.current = { up: false, down: false };
      touchCommandRef.current = 0;
    }
  }, [enabled]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const ctx = latestRef.current;
      if (!ctx.enabled) return;
      if (isEditableElement(e.target)) return;

      const key = e.key;
      const lower = key.toLowerCase();

      if (key === 'ArrowUp' || lower === 'w') {
        e.preventDefault();
        if (!e.repeat) keyInputRef.current.up = true;
        return;
      }
      if (key === 'ArrowDown' || lower === 's') {
        e.preventDefault();
        if (!e.repeat) keyInputRef.current.down = true;
        return;
      }

      if (e.repeat) return;

      if (key === ' ') {
        if (ctx.gameState === 'IDLE' || ctx.gameState === 'PAUSED') {
          e.preventDefault();
          ctx.onStart();
        }
        return;
      }

      if (lower === 'p' || (key === 'Escape' && (typeof document === 'undefined' || !document.fullscreenElement))) {
        if (!ctx.modalOpen && (ctx.gameState === 'RUNNING' || ctx.gameState === 'PAUSED')) {
          e.preventDefault();
          ctx.onTogglePause();
        }
        return;
      }

      if (lower === 'r') {
        if (!ctx.modalOpen || ctx.gameState === 'GAME_OVER' || ctx.gameState === 'VICTORY') {
          e.preventDefault();
          ctx.onRestart();
        }
        return;
      }

      if (lower === 't') {
        if (ctx.gameState === 'IDLE' || ctx.gameState === 'RUNNING' || ctx.gameState === 'PAUSED') {
          e.preventDefault();
          ctx.onToggleLiveTuning();
        }
        return;
      }

      if (lower === 'f' && ctx.onToggleFullscreen) {
        e.preventDefault();
        ctx.onToggleFullscreen();
        return;
      }

      if (lower === 'o' && ctx.onToggleScope) {
        if (ctx.gameState === 'IDLE' || ctx.gameState === 'RUNNING' || ctx.gameState === 'PAUSED') {
          e.preventDefault();
          ctx.onToggleScope();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const key = e.key;
      const lower = key.toLowerCase();
      if (key === 'ArrowUp' || lower === 'w') {
        keyInputRef.current.up = false;
      }
      if (key === 'ArrowDown' || lower === 's') {
        keyInputRef.current.down = false;
      }
    };

    const handleWindowBlur = () => {
      keyInputRef.current = { up: false, down: false };
      touchCommandRef.current = 0;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, []);

  const setTouchCommand = useCallback((cmd: -1 | 0 | 1) => {
    touchCommandRef.current = cmd;
  }, []);

  const readCommand = useCallback((): -1 | 0 | 1 => {
    if (touchCommandRef.current !== 0) {
      return touchCommandRef.current;
    }
    const delta = Number(keyInputRef.current.down) - Number(keyInputRef.current.up);
    if (delta > 0) return 1;
    if (delta < 0) return -1;
    return 0;
  }, []);

  const resetInputs = useCallback(() => {
    keyInputRef.current = { up: false, down: false };
    touchCommandRef.current = 0;
  }, []);

  return {
    readCommand,
    setTouchCommand,
    resetInputs,
  };
}
