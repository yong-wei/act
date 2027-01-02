import { describe, expect, it } from 'vitest';

import { parseRuntimeLessonMediaDocument } from '../runtime-lesson-media-document';

describe('runtime lesson media document', () => {
  it('ignores document headings and parses valid nested media headings once', () => {
    const document = parseRuntimeLessonMediaDocument([
      '# 媒体链接登记',
      'https://legacy.example/ignored',
      '',
      '## lesson-slides.pdf',
      '- Slides',
      '',
      '### lesson-course.mp4',
      '- Course',
      '',
      '# lesson-course.mp4',
      '- Duplicate',
      '',
      '## lesson-handout.md',
      'Summary text',
    ].join('\n'));

    expect(document.mediaResources).toEqual([
      expect.objectContaining({ filename: 'lesson-slides.pdf', title: 'Slides', url: null }),
      expect.objectContaining({ filename: 'lesson-course.mp4', title: 'Course', url: null }),
    ]);
    expect(document.handoutSummary).toBe('Summary text');
  });

  it('excludes media sections marked superseded_pending_regeneration from active mediaResources', () => {
    const document = parseRuntimeLessonMediaDocument([
      '# 4-5-intro-video.mp4',
      '- 课前情景导学短片',
      '',
      '# 4-5-course.mp4',
      '- status: superseded_pending_regeneration',
      '- 图解板书串讲微课（旧版已隔离）',
      '',
      '# 4-5-audio.m4a',
      '- status: superseded_pending_regeneration',
      '- 《闲聊自控》播客（旧版已隔离）',
      '',
      '# 4-5-cover-comic.webp',
      '- 情景导入四格漫画',
    ].join('\n'));

    expect(document.mediaResources.map((item) => item.filename)).toEqual([
      '4-5-intro-video.mp4',
      '4-5-cover-comic.webp',
    ]);
  });
});
