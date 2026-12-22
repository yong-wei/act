/**
 * Pure isomorphic multimodal resource catalog helpers shared by Classroom 2.0
 * entry pages and the Interactive Handout reader.
 *
 * Student-facing labels MUST stay free of internal identifiers or runtime implementation terms.
 */

import type { RuntimeLessonMediaResource } from '@/lib/course-bundle/runtime-reads';

export type LessonIntroTier = 'digital-human-film' | 'scenario-intro' | 'comic-and-course';

export const ENABLED_INTRO_VIDEO_LESSON_IDS = new Set([
  '1-1',
  '1-2',
  '1-3',
  '2-1',
  '2-2',
  '2-3',
  '2-4',
  '2-5',
]);

export const REMADE_DIGITAL_HUMAN_LESSON_IDS = new Set([
  '1-1',
  '1-2',
  '1-3',
  '2-1',
  '2-2',
  '2-3',
  '2-4',
  '2-5',
]);

export const REMADE_FILM_DURATION_LABELS: Readonly<Record<string, string>> = {
  '1-1': '04:19',
  '1-2': '05:48',
  '1-3': '06:39',
  '2-1': '05:31',
  '2-2': '05:54',
  '2-3': '06:45',
  '2-4': '07:40',
  '2-5': '08:04',
};

export const REMADE_FILM_STORY_SUMMARIES: Readonly<Record<string, string>> = {
  '1-1': '从远洋货轮 10 节定速巡航时推进指令无故退档的悬念切入，直观对比开环抗逆风失守与负反馈按偏差纠偏的本领，并引出测速假信号带来的工程代价。',
  '1-2': '承接 10 节定速场景转入 1° 航向阶跃实验，在同一只钟下对比两档增益响应，引出“稳、快、准”三项性能冲突与复平面/时域/频域三域联动观察直觉。',
  '1-3': '从深夜实验室主表稳在 100°C 却亮起核查红灯的异常纸带出发，拆解五大职能元件分工、非共位传感盲区、多维分类坐标与安全优先工程伦理。',
  '2-1': '从夜班热舱探头少报 3°C 的记录争议切入，引出 LTI 模型等价表达、小偏差线性化与拉氏变换统一语言。',
  '2-2': '承接热舱仪表案例，拆解传感器接入新线路引发的负载效应与典型环节、方框图/梅森流图化简法则。',
  '2-3': '在积分热舱主副表读数同步的悬念中，看透一阶 3T 节拍与二阶欠阻尼特征根如何支配瞬态超调和落稳时间。',
  '2-4': '借橙青过零灯与声响相位实验，建立正弦稳态频响、稳定前提边界以及极坐标幅相曲线的直观物理画像。',
  '2-5': '值夜班面对三只磨掉铭牌的同壳黑箱，展示怎样仅靠 Bode 折线骨架与相角/幅值裕度反推出系统隐藏脾气。',
};

export const PURE_ONLINE_EXT_PARENT_MAP: Readonly<
  Record<string, { parentLessonId: string; parentRouteSegment: string; parentLabel: string }>
> = {
  'ext-2-1': {
    parentLessonId: '2-1',
    parentRouteSegment: 'unit-2-1-modeling-language',
    parentLabel: '关联主线课堂 (2-1)',
  },
  'ext-2-4': {
    parentLessonId: '2-4',
    parentRouteSegment: 'unit-2-4-nyquist-margin-entry',
    parentLabel: '关联主线课堂 (2-4)',
  },
  'ext-3-6': {
    parentLessonId: '3-6',
    parentRouteSegment: 'unit-3-6-zero-design-workshop',
    parentLabel: '关联主线课堂 (3-6)',
  },
  'ext-4-6': {
    parentLessonId: '4-6',
    parentRouteSegment: 'unit-4-6-fixed-structure-boundary-structural-encoding',
    parentLabel: '关联主线课堂 (4-6)',
  },
  'ext-5-3': {
    parentLessonId: '5-3',
    parentRouteSegment: 'unit-5-3-mass-coordination-chain',
    parentLabel: '关联主线课堂 (5-3)',
  },
  'ext-6-1': {
    parentLessonId: '6-1',
    parentRouteSegment: 'unit-6-1-course-kg-capstone-and-self-check',
    parentLabel: '关联主线课堂 (6-1)',
  },
};

export const NO_INTRO_VIDEO_CORE_LESSON_IDS = new Set(['3-10', '4-8', '4-9', '6-1']);

export function isPureOnlineExtLesson(lessonId: string): boolean {
  return lessonId in PURE_ONLINE_EXT_PARENT_MAP;
}

export function isRemadeDigitalHumanLesson(lessonId: string): boolean {
  return REMADE_DIGITAL_HUMAN_LESSON_IDS.has(lessonId);
}

export function buildLessonAssetUrl(lessonId: string, filename: string): string {
  return `/api/course-runtime/assets/lessons/${lessonId}/media/${filename}`;
}

export function buildLessonCaptionsUrl(
  lessonId: string,
  mediaKind: 'intro-video' | 'course' | 'audio' = 'intro-video',
): string {
  return `/api/course-runtime/captions/${encodeURIComponent(lessonId)}/${mediaKind}`;
}

