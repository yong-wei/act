import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  findRuntimeMediaReleaseObject: vi.fn(),
  readActiveRuntimeReleaseManifest: vi.fn(),
}));

vi.mock('server-only', () => ({}));
vi.mock('@/lib/runtime-active-release', () => ({
  findRuntimeMediaReleaseObject: mocks.findRuntimeMediaReleaseObject,
  readActiveRuntimeReleaseManifest: mocks.readActiveRuntimeReleaseManifest,
}));

import {
  formatVttTimestamp,
  srtToWebVtt,
  transcriptCuesToWebVtt,
} from '@/lib/course-media-captions';
import {
  isPureOnlineExtLesson,
  resolveLessonMultimodalAssets,
} from '@/features/interactive/shared/lesson-multimodal-catalog';
import { projectRuntimeMediaResources } from '@/lib/course-bundle';

describe('course-media-captions', () => {
  it('formats WebVTT timestamps cleanly', () => {
    expect(formatVttTimestamp(0)).toBe('00:00:00.000');
    expect(formatVttTimestamp(65.342)).toBe('00:01:05.342');
    expect(formatVttTimestamp(3725.5)).toBe('01:02:05.500');
  });

  it('converts SRT cues to WebVTT', () => {
    const srt = '\uFEFF1\r\n00:00:01,250 --> 00:00:04,500\r\n昨晚这条线，明明没碰到警戒线。\r\n';
    const vtt = srtToWebVtt(srt);
    expect(vtt.startsWith('WEBVTT\n\n')).toBe(true);
    expect(vtt).toContain('00:00:01.250 --> 00:00:04.500');
    expect(vtt).toContain('昨晚这条线，明明没碰到警戒线。');
  });

  it('converts transcript cues JSON array to WebVTT', () => {
    const vtt = transcriptCuesToWebVtt([
      { start: 0.5, end: 3.2, text: '第一句台词' },
      { start: 3.5, end: 7.0, text: '第二句台词' },
    ]);
    expect(vtt).toContain('1\n00:00:00.500 --> 00:00:03.200\n第一句台词');
    expect(vtt).toContain('2\n00:00:03.500 --> 00:00:07.000\n第二句台词');
  });
});

