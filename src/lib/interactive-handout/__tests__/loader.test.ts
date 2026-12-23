import fs from 'node:fs/promises';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

describe('interactive handout loader storage error handling', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.restoreAllMocks();
  });

  it('falls back to compat index when handout-book-index.json is ENOENT', async () => {
    const enoent = Object.assign(new Error('not found'), { code: 'ENOENT' });
    vi.spyOn(fs, 'readFile').mockRejectedValue(enoent);

    const { loadInteractiveHandoutBookIndex } = await import('../loader');
    const index = await loadInteractiveHandoutBookIndex();

    expect(index.interactiveCount).toBe(0);
    expect(index.compatCount).toBe(index.totalLessons);
    expect(index.lessons.every((lesson) => lesson.edition === 'compat')).toBe(true);
  });

  it.each(['EACCES', 'EPERM', 'EIO', 'ESTALE', 'ENOTCONN'])(
    'rethrows storage failure %s instead of silently downgrading book index to compat',
    async (code) => {
      const storageError = Object.assign(new Error(`storage ${code}`), { code });
      vi.spyOn(fs, 'readFile').mockRejectedValue(storageError);
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { loadInteractiveHandoutBookIndex } = await import('../loader');
      await expect(loadInteractiveHandoutBookIndex()).rejects.toMatchObject({ code });
      expect(errSpy).toHaveBeenCalled();
    },
  );

  it('returns null when handout document files are ENOENT', async () => {
    const enoent = Object.assign(new Error('missing'), { code: 'ENOENT' });
    vi.spyOn(fs, 'readFile').mockRejectedValue(enoent);

    const { loadInteractiveHandoutDocument } = await import('../loader');
    await expect(loadInteractiveHandoutDocument('1-1')).resolves.toBeNull();
  });

  it.each(['EACCES', 'EIO', 'ESTALE'])(
    'rethrows storage failure %s instead of returning null/404 for handout document',
    async (code) => {
      const storageError = Object.assign(new Error(`storage ${code}`), { code });
      vi.spyOn(fs, 'readFile').mockRejectedValue(storageError);
      const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

      const { loadInteractiveHandoutDocument } = await import('../loader');
      await expect(loadInteractiveHandoutDocument('1-1')).rejects.toMatchObject({ code });
      expect(errSpy).toHaveBeenCalled();
    },
  );
});
