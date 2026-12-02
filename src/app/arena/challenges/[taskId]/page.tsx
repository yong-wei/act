import { ChallengeDetail } from '@/features/arena/challenge-detail';
import { ArenaRouteRecovery } from '@/features/arena/arena-route-recovery';
import { getServerAuthSession } from '@/lib/auth';
import { buildLoginRedirectForPath } from '@/lib/auth-redirect';
import { prisma } from '@/lib/prisma';
import {
  filterArenaSubmissionsForHiddenPublicationPolicy,
  getArenaChallengeObject,
  getArenaChallengeTask,
  getArenaLeaderboardPolicy,
  getArenaMetricProfile,
  toArenaStatsPublicationContext,
} from '@/features/arena/domain';
import { isLegacyArenaProtocolVersion } from '@/features/arena/evaluation/protocol';
import { prismaArenaSubmissionStore } from '@/features/arena/submissions/prisma-store';
import {
  ArenaPublicationAccessError,
  resolveAccessibleArenaPublicationForStudent,
  type ArenaResolvedSubmissionContext,
} from '@/features/arena/teacher/publication-store';
import {
  buildArenaChallengeSearchParams,
  resolveArenaPathLaunchParams,
} from '@/features/arena/arena-path-journey';

export const dynamic = 'force-dynamic';

