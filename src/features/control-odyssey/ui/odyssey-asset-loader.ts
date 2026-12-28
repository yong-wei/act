'use client';

import type { SeaSectorId } from '@/features/control-odyssey/domain/public-api';
import {
  ODYSSEY_HERO_ART_SRC,
  SECTOR_ART_BUNDLES,
  SUBMERSIBLE_EVOLUTIONS,
  SUBMERSIBLE_MODULE_SPRITES,
} from './odyssey-art-manifest';

interface CachedAsset {
  status: 'loading' | 'loaded' | 'error';
  image: HTMLImageElement | null;
}

const assetCache = new Map<string, CachedAsset>();
const readyListeners = new Set<() => void>();

function notifyAssetListeners() {
  for (const listener of readyListeners) {
    try {
      listener();
    } catch {
      // ignore listener errors
    }
  }
}

export function subscribeOdysseyAssetReady(listener: () => void): () => void {
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

export function loadOdysseyImage(src: string): HTMLImageElement | null {
  if (!src || typeof window === 'undefined' || typeof Image === 'undefined') {
    return null;
  }
  const existing = assetCache.get(src);
  if (existing) {
    return existing.status === 'loaded' ? existing.image : null;
  }

  const img = new Image();
  img.decoding = 'async';
  const entry: CachedAsset = { status: 'loading', image: img };
  assetCache.set(src, entry);

  img.onload = () => {
    entry.status = 'loaded';
    notifyAssetListeners();
  };
  img.onerror = () => {
    entry.status = 'error';
    entry.image = null;
  };
  img.src = src;
  return img.complete && img.naturalWidth > 0 ? img : null;
}

export function getLoadedOdysseyImage(src: string | null | undefined): HTMLImageElement | null {
  if (!src) return null;
  const existing = assetCache.get(src);
  if (existing?.status === 'loaded' && existing.image && existing.image.naturalWidth > 0) {
    return existing.image;
  }
  if (!existing) {
    return loadOdysseyImage(src);
  }
  return null;
}

export function preloadOdysseySubmersibleAssets(): void {
  if (typeof window === 'undefined') return;
  for (const evo of SUBMERSIBLE_EVOLUTIONS) {
    loadOdysseyImage(evo.hullSprite);
  }
  for (const src of Object.values(SUBMERSIBLE_MODULE_SPRITES)) {
    loadOdysseyImage(src);
  }
  loadOdysseyImage(ODYSSEY_HERO_ART_SRC);
}

export function preloadOdysseySectorAssets(sectorId: SeaSectorId): void {
  if (typeof window === 'undefined') return;
  const bundle = SECTOR_ART_BUNDLES[sectorId];
  if (!bundle) return;
  loadOdysseyImage(bundle.background);
  loadOdysseyImage(bundle.rockTexture);
  for (const src of bundle.wallProps) {
    loadOdysseyImage(src);
  }
  for (const src of bundle.creatureSprites) {
    loadOdysseyImage(src);
  }
  if (bundle.ceilingProps) {
    for (const src of bundle.ceilingProps) {
      loadOdysseyImage(src);
    }
  }
  if (bundle.landmarkProp) {
    loadOdysseyImage(bundle.landmarkProp);
  }
}
