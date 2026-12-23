import { BROWSER_VESSEL_PACKS } from './vessel-pack-manifest.generated';

export interface BrowserVesselPackWaveEntry {
  readonly firstOrderMetadataHash: string;
  readonly firstOrderMetadata: string;
  readonly dataUrl: URL;
  readonly dataSha256: string;
  readonly dataBytes: number;
  readonly loadingRatio?: number;
  readonly waterDepthM?: number;
}

export interface BrowserVesselPackEntry {
  readonly vessel: string;
  readonly modelVersion: string;
  readonly packUrl: URL;
  readonly packSha256: string;
  readonly packBytes: number;
  readonly baselineLoadingRatio?: number;
  readonly defaultWaterDepthM?: number;
  readonly waves: readonly BrowserVesselPackWaveEntry[];
}

export interface BrowserVesselPackBundle {
  readonly packBundleJson: string;
  readonly firstOrderMetadata?: string;
  readonly firstOrderData?: Uint8Array<ArrayBuffer>;
}

export interface BrowserVesselPackQuery {
  vessel?: string;
  parameterVersion?: string;
  loadingRatio?: number;
  waterDepthM?: number;
  berth?: { stopLineNorthM: number; initialBowDistanceM: number };
}

type NodeReadFileUrlFn = (url: URL) => Promise<Uint8Array>;

const pending = new Map<string, Promise<Uint8Array<ArrayBuffer>>>();
const textDecoder = new TextDecoder();

export function resolveBrowserVesselPackDescriptor(
  configuration: BrowserVesselPackQuery,
): { entry: BrowserVesselPackEntry; wave?: BrowserVesselPackWaveEntry } | undefined {
  const vessel = configuration.vessel;
  const modelVersion = configuration.parameterVersion;
  if (!vessel || !modelVersion) return undefined;
  const entry = (BROWSER_VESSEL_PACKS as readonly BrowserVesselPackEntry[]).find(
    (candidate) => candidate.vessel === vessel && candidate.modelVersion === modelVersion,
  );
  if (!entry) return undefined;
  if (entry.waves.length === 0) {
    return { entry };
  }
  if (
    entry.waves.length === 1
    && entry.waves[0].loadingRatio === undefined
    && entry.waves[0].waterDepthM === undefined
  ) {
    return { entry, wave: entry.waves[0] };
  }
  const isLngBerth = vessel === 'lng-changheng' && configuration.berth !== undefined;
  if (
    isLngBerth
    && configuration.waterDepthM !== undefined
    && Math.abs(configuration.waterDepthM - 40) > 1e-8
  ) {
    return { entry };
  }
  const depth = isLngBerth ? 40 : (configuration.waterDepthM ?? entry.defaultWaterDepthM);
  const ratio = configuration.loadingRatio ?? entry.baselineLoadingRatio;
  if (depth === undefined || ratio === undefined || !Number.isFinite(depth) || !Number.isFinite(ratio)) {
    return { entry };
  }
  const wave = entry.waves.find(
    (candidate) =>
      candidate.loadingRatio !== undefined
      && candidate.waterDepthM !== undefined
      && Math.abs(candidate.loadingRatio - ratio) < 1e-12
      && Math.abs(candidate.waterDepthM - depth) < 1e-8,
  );
  return { entry, wave };
}

async function verifyAssetBytes(
  raw: Uint8Array,
  expectedSha256: string,
  expectedBytes: number,
  label: string,
): Promise<Uint8Array<ArrayBuffer>> {
  if (raw.byteLength !== expectedBytes) {
    throw new Error(`${label}长度不一致。`);
  }
  const buffer = new ArrayBuffer(raw.byteLength);
  const bytes = new Uint8Array(buffer);
  bytes.set(raw);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const actual = Array.from(new Uint8Array(digest), (value) => value.toString(16).padStart(2, '0')).join('');
  if (actual !== expectedSha256) {
    throw new Error(`${label}校验失败，请重新加载。`);
  }
  return bytes;
}

async function readBinaryAsset(
  url: URL,
  expectedSha256: string,
  expectedBytes: number,
  label: string,
): Promise<Uint8Array<ArrayBuffer>> {
  let promise = pending.get(expectedSha256);
  if (!promise) {
    promise = (async () => {
      let raw: Uint8Array;
      if (url.protocol === 'file:') {
        const nodeReader = (globalThis as { __ACT_NODE_READ_FILE_URL__?: NodeReadFileUrlFn })
          .__ACT_NODE_READ_FILE_URL__;
        if (!nodeReader) {
          throw new Error('Node 运行时缺少本地船舶参数包读取器。');
        }
        raw = await nodeReader(url);
      } else {
        const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
        if (!response.ok) {
          throw new Error(`${label}加载失败（${response.status}）。`);
        }
        raw = new Uint8Array(await response.arrayBuffer());
      }
      return verifyAssetBytes(raw, expectedSha256, expectedBytes, label);
    })();
    pending.set(expectedSha256, promise);
    void promise.catch(() => pending.delete(expectedSha256));
  }
  return promise;
}

export async function loadBrowserVesselPackBundle(
  configuration: BrowserVesselPackQuery,
): Promise<BrowserVesselPackBundle | undefined> {
  const descriptor = resolveBrowserVesselPackDescriptor(configuration);
  if (!descriptor) return undefined;
  const { entry, wave } = descriptor;
  const [packBytes, waveBytes] = await Promise.all([
    readBinaryAsset(entry.packUrl, entry.packSha256, entry.packBytes, '船舶参数包'),
    wave
      ? readBinaryAsset(wave.dataUrl, wave.dataSha256, wave.dataBytes, '一阶波浪数据')
      : Promise.resolve(undefined),
  ]);
  return {
    packBundleJson: textDecoder.decode(packBytes),
    firstOrderMetadata: wave?.firstOrderMetadata,
    firstOrderData: waveBytes,
  };
}

export async function preloadBrowserVesselPackBundle(
  configuration: BrowserVesselPackQuery,
): Promise<void> {
  await loadBrowserVesselPackBundle(configuration);
}
