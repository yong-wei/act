import path from 'node:path';
import { describe, expect, it } from 'vitest';

import { validateAllHandoutPublishingGates } from '../publishing-gate';

describe('all 31 interactive & printable handout publishing gates', () => {
  it('verifies compiled HTML formulas, symbols, web-print rendering, equation numbering, and publication XeLaTeX PDFs for all 31 lessons', async () => {
    const result = await validateAllHandoutPublishingGates({
      rootDir: path.resolve(process.cwd()),
      checkPdf: true,
    });

    expect(result.checkedLessons).toBe(31);
    expect(result.errors).toEqual([]);
  }, 60000);
});