function formatPublicationDeadline(value: string): string {
  return new Intl.DateTimeFormat('zh-CN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value));
}

function buildStudentLeaderboardBoundary(publication: ArenaResolvedSubmissionContext): string {
  if (publication.visibility === 'public' || publication.studentVisibility === 'public') {
    return '公开榜单只统计服务端记录的竞技场官方提交；学习记录仅作为学习证据。';
  }
  if (publication.visibility === 'course') {
    return '课程任务榜单只统计本发布的竞技场官方提交，迟交、零分和无效尝试按提交口径处理。';
  }
  return '班级榜单只统计本发布的竞技场官方提交。';
}

export default async function ArenaChallengePage(
  props: {
    params: Promise<{ taskId: string }>;
    searchParams?: Promise<Record<string, string | string[] | undefined>>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const task = getArenaChallengeTask(params.taskId);
  if (!task) {
    return (
      <ArenaRouteRecovery
        kind="invalid-object-route"
        sourceRoute="/arena/challenges/[taskId]"
        targetLabel="竞技场挑战"
        displayReference={params.taskId}
        message="竞技场挑战链接无法识别。"
        recoveryAction="返回竞技场挑战列表并重新选择任务"
        primaryHref="/arena"
        primaryLabel="返回竞技场"
        surface="challenge-task"
      />
    );
  }
  const normalizedSearchParams = buildArenaChallengeSearchParams(searchParams ?? {});
  const pathContext = resolveArenaPathLaunchParams(normalizedSearchParams, task.id);
  const usePlaywrightPathFixture = process.env.NODE_ENV !== 'production' &&
    Boolean(process.env.PLAYWRIGHT_PORT) &&
    process.env.ACT_E2E_FIXTURE_TOKEN === 'adaptive-path-continuous-journey-v1' &&
    normalizedSearchParams.get('journeyFixture') === '1';

  const object = getArenaChallengeObject(task.objectId);
  const metricProfile = getArenaMetricProfile(task.metricProfileId);
  const leaderboardPolicy = getArenaLeaderboardPolicy(task.leaderboardPolicyId);

  if (!object || !metricProfile || !leaderboardPolicy) {
    return (
      <ArenaRouteRecovery
        kind="missing-object"
        sourceRoute="/arena/challenges/[taskId]"
        targetLabel="竞技场挑战配置"
        displayReference={params.taskId}
        message="竞技场挑战配置缺少对象、指标或榜单策略。"
        recoveryAction="返回竞技场挑战列表并选择其他任务"
        primaryHref="/arena"
        primaryLabel="返回竞技场"
        surface="challenge-config"
      />
    );
  }
  const publicationId = normalizedSearchParams.get('publicationId')?.trim() || undefined;
  let publicationContext: ArenaResolvedSubmissionContext | null = null;
  let viewerUserId: string | undefined;
  if (publicationId) {
    const session = usePlaywrightPathFixture
      ? { user: { id: 'student-path-e2e', role: 'STUDENT' } }
      : await getServerAuthSession();
    const publicationPath = `/arena/challenges/${encodeURIComponent(params.taskId)}?${new URLSearchParams({ publicationId }).toString()}`;
    if (!session?.user?.id || session.user.role !== 'STUDENT') {
      return (
        <ArenaRouteRecovery
          kind="permission-boundary"
          sourceRoute="/arena/challenges/[taskId]?publicationId"
          targetLabel="竞技场发布挑战"
          displayReference={publicationId}
          message="请使用有权限的学生账号打开该竞技场发布挑战。"
          recoveryAction="登录学生账号或返回竞技场挑战列表"
          primaryHref={session?.user?.id ? '/dashboard' : buildLoginRedirectForPath(publicationPath)}
          primaryLabel={session?.user?.id ? '返回工作台' : '去登录'}
          surface="student-publication-permission"
        />
      );
    }
    viewerUserId = session.user.id;
    try {
      publicationContext = usePlaywrightPathFixture
        ? {
            id: publicationId,
            taskId: task.id,
            visibility: 'class',
            studentVisibility: 'class',
            classId: normalizedSearchParams.get('classId')?.trim() || undefined,
            seasonId: normalizedSearchParams.get('seasonId')?.trim() || undefined,
            isLate: false,
            deadline: '2099-07-11T00:00:00.000Z',
            leaderboardPolicyId: task.leaderboardPolicyId,
            gradingPolicy: { hideFullLeaderboardBeforeDeadline: false },
            displayContext: {
              assignmentTitle: '路径竞技场验收发布',
              classTitle: '路径验收班级',
              teacherName: '验收教师',
              sourceLabel: '受控 Playwright fixture',
            },
          }
        : await resolveAccessibleArenaPublicationForStudent(prisma as any, {
            publicationId,
            studentId: session.user.id,
            taskId: task.id,
            now: new Date(),
            allowAfterDeadline: true,
          });
    } catch (error) {
      if (error instanceof ArenaPublicationAccessError) {
        return (
          <ArenaRouteRecovery
            kind="missing-object"
            sourceRoute="/arena/challenges/[taskId]?publicationId"
            targetLabel="竞技场发布挑战"
            message="竞技场发布挑战不存在或当前账号不可见。"
            recoveryAction="返回竞技场挑战列表并从可见发布入口重新进入"
            primaryHref="/arena"
            primaryLabel="返回竞技场"
            surface="student-publication-access"
          />
        );
      }
      throw error;
    }
  }

  const allWithLegacy = usePlaywrightPathFixture
    ? []
    : await prismaArenaSubmissionStore.listSubmissions({
        taskId: task.id,
        publicationId,
        ...(publicationContext?.visibility === 'class' && publicationContext.classId ? { classId: publicationContext.classId } : {}),
        includeLegacyProtocols: true,
      });
  const submissions = allWithLegacy.filter(
    (submission) => !isLegacyArenaProtocolVersion(submission.evaluationProtocolVersion ?? ''),
  );
  const legacySubmissionsRaw = allWithLegacy.filter(
    (submission) => isLegacyArenaProtocolVersion(submission.evaluationProtocolVersion ?? ''),
  );
  const submissionPublicationIds = publicationId
    ? []
    : Array.from(
      new Set(
        allWithLegacy
          .map((submission) => submission.publicationId)
          .filter((id): id is string => typeof id === 'string'),
      ),
    );
  const publicationRows = submissionPublicationIds.length > 0
    ? await prisma.arenaChallengePublication.findMany({
      where: { id: { in: submissionPublicationIds } },
      select: { id: true, deadline: true, gradingPolicy: true },
    })
    : [];
  const hideFullPublicationLeaderboard =
    publicationContext?.gradingPolicy.hideFullLeaderboardBeforeDeadline === true &&
    publicationContext.isLate !== true;
  const applyLeaderboardVisibility = (items: typeof allWithLegacy) => {
    const taskVisible = publicationId
      ? items
      : filterArenaSubmissionsForHiddenPublicationPolicy(
          items,
          publicationRows.map(toArenaStatsPublicationContext),
          new Date(),
        );
    return hideFullPublicationLeaderboard && viewerUserId
      ? taskVisible.filter((submission) => submission.userId === viewerUserId)
      : taskVisible;
  };
  const visibleSubmissions = applyLeaderboardVisibility(submissions);
  const visibleLegacySubmissions = applyLeaderboardVisibility(legacySubmissionsRaw);

  return (
    <ChallengeDetail
      task={task}
      object={object}
      metricProfile={metricProfile}
      leaderboardPolicy={leaderboardPolicy}
      submissions={visibleSubmissions}
      legacySubmissions={visibleLegacySubmissions}
      publicationId={publicationId}
      classId={publicationContext?.classId}
      seasonId={publicationContext?.seasonId}
      pathContext={pathContext ?? undefined}
      publicationContext={publicationContext ? {
        assignmentTitle: publicationContext.displayContext?.assignmentTitle ?? (
          publicationContext.visibility === 'public' ? '公开竞技场挑战' : '竞技场发布挑战'
        ),
        classTitle: publicationContext.displayContext?.classTitle ?? (
          publicationContext.visibility === 'public'
            ? '公开挑战'
            : publicationContext.visibility === 'class'
              ? '班级范围'
              : '课程范围'
        ),
        teacherLabel: publicationContext.displayContext?.teacherName ?? '教师发布',
        sourceLabel: publicationContext.displayContext?.sourceLabel ?? (
          publicationContext.visibility === 'public' ? '公开竞技场' : '课堂发布'
        ),
        deadlineLabel: formatPublicationDeadline(publicationContext.deadline),
        lifecycleLabel: publicationContext.isLate ? '已截止' : '进行中',
        leaderboardBoundary: buildStudentLeaderboardBoundary(publicationContext),
      } : undefined}
    />
  );
}
