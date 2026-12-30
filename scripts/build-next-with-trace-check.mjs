import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { stripVTControlCharacters } from 'node:util';
import { createGzip } from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.cwd();
const logDir = path.join(root, '.logs');
const logPath = path.join(logDir, 'next-build.log');

const warningPatterns = [
  /Warning:\s*The file pattern\b[^\n]*\bmatches\s+\d+\s+files\b/i,
  /Overly broad patterns can lead to build performance issues/i,
  /Turbopack build encountered\s+\d+\s+warnings?:/i,
  /dynamic[^.\n]*(?:filesystem|fs|file system)[^.\n]*trac/i,
  /turbopack[^.\n]*(?:filesystem|fs|file system)[^.\n]*trac/i,
  /trac[^.\n]*(?:filesystem|fs|file system)[^.\n]*dynamic/i,
];

/**
 * @param {string} scriptPath
 * @returns {Promise<{ code: number | null; output: string }>}
 */
function runNodeScript(scriptPath) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [scriptPath], {
      cwd: root,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let output = '';
    for (const stream of [child.stdout, child.stderr]) {
      stream.on('data', (chunk) => {
        process.stdout.write(chunk);
        output += chunk.toString('utf8');
      });
    }

    child.on('close', (code) => {
      resolve({ code, output });
    });
  });
}

/**
 * @param {string} output
 * @returns {string[]}
 */
export function findTracingWarnings(output) {
  if (typeof output !== 'string' || output.length === 0) return [];
  return stripVTControlCharacters(output)
    .split(/\r?\n/u)
    .filter((line) => warningPatterns.some((pattern) => pattern.test(line)));
}

/**
 * @param {string} output
 * @returns {boolean}
 */
export function containsTracingWarning(output) {
  return findTracingWarnings(output).length > 0;
}

function runNextBuild() {
  fs.mkdirSync(logDir, { recursive: true });
  const nextBin = path.join(root, 'node_modules', '.bin', 'next');
  const child = spawn(nextBin, ['build'], {
    cwd: root,
    env: process.env,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let output = '';
  const logStream = fs.createWriteStream(logPath, { encoding: 'utf8' });

  for (const stream of [child.stdout, child.stderr]) {
    stream.on('data', (chunk) => {
      process.stdout.write(chunk);
      output += chunk.toString('utf8');
      logStream.write(chunk);
    });
  }

  return new Promise((resolve) => {
    child.on('close', (code, signal) => {
      const done = () => resolve({ code, signal, output });
      logStream.once('error', done);
      logStream.end(done);
    });
  });
}

async function packagePublicStaticAssets() {
  const directory = path.join(root, '.next', 'static');
  const entries = await fs.promises.readdir(directory, { withFileTypes: true, recursive: true });
  for (const entry of entries) {
    if (!entry.isFile() || !/\.(js|css|wasm|bin)$/.test(entry.name)) continue;
    const source = path.join(entry.parentPath, entry.name);
    const destination = `${source}.gz`;
    const temporary = `${destination}.tmp`;
    const level = /\.(wasm|bin)$/.test(entry.name) ? 9 : 6;
    try {
      await pipeline(fs.createReadStream(source), createGzip({ level }), fs.createWriteStream(temporary));
      await fs.promises.rename(temporary, destination);
      const { atime, mtime } = await fs.promises.stat(source);
      await fs.promises.utimes(destination, atime, mtime);
    } finally {
      await fs.promises.rm(temporary, { force: true });
    }
  }
}

async function main() {
  const result = await runNextBuild();

  if (result.code !== 0) {
    process.exitCode = result.code ?? 1;
  } else if (containsTracingWarning(result.output)) {
    console.error(`Turbopack dynamic filesystem tracing warning detected. See ${logPath}`);
    process.exitCode = 1;
  } else {
    const scriptDir = path.dirname(fileURLToPath(import.meta.url));
    const pruneResult = await runNodeScript(path.join(scriptDir, 'prune-next-trace-boundary.mjs'));
    if (pruneResult.code !== 0) {
      process.exitCode = pruneResult.code ?? 1;
    } else if (process.env.ACT_PUBLIC_NEXT_STATIC_ORIGIN) {
      await packagePublicStaticAssets();
    }
  }
}

const isDirectExecution = Boolean(process.argv[1])
  && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (isDirectExecution) {
  await main();
}
