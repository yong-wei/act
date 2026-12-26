/**
 * 浏览器轻量兼容原语与全链路能力检测真源。
 *
 * 1. 假性不兼容（如 AbortSignal.any / AbortSignal.timeout / crypto.randomUUID）：
 *    优先使用原生实现，缺失时退回标准等价实现，对现代浏览器零影响。
 * 2. 真不兼容（缺少底层引擎、图形、压缩流、安全校验或基础运行能力）：
 *    前置检出或按异常精准归类，立即停止无意义重试并给出明确升级浏览器指引，
 *    避免伪装成“排队失败 / 入场连接未就绪 / 网络异常”。
 */

export type BrowserCompatibilityProfile = 'platform' | 'classroom' | 'simulation';

export type BrowserCapabilityKey =
  | 'fetch'
  | 'abort-controller'
  | 'object-has-own'
  | 'structured-clone'
  | 'url'
  | 'wasm'
  | 'worker'
  | 'indexeddb'
  | 'compression'
  | 'crypto-subtle'
  | 'webgl';

export interface BrowserCapabilityCheckItem {
  key: BrowserCapabilityKey;
  label: string;
  supported: boolean;
}

export interface BrowserCompatibilityReport {
  supported: boolean;
  profile: BrowserCompatibilityProfile;
  missing: BrowserCapabilityKey[];
  missingLabels: string[];
  checks: BrowserCapabilityCheckItem[];
  headline: string;
  advice: string;
  message: string;
  insecureContext: boolean;
}

export interface BrowserCapabilityEnv {
  fetch?: unknown;
  AbortController?: unknown;
  Object?: { hasOwn?: unknown };
  structuredClone?: unknown;
  URL?: unknown;
  WebAssembly?: { instantiate?: unknown } | null;
  Worker?: unknown;
  indexedDB?: unknown;
  CompressionStream?: unknown;
  DecompressionStream?: unknown;
  crypto?: {
    subtle?: { digest?: unknown } | null;
    randomUUID?: unknown;
    getRandomValues?: unknown;
  } | null;
  WebGL2RenderingContext?: unknown;
  WebGLRenderingContext?: unknown;
  isSecureContext?: unknown;
}

export interface TimeoutSignalHandle {
  signal: AbortSignal;
  cleanup: () => void;
}

export const BROWSER_UPGRADE_ADVICE =
  '请升级当前浏览器，或改用最新版 Edge、Firefox 或 Chrome 后重新访问。';

export const BROWSER_INSECURE_CONTEXT_ADVICE =
  '当前页面未处于安全连接环境（HTTPS），请通过 HTTPS 地址访问；若仍提示不支持，请升级浏览器或改用最新版 Edge、Firefox 或 Chrome。';

const PROFILE_HEADLINE: Record<BrowserCompatibilityProfile, string> = {
  platform: '当前浏览器版本过低或缺少必要能力，暂无法正常使用平台功能。',
  classroom: '当前浏览器版本过低或缺少必要能力，暂无法正常进入互动课堂。',
  simulation: '当前浏览器版本过低或缺少必要能力，暂无法运行虚拟仿真实验。',
};

const CAPABILITY_LABELS: Record<BrowserCapabilityKey, string> = {
  fetch: '网络请求接口',
  'abort-controller': '请求取消控制',
  'object-has-own': '基础脚本运行环境',
  'structured-clone': '结构化数据处理',
  url: '网址解析能力',
  wasm: '本地数值计算环境',
  worker: '后台计算线程',
  indexeddb: '浏览器本地实验存档',
  compression: '实验数据压缩与解压',
  'crypto-subtle': '安全数据校验能力',
  webgl: '三维图形渲染能力',
};

const PLATFORM_CAPABILITIES: readonly BrowserCapabilityKey[] = [
  'fetch',
  'abort-controller',
  'object-has-own',
  'structured-clone',
  'url',
];

const SIMULATION_CAPABILITIES: readonly BrowserCapabilityKey[] = [
  ...PLATFORM_CAPABILITIES,
  'wasm',
  'worker',
  'indexeddb',
  'compression',
  'crypto-subtle',
  'webgl',
];

