let degradedToMemory = false;
const degradedListeners = new Set<() => void>();

export function isLocalEvidenceDegraded(): boolean {
  return degradedToMemory;
}

export function subscribeLocalEvidenceDegraded(listener: () => void): () => void {
  degradedListeners.add(listener);
  if (degradedToMemory) {
    try {
      listener();
    } catch {
      // ignore listener error
    }
  }
  return () => {
    degradedListeners.delete(listener);
  };
}

export function markLocalEvidenceDegraded(): void {
  if (!degradedToMemory) {
    degradedToMemory = true;
  }
  for (const listener of degradedListeners) {
    try {
      listener();
    } catch {
      // ignore listener error
    }
  }
}

export function resetLocalEvidenceHealthForTest(): void {
  degradedToMemory = false;
  degradedListeners.clear();
}
