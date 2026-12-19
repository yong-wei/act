import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { validateAllHandoutPublishingGates } from '../publishing-gate';
import { HANDOUT_LESSON_META } from '../volumes';

describe('all interactive & printable handout publishing gates', () => {
  it('verifies compiled HTML formulas, symbols, web-print rendering, equation numbering, and publication XeLaTeX PDFs for all registered lessons', async () => {
    const result = await validateAllHandoutPublishingGates({
      rootDir: path.resolve(process.cwd()),
      checkPdf: true,
    });

    expect(result.checkedLessons).toBe(HANDOUT_LESSON_META.length);
    expect(result.errors).toEqual([]);
  }, 60000);
});
