/**
 * 确定性洗牌工具：基于 FNV-1a 哈希与 Mulberry32 PRNG，
 * 保证同一学生同一轮次同一步骤的选项顺序在刷新后保持一致，
 * 而不同学生或不同轮次呈现不同初始顺序，防止背诵固定位置。
 */

export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function deterministicShuffle<T>(items: readonly T[], seed: string): T[] {
  const result = [...items];
  if (result.length <= 1 || !seed) return result;
  const rng = mulberry32(fnv1a32(seed));
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}
