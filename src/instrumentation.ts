export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  try {
    const { loadPathAssetIndex } = await import(
      '@/features/learning-path-v2/index-loader'
    );
    loadPathAssetIndex();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `[instrumentation] learning-path asset index warmup skipped (will retry lazily on request): ${message}`,
    );
  }
}