describe('lesson-multimodal-catalog', () => {
  it('classifies Units 1-3 remade films as digital-human-film with captions and duration', () => {
    const assets = resolveLessonMultimodalAssets({ lessonId: '1-1' });
    expect(assets.introTier).toBe('digital-human-film');
    expect(assets.introTabLabel).toBe('数字人叙事导学');
    expect(assets.introBadgeLabel).not.toContain('3 分钟');
    expect(assets.introDurationLabel).toBe('04:19');
    expect(assets.introPosterUrl).toMatch(/1-1-intro-poster\.webp$/);
    expect(assets.introPosterUrl).not.toMatch(/cover-comic/);
    expect(assets.coursePosterUrl).toMatch(/1-1-course-poster\.webp$/);
    expect(assets.coursePosterUrl).not.toMatch(/info\.webp/);
    expect(assets.introCaptionsVttUrl).toBe('/api/course-runtime/captions/1-1/intro-video');
    expect(assets.slidesPdfUrl).toMatch(/1-1-slides\.pdf$/);
    expect(assets.infographUrl).toMatch(/1-1-info\.webp$/);
    expect(assets.coverComicUrl).toMatch(/1-1-cover-comic\.webp$/);

    const lesson13 = resolveLessonMultimodalAssets({ lessonId: '1-3' });
    expect(lesson13.introDurationLabel).toBe('06:39');

    for (const unit3Id of ['3-1', '3-2', '3-3', '3-4', '3-5', '3-6', '3-7', '3-8', '3-9', '3-10']) {
      const u3 = resolveLessonMultimodalAssets({ lessonId: unit3Id });
      expect(u3.introTier).toBe('digital-human-film');
      expect(u3.introTabLabel).toBe('数字人叙事导学');
      expect(u3.introVideoUrl).toMatch(new RegExp(`${unit3Id}-intro-video\\.mp4$`));
      expect(u3.introPosterUrl).toMatch(new RegExp(`${unit3Id}-intro-poster\\.webp$`));
      expect(u3.introCaptionsVttUrl).toBe(`/api/course-runtime/captions/${unit3Id}/intro-video`);
      expect(u3.introDurationLabel).toMatch(/^\d{2}:\d{2}$/);
      expect(u3.introStorySummary).toBeTruthy();
    }
    expect(resolveLessonMultimodalAssets({ lessonId: '3-2' }).introDurationLabel).toBe('10:12');
    expect(resolveLessonMultimodalAssets({ lessonId: '3-10' }).introDurationLabel).toBe('07:21');
  });

  it('masks Units 4-5 intro videos by default until remade films are bound', () => {
    const masked = resolveLessonMultimodalAssets({ lessonId: '4-2' });
    expect(masked.introTier).toBe('comic-and-course');
    expect(masked.introVideoUrl).toBeNull();
    expect(masked.introPosterUrl).toBeNull();
    expect(masked.coursePosterUrl).toMatch(/4-2-course-poster\.webp$/);
  });

  it('classifies Units 4-5 intro videos as scenario-intro when explicitly enabled', () => {
    const assets = resolveLessonMultimodalAssets({
      lessonId: '4-2',
      enabledIntroLessonIds: new Set(['4-2']),
    });
    expect(assets.introTier).toBe('scenario-intro');
    expect(assets.introTabLabel).toBe('课前情景导学');
    expect(assets.introPosterUrl).toMatch(/4-2-intro-poster\.webp$/);
    expect(assets.introCaptionsVttUrl).toBeNull();
  });

  it('classifies no-intro core lessons as comic-and-course', () => {
    const assets = resolveLessonMultimodalAssets({ lessonId: '6-1' });
    expect(assets.introTier).toBe('comic-and-course');
    expect(assets.introTabLabel).toBe('情景漫画与导学');
    expect(assets.introVideoUrl).toBeNull();
    expect(assets.courseVideoUrl).toMatch(/6-1-course\.mp4$/);
  });

  it('maps pure-online ext lessons to parent classroom routes without intro video', () => {
    expect(isPureOnlineExtLesson('ext-4-6')).toBe(true);
    expect(isPureOnlineExtLesson('4-6')).toBe(false);
    const assets = resolveLessonMultimodalAssets({ lessonId: 'ext-4-6' });
    expect(assets.isExt).toBe(true);
    expect(assets.introTier).toBe('comic-and-course');
    expect(assets.introVideoUrl).toBeNull();
    expect(assets.parentClassroom?.parentRouteSegment).toBe('unit-4-6-fixed-structure-boundary-structural-encoding');
  });
});

describe('projectRuntimeMediaResources local unpinned fallback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('projects existing local runtime media as ready when no release manifest is mounted', async () => {
    mocks.readActiveRuntimeReleaseManifest.mockResolvedValue(null);
    const [resource] = await projectRuntimeMediaResources('lessons/1-1', [{
      id: '1-1-slides',
      title: '图解课件讲义（PDF）',
      filename: '1-1-slides.pdf',
      kind: 'slides',
      url: null,
      accessMode: 'new_tab',
      embedMode: 'none',
      status: 'pending',
      featured: false,
    }]);
    expect(resource).toMatchObject({
      url: '/api/course-runtime/assets/lessons/1-1/media/1-1-slides.pdf',
      status: 'ready',
    });
  });

  it('stays pending when local file does not exist and no release manifest is mounted', async () => {
    mocks.readActiveRuntimeReleaseManifest.mockResolvedValue(null);
    const [resource] = await projectRuntimeMediaResources('lessons/1-1', [{
      id: '1-1-missing-pptx',
      title: '不存在文件',
      filename: '1-1-slides.pptx',
      kind: 'other',
      url: null,
      accessMode: 'new_tab',
      embedMode: 'none',
      status: 'pending',
      featured: false,
    }]);
    expect(resource).toMatchObject({
      url: null,
      status: 'pending',
    });
  });
});