const PROFILE_CAPABILITIES: Record<BrowserCompatibilityProfile, readonly BrowserCapabilityKey[]> = {
  platform: PLATFORM_CAPABILITIES,
  classroom: PLATFORM_CAPABILITIES,
  simulation: SIMULATION_CAPABILITIES,
};

function testCapability(key: BrowserCapabilityKey, env: BrowserCapabilityEnv): boolean {
  switch (key) {
    case 'fetch':
      return typeof env.fetch === 'function';
    case 'abort-controller':
      return typeof env.AbortController === 'function';
    case 'object-has-own':
      return typeof (env.Object ?? Object).hasOwn === 'function';
    case 'structured-clone':
      return typeof env.structuredClone === 'function';
    case 'url':
      return typeof env.URL === 'function';
    case 'wasm':
      return Boolean(env.WebAssembly && typeof env.WebAssembly.instantiate === 'function');
    case 'worker':
      return typeof env.Worker === 'function';
    case 'indexeddb':
      return env.indexedDB !== undefined && env.indexedDB !== null;
    case 'compression':
      return typeof env.CompressionStream === 'function' && typeof env.DecompressionStream === 'function';
    case 'crypto-subtle':
      return Boolean(env.crypto?.subtle && typeof env.crypto.subtle.digest === 'function');
    case 'webgl':
      return typeof env.WebGL2RenderingContext === 'function' || typeof env.WebGLRenderingContext === 'function';
  }
}

function buildCompatibilityMessage(
  profile: BrowserCompatibilityProfile,
  missing: readonly BrowserCapabilityKey[],
  insecureContext: boolean,
): { headline: string; advice: string; message: string } {
  const headline = PROFILE_HEADLINE[profile];
  const onlyCryptoMissing = missing.length === 1 && missing[0] === 'crypto-subtle';
  const advice = insecureContext && onlyCryptoMissing
    ? BROWSER_INSECURE_CONTEXT_ADVICE
    : BROWSER_UPGRADE_ADVICE;
  return {
    headline,
    advice,
    message: `${headline}${advice}`,
  };
}

export class BrowserCompatibilityError extends Error {
  readonly profile: BrowserCompatibilityProfile;
  readonly missing: readonly BrowserCapabilityKey[];
  readonly missingLabels: readonly string[];
  readonly headline: string;
  readonly advice: string;

  constructor(
    profile: BrowserCompatibilityProfile,
    missing: readonly BrowserCapabilityKey[],
    options?: { insecureContext?: boolean; cause?: unknown },
  ) {
    const insecureContext = Boolean(options?.insecureContext);
    const { headline, advice, message } = buildCompatibilityMessage(profile, missing, insecureContext);
    super(message);
    this.name = 'BrowserCompatibilityError';
    this.profile = profile;
    this.missing = [...missing];
    this.missingLabels = missing.map((key) => CAPABILITY_LABELS[key]);
    this.headline = headline;
    this.advice = advice;
    if (options?.cause !== undefined) {
      (this as { cause?: unknown }).cause = options.cause;
    }
  }
}

export function isBrowserCompatibilityError(error: unknown): error is BrowserCompatibilityError {
  return error instanceof BrowserCompatibilityError
    || (error instanceof Error && error.name === 'BrowserCompatibilityError');
}

export function checkBrowserCompatibility(
  profile: BrowserCompatibilityProfile,
  env: BrowserCapabilityEnv = globalThis as unknown as BrowserCapabilityEnv,
  requiredKeys?: readonly BrowserCapabilityKey[],
): BrowserCompatibilityReport {
  const keys = requiredKeys ?? PROFILE_CAPABILITIES[profile];
  const checks: BrowserCapabilityCheckItem[] = keys.map((key) => ({
    key,
    label: CAPABILITY_LABELS[key],
    supported: testCapability(key, env),
  }));
  const missing = checks.filter((item) => !item.supported).map((item) => item.key);
  const missingLabels = checks.filter((item) => !item.supported).map((item) => item.label);
  const insecureContext = env.isSecureContext === false;
  const { headline, advice, message } = buildCompatibilityMessage(profile, missing, insecureContext);
  return {
    supported: missing.length === 0,
    profile,
    missing,
    missingLabels,
    checks,
    headline,
    advice,
    message,
    insecureContext,
  };
}

