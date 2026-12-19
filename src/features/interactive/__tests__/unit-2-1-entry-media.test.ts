import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { beforeAll, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const repoRoot = process.cwd();
let parseRuntimeLessonMediaIndex: typeof import('@/lib/course-bundle').parseRuntimeLessonMediaIndex;
let parseRuntimeLessonMediaDocument: typeof import('@/lib/course-bundle').parseRuntimeLessonMediaDocument;
let loadAllLessonRuntimeResourceCatalogEntries:
  typeof import('@/lib/course-bundle').loadAllLessonRuntimeResourceCatalogEntries;

beforeAll(async () => {
  ({
    loadAllLessonRuntimeResourceCatalogEntries,
    parseRuntimeLessonMediaDocument,
    parseRuntimeLessonMediaIndex,
  } = await import('@/lib/course-bundle'));
});

describe('unit 2-1 entry media runtime', () => {
  it('parses sample runtime media index markdown into typed resources', () => {
    const sampleMarkdown = [
      '# 2-1-intro-video.mp4',
      '- 自动送餐车导入视频',
      'https://example.com/intro.mp4',
      '# 2-1-audio.m4a',
      '- 课程音频讲解',
      'https://example.com/audio.m4a',
      '# 2-1-slides.pdf',
      '- 演示课件',
      'https://example.com/slides.pdf',
      '# 2-1-course.mp4',
      '- 完整课程录像',
      'https://example.com/course.mp4',
    ].join('\n\n');

    const resources = parseRuntimeLessonMediaIndex(sampleMarkdown);

    expect(resources.map((item) => item.filename)).toEqual([
      '2-1-intro-video.mp4',
      '2-1-audio.m4a',
      '2-1-slides.pdf',
      '2-1-course.mp4',
    ]);
    expect(resources[0]).toMatchObject({
      kind: 'video',
      accessMode: 'dialog',
      embedMode: 'iframe',
      status: 'ready',
      title: '自动送餐车导入视频',
    });
    expect(resources[1]).toMatchObject({
      kind: 'audio',
      accessMode: 'dialog',
      embedMode: 'iframe',
      status: 'ready',
      title: '课程音频讲解',
    });
    expect(resources[2]).toMatchObject({
      kind: 'slides',
      accessMode: 'new_tab',
      embedMode: 'none',
      status: 'ready',
      title: '演示课件',
    });
  });

  it('parses the runtime media document handout summary override', () => {
    const markdown = readFileSync(
      join(repoRoot, 'course-content/runtime/lessons/2-1/media/2-1-media.md'),
      'utf8',
    );

    const document = parseRuntimeLessonMediaDocument(markdown);

    expect(document.handoutSummary).toContain('2-1 LTI 模型等价基础、拉氏变换与传递函数');
    expect(document.handoutSummary).toContain('零初始条件卷积积分');
  });

  it('discovers runtime lesson catalog entries from lesson directories', async () => {
    const entries = await loadAllLessonRuntimeResourceCatalogEntries();
    const lessonIds = entries.map((entry) => entry.lesson.lesson_id);
    const unit21 = entries.find((entry) => entry.lesson.lesson_id === '2-1');

    expect(entries.length).toBeGreaterThanOrEqual(29);
    expect(lessonIds).toEqual(expect.arrayContaining(['1-1', '1-2', '1-3', '2-1', '4-7']));
    expect(unit21?.lesson.title).toContain('LTI 模型等价基础');
  });

  it('keeps blank media slots as pending resources instead of dropping them', () => {
    const resources = parseRuntimeLessonMediaIndex(
      ['# demo-intro-video.mp4', '', '', '# demo-slides.pdf', '- 演示课件', '', 'https://example.com/slides'].join('\n'),
    );

    expect(resources[0]).toMatchObject({
      filename: 'demo-intro-video.mp4',
      title: 'demo-intro-video.mp4',
      url: null,
      status: 'pending',
    });
    expect(resources[1]).toMatchObject({
      filename: 'demo-slides.pdf',
      kind: 'slides',
      title: '演示课件',
      url: 'https://example.com/slides',
      status: 'ready',
    });
  });

  it('renders the 2-1 pre-study area as inline media with course-facing copy only', () => {
    const source = readFileSync(
      join(repoRoot, 'src/features/interactive/unit-2-1-modeling-language/entry-page.tsx'),
      'utf8',
    );
    const sharedSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/lesson-entry-media-hub.tsx'),
      'utf8',
    );
    const handoutPanelSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/lesson-entry-handout-panel.tsx'),
      'utf8',
    );
    const courseEntryShellSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/course-entry-shell.tsx'),
      'utf8',
    );
    const runtimeSectionsSource = readFileSync(
      join(repoRoot, 'src/features/interactive/shared/lesson-entry-runtime-sections.tsx'),
      'utf8',
    );
    const unit22Source = readFileSync(
      join(repoRoot, 'src/features/interactive/unit-2-2-time-response/entry-page.tsx'),
      'utf8',
    );

    expect(source).toContain('CourseEntryShell');
    expect(sharedSource).toContain('课前预习台');
    expect(sharedSource).toContain('预习导入视频');
    expect(sharedSource).toContain('完整课程视频');
    expect(sharedSource).toContain('getReadyLessonEntryResource');
    expect(sharedSource).toContain('primaryMediaItems.map');
    expect(sharedSource).toContain('secondaryMediaItems.length > 0');
    expect(sharedSource).toContain('lessonRuntime.mediaResources');
    expect(source).not.toContain('运行态媒体索引');
    expect(source).not.toContain('2-1-media.md');
    expect(source).not.toContain('讲义入口');
    expect(source).not.toContain('<Dialog open={Boolean(activeMedia)}');
    expect(handoutPanelSource).toContain('在线阅读讲义');
    expect(sharedSource).toContain('setIsHandoutOpen(true)');
    expect(sharedSource).toContain('LessonEntryHandoutDialog');
    expect(sharedSource).not.toContain('<p className="premium-lesson-muted mt-3 max-w-3xl">');
    expect(sharedSource).toContain('premium-lesson-tone-block premium-tone-slate mt-4 w-full text-sm');
    expect(handoutPanelSource).toContain('xl:grid-cols-[220px_minmax(0,1fr)]');
    expect(handoutPanelSource).toContain('flex flex-col items-start gap-3');
    expect(handoutPanelSource.indexOf('premium-lesson-tone-pill premium-tone-cyan')).toBeLessThan(
      handoutPanelSource.indexOf('在线阅读讲义'),
    );
    expect(handoutPanelSource.indexOf('在线阅读讲义')).toBeLessThan(
      handoutPanelSource.indexOf('下载 PDF 讲义'),
    );
    expect(handoutPanelSource).toContain('className="premium-lesson-panel-soft rounded-[24px] border border-border/70 p-4 sm:p-5"');
    expect(sharedSource).toContain('className="grid gap-4 lg:grid-cols-3"');
    expect(sharedSource).toContain('LessonEntryHandoutPanel');
    expect(sharedSource.indexOf('LessonEntryHandoutPanel')).toBeLessThan(
      sharedSource.indexOf('className="grid gap-4 lg:grid-cols-3"'),
    );
    expect(sharedSource).not.toContain('当前资源暂未就绪。');
    expect(sharedSource).not.toContain('待补充');
    expect(sharedSource).not.toContain('链接待补充');
    expect(source).not.toContain('href={lessonRuntime.handoutPath}');
    expect(source).toContain('<CourseEntryShell');
    expect(source).toContain('mediaCourseLabel');
    expect(courseEntryShellSource).toContain('<LessonEntryRuntimeSections runtime={lessonRuntime} hideHandoutEntry />');
    expect(sharedSource).toContain('lessonRuntime.handoutPdfPath');
    expect(sharedSource).toContain('lessonId: lessonRuntime.lesson.lesson_id');
    expect(handoutPanelSource).toContain('下载 PDF 讲义');
    expect(sharedSource).toContain('useResourceInteractionTracking');
    expect(sharedSource).toContain('trackResourceView');
    expect(sharedSource).toContain('trackResourceOpen');
    expect(sharedSource).toContain('trackResourcePlay');
    expect(sharedSource).toContain('trackResourceProgress');
    expect(sharedSource).toContain('trackResourceComplete');
    expect(sharedSource).toContain('trackResourceDownload');
    expect(sharedSource).toContain('overflow-hidden rounded-[24px]');
    expect(sharedSource).toContain('block h-full w-full border-0');
    expect(sharedSource).toContain("isAudio ? 'lg:col-span-2' : ''");
    expect(sharedSource).toContain('key={resource.id}');
    expect(sharedSource).not.toContain('embedVersion');
    expect(sharedSource).not.toContain('解析实验版');
    expect(sharedSource).toContain('/api/course-runtime/audio-preview-source');
    expect(sharedSource).toContain('resource.title');
    expect(sharedSource).toContain('《闲聊自控》播客');
    expect(sharedSource).toContain('听主持人洛嘉和思稳带来的新一期节目');
    expect(sharedSource).not.toContain('wrapperClassName="h-[188px] sm:h-[220px]"');
    expect(sharedSource).not.toContain('h-[188px] sm:h-[220px]');
    expect(sharedSource).not.toContain('适合通勤或碎片时间先听主线');
    expect(sharedSource).not.toContain('适合先看结构图、公式与例题位置');
    expect(sharedSource).not.toContain('先用一段短视频快速进入本课情境');
    expect(sharedSource).not.toContain('适合在正式进入课堂前先建立全课节奏');
    expect(sharedSource).not.toContain('lessonRuntime.handoutPreview');
    expect(handoutPanelSource).toContain('<ReactMarkdown');
    expect(handoutPanelSource).toContain('remarkPlugins={[remarkGfm]}');
    expect(runtimeSectionsSource).toContain('hideHandoutEntry?: boolean');
    expect(runtimeSectionsSource).toContain('export function LessonEntryHandoutDialog');
    expect(runtimeSectionsSource).toContain('handoutPdfPath: runtime.handoutPdfPath');
    expect(runtimeSectionsSource).toContain('trackKnowledgeNodeFocus');
    expect(runtimeSectionsSource).toContain('trackResourceOpen');
    expect(runtimeSectionsSource).toContain('trackResourceDownload');
    expect(unit22Source).toContain('CourseEntryShell');
    expect(courseEntryShellSource).toContain('hideHandoutEntry');
  });
});
