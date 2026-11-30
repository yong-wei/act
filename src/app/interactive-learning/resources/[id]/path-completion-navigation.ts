export function resolveAdaptivePathCompletionContinueHref(input: {
  payload?: unknown;
  currentHref?: string;
  fallbackHref: string;
}): string {
  const candidate = input.fallbackHref?.trim() ?? '';
  if (candidate.startsWith('/') && !candidate.startsWith('//')) {
    return candidate;
  }
  return '/learning-path';
}