export interface ResolvedLessonMultimodalAssets {
  lessonId: string;
  isExt: boolean;
  introTier: LessonIntroTier;
  introTabLabel: string;
  introBadgeLabel: string;
  introDurationLabel: string | null;
  introStorySummary: string | null;
  introVideoUrl: string | null;
  introVideoResource: RuntimeLessonMediaResource | null;
  introPosterUrl: string | null;
  introCaptionsVttUrl: string | null;
  courseVideoUrl: string;
  courseVideoResource: RuntimeLessonMediaResource | null;
  coursePosterUrl: string;
  podcastAudioUrl: string;
  podcastAudioResource: RuntimeLessonMediaResource | null;
  slidesPdfUrl: string;
  slidesPdfResource: RuntimeLessonMediaResource | null;
  coverComicUrl: string;
  infographUrl: string;
  parentClassroom: { parentLessonId: string; parentRouteSegment: string; parentLabel: string } | null;
}

function resolveUrlFromResources(
  resources: readonly RuntimeLessonMediaResource[] | undefined,
  lessonId: string,
  filename: string,
): { url: string | null; resource: RuntimeLessonMediaResource | null } {
  const matched = resources?.find((item) => item.filename === filename) ?? null;
  if (matched) {
    if (matched.status === 'ready' && matched.url) {
      return { url: matched.url, resource: matched };
    }
    return { url: null, resource: matched };
  }
  return { url: null, resource: null };
}

export function resolveLessonMultimodalAssets(input: {
  lessonId: string;
  mediaResources?: readonly RuntimeLessonMediaResource[];
  manifestIntroVideoFilename?: string | null;
  enabledIntroLessonIds?: ReadonlySet<string>;
}): ResolvedLessonMultimodalAssets {
  const {
    lessonId,
    mediaResources,
    manifestIntroVideoFilename,
    enabledIntroLessonIds = ENABLED_INTRO_VIDEO_LESSON_IDS,
  } = input;
  const isExt = isPureOnlineExtLesson(lessonId);
  const isDigitalHuman = isRemadeDigitalHumanLesson(lessonId);
  const isIntroEnabled = !isExt && !NO_INTRO_VIDEO_CORE_LESSON_IDS.has(lessonId) && enabledIntroLessonIds.has(lessonId);

  const introFilename = manifestIntroVideoFilename || `${lessonId}-intro-video.mp4`;
  const introResolved = isIntroEnabled
    ? resolveUrlFromResources(mediaResources, lessonId, introFilename)
    : { url: null, resource: null };

  const hasIntroVideo = Boolean(
    isIntroEnabled
    && (
      introResolved.url
      || manifestIntroVideoFilename
      || !mediaResources
      || mediaResources.length === 0
    ),
  );

  const introVideoUrl = hasIntroVideo
    ? (introResolved.url ?? buildLessonAssetUrl(lessonId, introFilename))
    : null;
  const introPosterUrl = introVideoUrl
    ? buildLessonAssetUrl(lessonId, `${lessonId}-intro-poster.webp`)
    : null;

  const introTier: LessonIntroTier = introVideoUrl
    ? (isDigitalHuman ? 'digital-human-film' : 'scenario-intro')
    : 'comic-and-course';

  const introTabLabel = introTier === 'digital-human-film'
    ? '数字人叙事导学'
    : introTier === 'scenario-intro'
      ? '课前情景导学'
      : '情景漫画与导学';

  const introBadgeLabel = introTier === 'digital-human-film'
    ? '数字人出镜 · 单元故事主片'
    : introTier === 'scenario-intro'
      ? '工程问题破冰导学'
      : '情景漫画导入 · 配套板书精讲';

  const courseResolved = resolveUrlFromResources(mediaResources, lessonId, `${lessonId}-course.mp4`);
  const audioResolved = resolveUrlFromResources(mediaResources, lessonId, `${lessonId}-audio.m4a`);
  const slidesResolved = resolveUrlFromResources(mediaResources, lessonId, `${lessonId}-slides.pdf`);
  const comicResolved = resolveUrlFromResources(mediaResources, lessonId, `${lessonId}-cover-comic.webp`);
  const infoResolved = resolveUrlFromResources(mediaResources, lessonId, `${lessonId}-info.webp`);

  return {
    lessonId,
    isExt,
    introTier,
    introTabLabel,
    introBadgeLabel,
    introDurationLabel: isDigitalHuman ? (REMADE_FILM_DURATION_LABELS[lessonId] ?? null) : null,
    introStorySummary: isDigitalHuman ? (REMADE_FILM_STORY_SUMMARIES[lessonId] ?? null) : null,
    introVideoUrl,
    introVideoResource: introResolved.resource,
    introPosterUrl,
    introCaptionsVttUrl: introVideoUrl && isDigitalHuman ? buildLessonCaptionsUrl(lessonId, 'intro-video') : null,
    courseVideoUrl: courseResolved.url ?? buildLessonAssetUrl(lessonId, `${lessonId}-course.mp4`),
    courseVideoResource: courseResolved.resource,
    coursePosterUrl: buildLessonAssetUrl(lessonId, `${lessonId}-course-poster.webp`),
    podcastAudioUrl: audioResolved.url ?? buildLessonAssetUrl(lessonId, `${lessonId}-audio.m4a`),
    podcastAudioResource: audioResolved.resource,
    slidesPdfUrl: slidesResolved.url ?? buildLessonAssetUrl(lessonId, `${lessonId}-slides.pdf`),
    slidesPdfResource: slidesResolved.resource,
    coverComicUrl: comicResolved.url ?? buildLessonAssetUrl(lessonId, `${lessonId}-cover-comic.webp`),
    infographUrl: infoResolved.url ?? buildLessonAssetUrl(lessonId, `${lessonId}-info.webp`),
    parentClassroom: PURE_ONLINE_EXT_PARENT_MAP[lessonId] ?? null,
  };
}
