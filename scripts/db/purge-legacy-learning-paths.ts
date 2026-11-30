import { prisma } from '../../src/lib/prisma';

const PLANNER_VERSION_V2 = 'act-path-v2';

async function main() {
  const apply = process.argv.includes('--apply');

  const [
    totalPaths,
    v2Paths,
    legacyPaths,
    legacyBatches,
    legacyCandidates,
  ] = await Promise.all([
    prisma.learningPath.count(),
    prisma.learningPath.count({ where: { plannerVersion: PLANNER_VERSION_V2 } }),
    prisma.learningPath.count({
      where: {
        OR: [
          { plannerVersion: null },
          { plannerVersion: { not: PLANNER_VERSION_V2 } },
        ],
      },
    }),
    prisma.adaptivePathCandidateBatch.count(),
    prisma.adaptivePathCandidate.count(),
  ]);

  const summaryBefore = {
    mode: apply ? 'apply' : 'dry-run',
    totalPaths,
    v2PathsPreserved: v2Paths,
    legacyPathsToDelete: legacyPaths,
    legacyCandidateBatchesToDelete: legacyBatches,
    legacyCandidatesToDelete: legacyCandidates,
  };
  console.log('BEFORE:', JSON.stringify(summaryBefore));

  if (!apply) {
    console.log('Dry-run complete. Pass --apply to permanently purge legacy learning paths.');
    return;
  }

  const deletedCandidates = await prisma.adaptivePathCandidate.deleteMany({});
  const deletedBatches = await prisma.adaptivePathCandidateBatch.deleteMany({});
  const deletedLegacyPaths = await prisma.learningPath.deleteMany({
    where: {
      OR: [
        { plannerVersion: null },
        { plannerVersion: { not: PLANNER_VERSION_V2 } },
      ],
    },
  });

  const remainingPaths = await prisma.learningPath.count();
  const remainingV2 = await prisma.learningPath.count({
    where: { plannerVersion: PLANNER_VERSION_V2 },
  });

  console.log(
    'AFTER:',
    JSON.stringify({
      deletedCandidates: deletedCandidates.count,
      deletedBatches: deletedBatches.count,
      deletedLegacyPaths: deletedLegacyPaths.count,
      remainingTotalPaths: remainingPaths,
      remainingV2Paths: remainingV2,
    }),
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