export function assertBrowserCapabilities(
  profile: BrowserCompatibilityProfile,
  requiredKeys?: readonly BrowserCapabilityKey[],
  env: BrowserCapabilityEnv = globalThis as unknown as BrowserCapabilityEnv,
): void {
  const report = checkBrowserCompatibility(profile, env, requiredKeys);
  if (!report.supported) {
    throw new BrowserCompatibilityError(profile, report.missing, {
      insecureContext: report.insecureContext,
    });
  }
}

const NETWORK_TYPE_ERROR_PATTERN =
  /failed to fetch|fetch failed|networkerror|load failed|err_(?:failed|network|connection)|aborted|timeout/i;

const COMPATIBILITY_ERROR_PATTERN =
  /abortsignal(?:\.(?:any|timeout))?|abortcontroller|compressionstream|decompressionstream|crypto\.subtle|randomuuid|structuredclone|object\.hasown|webassembly|indexeddb|resizeobserver|is not a function|is not defined|is not a constructor|cannot read properties of undefined \(reading '(?:any|timeout|digest|randomuuid)'\)/i;

/**
 * 在关键 catch 边界区分“浏览器缺能力”与“网络/服务端临时故障”。
 * 普通网络错误（如 Failed to fetch / NetworkError / TimeoutError）返回 null，
 * 仅在明确命中浏览器兼容错误时返回可直接展示给用户的中文升级指引。
 */
export function classifyBrowserCompatibilityFailure(
  error: unknown,
  profile: BrowserCompatibilityProfile = 'platform',
): { headline: string; advice: string; message: string; missingLabels: readonly string[] } | null {
  if (isBrowserCompatibilityError(error)) {
    return {
      headline: error.headline,
      advice: error.advice,
      message: error.message,
      missingLabels: error.missingLabels,
    };
  }
  if (!(error instanceof TypeError) && !(error instanceof ReferenceError)) {
    return null;
  }
  const rawMessage = error.message || '';
  if (NETWORK_TYPE_ERROR_PATTERN.test(rawMessage)) {
    return null;
  }
  if (!COMPATIBILITY_ERROR_PATTERN.test(rawMessage)) {
    return null;
  }
  const headline = PROFILE_HEADLINE[profile];
  return {
    headline,
    advice: BROWSER_UPGRADE_ADVICE,
    message: `${headline}${BROWSER_UPGRADE_ADVICE}`,
    missingLabels: [],
  };
}

function createTimeoutAbortReason(): Error {
  if (typeof DOMException === 'function') {
    return new DOMException('The operation timed out.', 'TimeoutError');
  }
  const error = new Error('The operation timed out.');
  error.name = 'TimeoutError';
  return error;
}

/**
 * 轻量兼容的请求超时/取消信号构造器：
 * - 新版浏览器优先复用原生 AbortSignal.timeout / AbortSignal.any；
 * - Chrome < 116 / Safari < 17.4 / Firefox < 124 自动回退到标准 AbortController + setTimeout；
 * - 调用方应在 finally 中执行 cleanup() 释放定时器与事件监听。
 */
export function createTimeoutSignal(
  timeoutMs: number,
  parentSignals?: ReadonlyArray<AbortSignal | null | undefined>,
): TimeoutSignalHandle {
  const parents = (parentSignals ?? []).filter((signal): signal is AbortSignal => Boolean(signal));
  const nativeSignalCtor = typeof AbortSignal !== 'undefined'
    ? (AbortSignal as typeof AbortSignal & {
        any?: (signals: AbortSignal[]) => AbortSignal;
        timeout?: (ms: number) => AbortSignal;
      })
    : undefined;

  if (parents.length === 0 && typeof nativeSignalCtor?.timeout === 'function') {
    return {
      signal: nativeSignalCtor.timeout(timeoutMs),
      cleanup: () => {},
    };
  }

  if (
    parents.length > 0
    && typeof nativeSignalCtor?.any === 'function'
    && typeof nativeSignalCtor?.timeout === 'function'
  ) {
    return {
      signal: nativeSignalCtor.any([...parents, nativeSignalCtor.timeout(timeoutMs)]),
      cleanup: () => {},
    };
  }

  if (typeof AbortController !== 'function') {
    throw new BrowserCompatibilityError('platform', ['abort-controller']);
  }

  const controller = new AbortController();
  for (const parent of parents) {
    if (parent.aborted) {
      controller.abort(parent.reason);
      return { signal: controller.signal, cleanup: () => {} };
    }
  }

  let cleaned = false;
  const listeners: Array<{ parent: AbortSignal; listener: () => void }> = [];

  const cleanup = () => {
    if (cleaned) return;
    cleaned = true;
    clearTimeout(timer);
    for (const { parent, listener } of listeners) {
      parent.removeEventListener('abort', listener);
    }
    listeners.length = 0;
  };

  const timer = setTimeout(() => {
    cleanup();
    if (!controller.signal.aborted) {
      controller.abort(createTimeoutAbortReason());
    }
  }, timeoutMs);

  for (const parent of parents) {
    const listener = () => {
      cleanup();
      if (!controller.signal.aborted) {
        controller.abort(parent.reason);
      }
    };
    listeners.push({ parent, listener });
    parent.addEventListener('abort', listener, { once: true });
  }

  return { signal: controller.signal, cleanup };
}

