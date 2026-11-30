export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME === 'edge') return;
  const { loadPathAssetIndex } = await import(
    '@/features/learning-path-v2/index-loader'
  );
  loadPathAssetIndex();
}
