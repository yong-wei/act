const path = require('node:path');
const pkg = require('./package.json');
const legacyRasterRedirects = require('./scripts/assets/legacy-raster-redirects.json');

const buildFilesystemRoot = process.env.ACT_NEXT_BUILD_FILESYSTEM_ROOT;

function publicStaticAssetPrefix() {
  const origin = process.env.ACT_PUBLIC_NEXT_STATIC_ORIGIN;
  if (!origin) return '';
  const target = new URL(origin);
  if (target.protocol !== 'https:' || target.origin !== origin) {
    throw new Error('ACT_PUBLIC_NEXT_STATIC_ORIGIN must be a bare HTTPS origin');
  }
  const revision = process.env.APP_REVISION;
  if (!revision || !/^[0-9a-f]{40}$/.test(revision)) {
    throw new Error('ACT_PUBLIC_NEXT_STATIC_ORIGIN requires a full APP_REVISION');
  }
  return `${target.origin}/app-static/${revision}`;
}

const staticAssetPrefix = publicStaticAssetPrefix();
const workerAssetPrefix = staticAssetPrefix ? new URL(staticAssetPrefix).pathname : undefined;

const runtimeCatalogTraceIncludes = [
  './course-content/runtime/resource-governance/adaptive-assessment-item-catalog-items.jsonl',
  './course-content/runtime/resource-governance/assessment-item-semantic-review-snapshots.jsonl',
];

const sealedEnvelopeRegistryTraceIncludes = [
  './course-content/authoring/knowledge/cutover/envelopes/actkg-composite-envelope-registry.json',
];

// Runtime evidence is mounted separately. Deployment archives are host-only.
const hostOnlyTraceExcludes = ['./data/simulation-evidence/**/*', './deploy/images/**/*'];
const contentTraceExcludes = [
  ...hostOnlyTraceExcludes,
  './course-content/authoring/lessons/**/*',
  './course-content/authoring/knowledge/**/*',
  ...sealedEnvelopeRegistryTraceIncludes.map((entry) => `!${entry}`),
  './course-content/authoring/shared/**/*',
  '!./course-content/authoring/shared/lesson-id-map.json',
  './course-content/runtime/**/*',
  ...runtimeCatalogTraceIncludes.map((entry) => `!${entry}`),
  './course-content/.codex/**/*',
  './course-content/docs/**/*',
  './course-content/notes/**/*',
  './course-content/questions/**/*',
  './course-content/resource-library/**/*',
  './course-content/scripts/**/*',
  './course-content/slides-ref/**/*',
  './course-content/syllabus-refactor/**/*',
  './course-content/tests/**/*',
  './course-content/AGENTS.override.md',
  './course-content/CLAUDE.md',
  './course-content/README.md',
  './docs/**/*',
  './generated-images/**/*',
  './openspec/**/*',
  './rust/**/*',
  './tests/**/*',
  './.codex/**/*',
  './.wolf/**/*',
  './course-content/authoring/resources/**/*',
  './image/**/*',
  './var/**/*',
  './evaluate/**/*',
  './.logs/**/*',
  './public/assets/model-releases/**/*',
]

/** @type {import('next').NextConfig} */
const nextConfig = {
  env: {
    NEXT_PUBLIC_APP_VERSION: pkg.version,
  },
  assetPrefix: staticAssetPrefix,
  allowedDevOrigins: ['127.0.0.1'],
  experimental: {
    cpus: 2,
    turbopackWorkerAssetPrefix: workerAssetPrefix,
  },
  turbopack: {
    ...(buildFilesystemRoot ? { root: buildFilesystemRoot } : {}),
    resolveAlias: {
      three: './src/lib/three-runtime-compat.ts',
      // 兼容层基于 three/src；WebGPU/TSL 入口必须同源，否则 three.core 构建会成为第二份 Three 实例。
      'three/webgpu': 'three/src/Three.WebGPU.js',
      'three/tsl': 'three/src/Three.TSL.js',
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
      {
        protocol: 'https',
        hostname: 'localhost',
      },
    ],
  },
  output: 'standalone',
  async redirects() {
    return legacyRasterRedirects.map(route => ({ ...route, permanent: true }));
  },
  async rewrites() {
    if (!workerAssetPrefix) return [];
    return [{
      source: `${workerAssetPrefix}/_next/static/:path*`,
      destination: '/_next/static/:path*',
    }];
  },
  async headers() {
    return [{
      source: '/assets/model-releases/:packageId/:version(v\\d+\\.\\d+\\.\\d+)/:path*',
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }];
  },
  serverExternalPackages: ['@alicloud/credentials', 'ali-oss'],
  ...(buildFilesystemRoot ? { outputFileTracingRoot: buildFilesystemRoot } : {}),
  outputFileTracingIncludes: {
    '/*': [
      './course-content/authoring/shared/lesson-id-map.json',
      ...runtimeCatalogTraceIncludes,
      ...sealedEnvelopeRegistryTraceIncludes,
    ],
    '/api/content/mdx': [
      './content/**/*',
    ],
  },
  outputFileTracingExcludes: {
    'next-server': hostOnlyTraceExcludes,
    '/*': contentTraceExcludes,
    '/api/*': contentTraceExcludes,
    '/api/content/*': contentTraceExcludes,
    '/api/content/mdx': contentTraceExcludes,
  },
  webpack(config) {
    config.resolve.alias = {
      ...(config.resolve.alias ?? {}),
      three$: path.resolve(__dirname, 'src/lib/three-runtime-compat.ts'),
      'three/webgpu$': require.resolve('three/src/Three.WebGPU.js'),
      'three/tsl$': require.resolve('three/src/Three.TSL.js'),
    };
    return config;
  },
}

module.exports = nextConfig