/**
 * 轻量兼容 UUID v4 生成器：优先使用 crypto.randomUUID，
 * 在旧版浏览器或非安全上下文回退到 crypto.getRandomValues 生成符合 RFC 4122 的 UUID v4。
 */
export function createBrowserUuid(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.randomUUID === 'function') {
    return cryptoObj.randomUUID();
  }
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(16);
    cryptoObj.getRandomValues(bytes);
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;
    const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0'));
    return `${hex.slice(0, 4).join('')}-${hex.slice(4, 6).join('')}-${hex.slice(6, 8).join('')}-${hex.slice(8, 10).join('')}-${hex.slice(10, 16).join('')}`;
  }
  throw new BrowserCompatibilityError('platform', ['crypto-subtle']);
}

export const BROWSER_COMPAT_BANNER_ID = 'act-browser-compat-banner';

/**
 * 极简 ES5 早期兜底脚本（注入 RootLayout <head>）：
 * 当极旧浏览器连主前端包都无法解析时，直接通过纯 DOM API 在页面顶部展示升级浏览器提示，
 * 不使用 innerHTML、不含任何 ES6+ 语法，也不包含脚本闭合标签。
 */
export function buildBrowserCompatInitScript(): string {
  const bannerId = BROWSER_COMPAT_BANNER_ID;
  const noticeText =
    '当前浏览器版本过低，部分页面或虚拟仿真可能无法正常打开。请升级当前浏览器，或改用最新版 Edge、Firefox 或 Chrome 后重新访问。';
  return (
    '(function(){try{'
    + 'var ok=typeof window!=="undefined"'
    + '&&typeof window.fetch==="function"'
    + '&&typeof window.AbortController==="function"'
    + '&&typeof window.Promise==="function"'
    + '&&typeof Object.hasOwn==="function"'
    + '&&typeof window.structuredClone==="function"'
    + '&&typeof window.URL==="function";'
    + 'if(ok){return;}'
    + 'var show=function(){'
    + 'if(!document.body||document.getElementById("' + bannerId + '")){return;}'
    + 'var bar=document.createElement("div");'
    + 'bar.id="' + bannerId + '";'
    + 'bar.setAttribute("role","alert");'
    + 'bar.style.cssText="position:relative;z-index:2147483647;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;background:#7c2d12;color:#fffbeb;font:14px/1.6 system-ui,-apple-system,sans-serif;border-bottom:1px solid #f59e0b;";'
    + 'var text=document.createElement("span");'
    + 'text.textContent="' + noticeText + '";'
    + 'var close=document.createElement("button");'
    + 'close.type="button";'
    + 'close.textContent="知道了";'
    + 'close.style.cssText="flex-shrink:0;padding:4px 10px;border:1px solid rgba(255,251,235,0.5);border-radius:4px;background:transparent;color:#fffbeb;cursor:pointer;font-size:12px;";'
    + 'close.onclick=function(){if(bar.parentNode){bar.parentNode.removeChild(bar);}};'
    + 'bar.appendChild(text);'
    + 'bar.appendChild(close);'
    + 'document.body.insertBefore(bar,document.body.firstChild);'
    + '};'
    + 'if(document.readyState==="loading"){document.addEventListener("DOMContentLoaded",show);}else{show();}'
    + '}catch(_e){}})();'
  );
}
