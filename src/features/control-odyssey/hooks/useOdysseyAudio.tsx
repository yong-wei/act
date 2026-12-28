'use client';

import { useCallback, useEffect, useRef } from 'react';
import { useGameStore } from '@/resources/interactive-learning/control-odyssey/store/game-store';

export function useOdysseyAudio() {
  const isMuted = useGameStore((state) => state.isMuted);
  const setMuted = useGameStore((state) => state.setMuted);

  const ctxRef = useRef<AudioContext | null>(null);
  const lastWallWarningAtRef = useRef(0);
  const lastDisturbanceAtRef = useRef(0);
  const mutedRef = useRef(isMuted);
  mutedRef.current = isMuted;

  useEffect(() => {
    return () => {
      const ctx = ctxRef.current;
      ctxRef.current = null;
      if (ctx && typeof ctx.close === 'function' && ctx.state !== 'closed') {
        void ctx.close().catch(() => undefined);
      }
    };
  }, []);

  const ensureContext = useCallback((): AudioContext | null => {
    if (mutedRef.current || typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext
      || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      ctxRef.current = new AudioCtx();
    }
    if (ctxRef.current.state === 'suspended') {
      void ctxRef.current.resume().catch(() => undefined);
    }
    return ctxRef.current;
  }, []);

  const playTone = useCallback(
    (
      freqStart: number,
      freqEnd: number,
      durationSec: number,
      gainPeak: number,
      type: OscillatorType = 'sine',
      delaySec = 0,
    ) => {
      const ctx = ensureContext();
      if (!ctx) return;
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freqStart, now);
      if (freqEnd !== freqStart) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqEnd), now + durationSec);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + Math.min(0.02, durationSec * 0.25));
      gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    },
    [ensureContext],
  );

  const playLaunch = useCallback(() => {
    playTone(320, 680, 0.28, 0.07, 'sine');
    playTone(680, 960, 0.22, 0.04, 'triangle', 0.14);
  }, [playTone]);

  const playStepBeacon = useCallback(() => {
    playTone(587.33, 880, 0.14, 0.045, 'sine');
  }, [playTone]);

  const playWallWarning = useCallback(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastWallWarningAtRef.current < 420) return;
    lastWallWarningAtRef.current = now;
    playTone(220, 180, 0.11, 0.05, 'triangle');
  }, [playTone]);

  const playDisturbance = useCallback(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (now - lastDisturbanceAtRef.current < 900) return;
    lastDisturbanceAtRef.current = now;
    playTone(110, 82, 0.26, 0.035, 'sawtooth');
  }, [playTone]);

  const playCrash = useCallback(() => {
    playTone(160, 42, 0.34, 0.12, 'sawtooth');
    playTone(90, 35, 0.42, 0.1, 'triangle', 0.03);
  }, [playTone]);

  const playVictory = useCallback(() => {
    const chord = [523.25, 659.25, 783.99, 987.77, 1174.66];
    chord.forEach((freq, idx) => {
      playTone(freq, freq * 1.005, 0.45, 0.045, 'sine', idx * 0.065);
    });
  }, [playTone]);

  const toggleMute = useCallback(() => {
    setMuted(!mutedRef.current);
  }, [setMuted]);

  return {
    isMuted,
    toggleMute,
    playLaunch,
    playStepBeacon,
    playWallWarning,
    playDisturbance,
    playCrash,
    playVictory,
  };
}
