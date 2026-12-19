import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

vi.mock('node:fs/promises', () => ({
  readFile: vi.fn(),
}));

import { GET } from '../course-runtime/[...assetPath]/route';

const mockedReadFile = vi.mocked(readFile);

function requestRuntimeAsset(assetPath: string[]) {
  return GET(new Request(`http://localhost/course-runtime/${assetPath.join('/')}`), {
    params: Promise.resolve({ assetPath }),
  });
}

describe('course-runtime asset route', () => {
  beforeEach(() => {
    mockedReadFile.mockReset();
  });

  it('does not serve removed textbook section markdown', async () => {
    const response = await requestRuntimeAsset([
      'resources',
      'textbooks',
      'dorf-modern-control-systems',
      'sections',
      'ch08-example-0801.md',
    ]);

    expect(response.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('serves textbook image assets with an image content type', async () => {
    mockedReadFile.mockResolvedValueOnce(Buffer.from([0x89, 0x50, 0x4e, 0x47]));

    const response = await requestRuntimeAsset([
      'resources',
      'textbooks',
      'dorf-modern-control-systems',
      'assets',
      'chapter-08',
      'fig-08-01.png',
    ]);

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe('image/png');
    expect(mockedReadFile).toHaveBeenCalledWith(expect.stringContaining(
      join(
        'course-content',
        'runtime',
        'resources',
        'textbooks',
        'dorf-modern-control-systems',
        'assets',
        'chapter-08',
        'fig-08-01.png',
      )
    ));
  });

  it('does not expose structured textbook v2 records through the raw asset route', async () => {
    const response = await requestRuntimeAsset([
      'resources',
      'textbooks-v2',
      'dorf-modern-control-systems',
      'units.jsonl',
    ]);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose structured textbook v2 records through case or backslash variants', async () => {
    const [caseResponse, backslashResponse] = await Promise.all([
      requestRuntimeAsset(['Resources', 'Textbooks-V2', 'dorf-modern-control-systems', 'anchors.jsonl']),
      requestRuntimeAsset(['resources\\textbooks-v2\\dorf-modern-control-systems\\navigation.json']),
    ]);

    expect(caseResponse.status).toBe(404);
    expect(backslashResponse.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose textbook retrieval indexes through the raw asset route', async () => {
    const [directResponse, caseResponse, backslashResponse] = await Promise.all([
      requestRuntimeAsset(['resources', 'textbook-hybrid-retrieval', 'bge-m3', 'bodies.utf8']),
      requestRuntimeAsset(['Resources', 'Textbook-Hybrid-Retrieval', 'Bge-M3', 'windows.jsonl']),
      requestRuntimeAsset(['resources\\textbook-hybrid-retrieval\\bge-m3\\metadata.json']),
    ]);

    expect(directResponse.status).toBe(404);
    expect(caseResponse.status).toBe(404);
    expect(backslashResponse.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose legacy textbook retrieval records through the raw asset route', async () => {
    const [directResponse, caseResponse, backslashResponse] = await Promise.all([
      requestRuntimeAsset(['resources', 'textbook-retrieval', 'retrieval.json']),
      requestRuntimeAsset(['Resources', 'Textbook-Retrieval', 'Retrieval.json']),
      requestRuntimeAsset(['resources\\textbook-retrieval\\retrieval.json']),
    ]);

    expect(directResponse.status).toBe(404);
    expect(caseResponse.status).toBe(404);
    expect(backslashResponse.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('returns 404 when a runtime asset is missing', async () => {
    mockedReadFile.mockRejectedValueOnce(new Error('missing'));

    const response = await requestRuntimeAsset([
      'resources',
      'textbooks',
      'dorf-modern-control-systems',
      'sections',
      'missing.md',
    ]);

    expect(response.status).toBe(404);
  });

  it('does not expose private resource governance audit artifacts', async () => {
    const response = await requestRuntimeAsset([
      'resource-governance',
      'resource-field-completion-summary.json',
    ]);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose private resource governance artifacts through encoded leading slashes', async () => {
    const response = await requestRuntimeAsset([
      '/resource-governance',
      'resource-field-completion-summary.json',
    ]);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose private resource governance artifacts through case variants', async () => {
    const response = await requestRuntimeAsset([
      'Resource-Governance',
      'resource-field-completion-summary.json',
    ]);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose the reserved helper mount before reading', async () => {
    const [direct, nested, traversal] = await Promise.all([
      requestRuntimeAsset(['.act-runtime-blobs', 'a'.repeat(64)]),
      requestRuntimeAsset(['.act-runtime-blobs']),
      requestRuntimeAsset(['lessons', '..', '.act-runtime-blobs', 'a'.repeat(64)]),
    ]);

    expect(direct.status).toBe(404);
    expect(nested.status).toBe(404);
    expect(traversal.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose the reserved helper mount through normalized traversal', async () => {
    const response = await requestRuntimeAsset(['..', '.act-runtime-blobs', 'a'.repeat(64)]);

    expect(response.status).toBe(404);
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose private resource governance artifacts through backslash segments', async () => {
    const response = await requestRuntimeAsset([
      'resource-governance\\resource-field-completion-summary.json',
    ]);

    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('does not expose media-index source documents through the raw asset route', async () => {
    const [direct, caseVariant, backslashVariant] = await Promise.all([
      requestRuntimeAsset(['lessons', '1-1', 'media', '1-1-media.md']),
      requestRuntimeAsset(['Lessons', '1-1', 'Media', '1-1-MEDIA.MD']),
      requestRuntimeAsset(['lessons\\1-1\\media\\1-1-media.md']),
    ]);

    for (const response of [direct, caseVariant, backslashVariant]) {
      expect(response.status).toBe(404);
      await expect(response.json()).resolves.toEqual({ error: 'Asset not found' });
    }
    expect(mockedReadFile).not.toHaveBeenCalled();
  });

  it('blocks unauthenticated raw reads of lesson handouts, PDFs, manifests, and review artifacts while keeping lesson media open', async () => {
    const blocked = await Promise.all([
      requestRuntimeAsset(['lessons', '1-1', '1-1-handout.pdf']),
      requestRuntimeAsset(['lessons', '1-1', '1-1-handout.md']),
      requestRuntimeAsset(['lessons', '1-1', 'interactive-manifest.json']),
      requestRuntimeAsset(['lessons', '1-1', 'interactive-handout.json']),
      requestRuntimeAsset(['lessons', '1-1', 'review', 'review-report.md']),
    ]);
    for (const res of blocked) {
      expect(res.status).toBe(404);
    }
    expect(mockedReadFile).not.toHaveBeenCalled();

    mockedReadFile.mockResolvedValueOnce(
      Buffer.from([0x52, 0x49, 0x46, 0x46, 0x00, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50]),
    );
    const allowedMedia = await requestRuntimeAsset(['lessons', '1-1', 'media', 'processed', '1-1-ship-open-loop-2026.webp']);
    expect(allowedMedia.status).toBe(200);
    expect(allowedMedia.headers.get('Content-Type')).toBe('image/webp');
  });
});
