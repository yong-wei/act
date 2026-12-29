#!/usr/bin/env node
/**
 * Extract real non-black video frame posters (.webp) for lesson intro and course videos.
 *
 * Writes:
 *   course-content/authoring/lessons/<id>/media/processed/<id>-{intro,course}-poster.webp
 *   course-content/runtime/lessons/<id>/media/<id>-{intro,course}-poster.webp
 *
 * Intentionally does NOT edit `<id>-media.md` so posters do not pollute formal resource projections.
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import sharp from 'sharp';

const ROOT = process.cwd();
const AUTHORING_LESSONS = path.join(ROOT, 'course-content', 'authoring', 'lessons');
const RUNTIME_LESSONS = path.join(ROOT, 'course-content', 'runtime', 'lessons');

const INTRO_POSTER_LESSONS = [
  '1-1', '1-2', '1-3',
  '2-1', '2-2', '2-3', '2-4', '2-5',
  '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10',
];

const ALL_38_LESSONS = [
  '1-1', '1-2', '1-3',
  '2-1', 'ext-2-1', '2-2', '2-3', '2-4', 'ext-2-4', '2-5',
  '3-1', '3-2', '3-3', '3-4', '3-5', '3-6', 'ext-3-6', '3-7', '3-8', '3-9', '3-10',
  '4-1', '4-2', '4-3', '4-4', '4-5', '4-6', 'ext-4-6', '4-7', '4-8', '4-9',
  '5-1', '5-2', '5-3', 'ext-5-3', '5-4',
  '6-1', 'ext-6-1',
];

const CANDIDATE_OFFSETS_SEC = [2.5, 4.0, 6.0, 1.5, 8.0, 12.0];
const BRIGHTNESS_MIN_MEAN = 24;
const MAX_POSTER_WIDTH = 1280;

function probeDurationSec(videoPath) {
  const res = spawnSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', videoPath],
    { encoding: 'utf8' },
  );
  if (res.status !== 0) return 0;
  const val = Number(res.stdout.trim());
  return Number.isFinite(val) && val > 0 ? val : 0;
}

function extractFramePng(videoPath, timestampSec, outPngPath) {
  const res = spawnSync(
    'ffmpeg',
    [
      '-y',
      '-v', 'error',
      '-ss', String(timestampSec),
      '-i', videoPath,
      '-frames:v', '1',
      '-vf', `scale='min(${MAX_POSTER_WIDTH},iw)':-2`,
      outPngPath,
    ],
    { encoding: 'utf8' },
  );
  return res.status === 0;
}

async function computeFrameScore(pngPath) {
  const stats = await sharp(pngPath).stats();
  const channels = stats.channels.slice(0, 3);
  const meanLuma =
    channels.reduce((acc, ch) => acc + ch.mean, 0) / Math.max(1, channels.length);
  const meanStdev =
    channels.reduce((acc, ch) => acc + ch.stdev, 0) / Math.max(1, channels.length);
  // Prefer well-lit, information-rich frames (avoid solid black/white fade frames).
  return { meanLuma, meanStdev };
}

async function extractBestPosterWebp(videoPath, tmpDir, tag) {
  const duration = probeDurationSec(videoPath);
  const offsets =
    duration > 0
      ? CANDIDATE_OFFSETS_SEC.filter((t) => t < Math.max(0.5, duration - 0.5))
      : [1.5];
  if (offsets.length === 0) offsets.push(0.5);

  let bestPng = null;
  let bestScore = -1;
  let bestLuma = 0;

  for (let i = 0; i < offsets.length; i += 1) {
    const t = offsets[i];
    const candPath = path.join(tmpDir, `${tag}-${i}.png`);
    if (!extractFramePng(videoPath, t, candPath)) continue;
    const exists = await fs.stat(candPath).then((s) => s.size > 0).catch(() => false);
    if (!exists) continue;
    const { meanLuma, meanStdev } = await computeFrameScore(candPath);
    const lumaPenalty = meanLuma < BRIGHTNESS_MIN_MEAN ? -1000 : meanLuma > 245 ? -500 : 0;
    const score = lumaPenalty + meanStdev + Math.min(meanLuma, 180) * 0.25;
    if (score > bestScore) {
      bestScore = score;
      bestLuma = meanLuma;
      bestPng = candPath;
    }
    // Early exit once we get a crisp, bright, high-detail frame.
    if (meanLuma >= 35 && meanLuma <= 235 && meanStdev >= 32) {
      break;
    }
  }

  if (!bestPng) {
    throw new Error(`No frame extracted from ${videoPath}`);
  }

  const webpBuffer = await sharp(bestPng)
    .webp({ quality: 84, effort: 4 })
    .toBuffer();

  return { webpBuffer, meanLuma: bestLuma };
}

async function fileExists(p) {
  return fs.stat(p).then((s) => s.isFile()).catch(() => false);
}

async function main() {
  const force = process.argv.includes('--force');
  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'act-video-posters-'));
  let generated = 0;
  let skipped = 0;

  try {
    const jobs = [];
    for (const lid of INTRO_POSTER_LESSONS) {
      jobs.push({
        lessonId: lid,
        kind: 'intro',
        videoPath: path.join(RUNTIME_LESSONS, lid, 'media', `${lid}-intro-video.mp4`),
        posterName: `${lid}-intro-poster.webp`,
      });
    }
    for (const lid of ALL_38_LESSONS) {
      jobs.push({
        lessonId: lid,
        kind: 'course',
        videoPath: path.join(RUNTIME_LESSONS, lid, 'media', `${lid}-course.mp4`),
        posterName: `${lid}-course-poster.webp`,
      });
    }

    for (const job of jobs) {
      if (!(await fileExists(job.videoPath))) {
        console.warn(`[skip] missing video: ${job.videoPath}`);
        skipped += 1;
        continue;
      }
      const authOut = path.join(AUTHORING_LESSONS, job.lessonId, 'media', 'processed', job.posterName);
      const runOut = path.join(RUNTIME_LESSONS, job.lessonId, 'media', job.posterName);
      if (!force && (await fileExists(authOut)) && (await fileExists(runOut))) {
        const [vStat, rStat] = await Promise.all([fs.stat(job.videoPath), fs.stat(runOut)]);
        if (rStat.mtimeMs >= vStat.mtimeMs && rStat.size > 1024) {
          skipped += 1;
          continue;
        }
      }

      const { webpBuffer, meanLuma } = await extractBestPosterWebp(
        job.videoPath,
        tmpDir,
        `${job.lessonId}-${job.kind}`,
      );
      await fs.mkdir(path.dirname(authOut), { recursive: true });
      await fs.mkdir(path.dirname(runOut), { recursive: true });
      await Promise.all([
        fs.writeFile(authOut, webpBuffer),
        fs.writeFile(runOut, webpBuffer),
      ]);
      generated += 1;
      console.log(`[ok] ${job.posterName} (${(webpBuffer.length / 1024).toFixed(1)} KB, luma=${meanLuma.toFixed(1)})`);
    }
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }

  console.log(`[done] generated=${generated}, skipped=${skipped}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
