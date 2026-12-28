#!/usr/bin/env node
/**
 * Validates the vendored pure-code 7-ship runtime package under
 * `src/resources/simulations/pure-code-ships/v2.4.2/`.
 *
 * Replaces legacy GLB/meshopt/KTX2 asset validation as the `models:validate` gate.
 */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RELEASE_DIR = path.join(ROOT, 'src/resources/simulations/pure-code-ships/v2.4.2');
// 3DModels tag pure-code-ships/v2.4.2, release asset SHA256SUMS.
const CHECKSUM_LIST_SHA256 = 'b8a6f7d25a7426ab3d24b9805a79e3075e6c7c064f9dda44f2a743f01d9fd2ce';
const EXPECTED_SHIP_IDS = [
  'type055',
  'adora-magic-city',
  'xue-long-2',
  'lng-changheng',
  'msc-tessa',
  'tianjing',
  'hysy981-blender',
];

function fail(message) {
  console.error(`[validate-pure-code-ships] FAIL: ${message}`);
  process.exit(1);
}

function sha256File(filePath) {
  return crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
}

function walkFilesSorted(rootDir) {
  const out = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.isFile()) out.push(full);
    }
  };
  walk(rootDir);
  return out;
}

if (!fs.existsSync(RELEASE_DIR)) {
  fail(`Release directory missing: ${path.relative(ROOT, RELEASE_DIR)}`);
}

const shaPath = path.join(RELEASE_DIR, 'SHA256SUMS');
if (!fs.existsSync(shaPath)) {
  fail('Missing SHA256SUMS');
}

if (sha256File(shaPath) !== CHECKSUM_LIST_SHA256) fail('Checksum list does not match the published release');
const lines = fs.readFileSync(shaPath, 'utf8').split('\n').filter(Boolean);
const listed = new Set();
for (const line of lines) {
  const m = /^([0-9a-f]{64})  (.+)$/.exec(line);
  if (!m) fail(`Malformed SHA256SUMS line: ${line}`);
  const [, expectedSha, rel] = m;
  const abs = path.join(RELEASE_DIR, rel);
  if (!fs.existsSync(abs)) fail(`Missing file listed in SHA256SUMS: ${rel}`);
  const actualSha = sha256File(abs);
  if (actualSha !== expectedSha) fail(`SHA-256 mismatch on ${rel}: expected ${expectedSha}, got ${actualSha}`);
  listed.add(rel);
}

const actualFiles = walkFilesSorted(RELEASE_DIR)
  .map((p) => path.relative(RELEASE_DIR, p).split(path.sep).join('/'))
  .filter((rel) => rel !== 'SHA256SUMS')
  .sort();

const listedSorted = [...listed].sort();
if (JSON.stringify(listedSorted) !== JSON.stringify(actualFiles)) {
  const extra = actualFiles.filter((f) => !listed.has(f));
  const missing = listedSorted.filter((f) => !actualFiles.includes(f));
  fail(`Disk files diverge from SHA256SUMS (extra=${JSON.stringify(extra)}, missing=${JSON.stringify(missing)})`);
}

const releaseJsonPath = path.join(RELEASE_DIR, 'release.json');
if (!fs.existsSync(releaseJsonPath)) fail('Missing release.json');
const release = JSON.parse(fs.readFileSync(releaseJsonPath, 'utf8'));

if (release.version !== '2.4.2' || release.distribution !== 'PURE_CODE_ESM_RUNTIME') fail('Unexpected package identity');
if (release.schema !== 'pure-code-ships-release/1') {
  fail(`Unexpected schema: ${release.schema}`);
}
if (!Array.isArray(release.ships) || release.ships.length !== EXPECTED_SHIP_IDS.length) {
  fail(`Expected ${EXPECTED_SHIP_IDS.length} ships in release.json, got ${release.ships?.length}`);
}

const verifyTrackedArtifact = (rel, expectedBytes, expectedSha) => {
  const abs = path.join(RELEASE_DIR, rel);
  if (!fs.existsSync(abs)) fail(`Missing artifact ${rel}`);
  const bytes = fs.statSync(abs).size;
  if (bytes !== expectedBytes) fail(`Byte size mismatch on ${rel}: expected ${expectedBytes}, got ${bytes}`);
  const sha = sha256File(abs);
  if (sha !== expectedSha) fail(`SHA mismatch on ${rel}`);
};

verifyTrackedArtifact(release.runtimeEntry, release.runtimeEntryBytes, release.runtimeEntrySha256);
verifyTrackedArtifact(release.typesEntry, release.typesEntryBytes, release.typesEntrySha256);
for (const chunk of release.sharedChunks ?? []) {
  verifyTrackedArtifact(chunk.file, chunk.bytes, chunk.sha256);
}

const seenShipIds = new Set();
for (const s of release.ships) {
  seenShipIds.add(s.shipId);
  verifyTrackedArtifact(s.entry, s.entryBytes, s.entrySha256);
  verifyTrackedArtifact(s.manifest, s.manifestBytes, s.manifestSha256);
  const manifest = JSON.parse(fs.readFileSync(path.join(RELEASE_DIR, s.manifest), 'utf8'));
  if (manifest.version !== release.version || manifest.shipId !== s.shipId) fail(`Manifest identity mismatch for ${s.shipId}`);
  if (manifest.coordinateFrame !== 'canonical-scene-z-bow-x-port-y-up') {
    fail(`${s.shipId} manifest has unexpected coordinateFrame: ${manifest.coordinateFrame}`);
  }
  if (!Array.isArray(manifest.propulsionAnchors) || manifest.propulsionAnchors.length === 0) {
    fail(`${s.shipId} manifest missing propulsionAnchors`);
  }
}

for (const id of EXPECTED_SHIP_IDS) {
  if (!seenShipIds.has(id)) fail(`Missing expected shipId in release.json: ${id}`);
}

console.log(
  `[validate-pure-code-ships] PASS (${release.version}, ${release.ships.length} ships, ${listedSorted.length} files SHA-256 verified)`,
);
