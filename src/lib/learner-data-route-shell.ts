export type LearnerDataSurfaceHref =
  | '/dashboard'
  | '/profile'
  | '/profile/growth'
  | '/profile/evidence'
  | '/learning-path';

export interface LearnerDataRouteShell {
  routeFamily: 'learner-data-pathway';
  routeIdentity: string;
  owningChange: string;
  archetype: 'learner-record-pathway';
  mobileBehavior: string;
  dockBehavior: string;
  visualEvidence: {
    requiredThemes: ['light', 'dark'];
    requiredWidths: [1440, 320];
  };
  semantics: string[];
  statusVocabulary: readonly string[];
  nextActions: readonly string[];
}

const ROUTE_IDENTITIES: Record<LearnerDataSurfaceHref, string> = {
  '/dashboard': 'student-cockpit',
  '/profile': 'profile-overview',
  '/profile/growth': 'growth-center',
  '/profile/evidence': 'evidence-browser',
  '/learning-path': 'adaptive-practice',
};

export function buildLearnerDataRouteShell(
  href: LearnerDataSurfaceHref,
): LearnerDataRouteShell {
  return {
    routeFamily: 'learner-data-pathway',
    routeIdentity: ROUTE_IDENTITIES[href] ?? 'profile-overview',
    owningChange: 'redesign-learner-data-and-report-surfaces',
    archetype: 'learner-record-pathway',
    mobileBehavior: 'path-evidence-next-action-stack',
    dockBehavior: href === '/dashboard' ? 'learner-action-dock' : 'contextual-review-dock',
    visualEvidence: {
      requiredThemes: ['light', 'dark'],
      requiredWidths: [1440, 320],
    },
    semantics: [
      'ability-profile',
      'current-path',
      'evidence-timeline',
      'recommendations',
      'practice',
      'next-action',
    ],
    statusVocabulary: ['confidence', 'sourceCoverage', 'readiness', 'fallback'],
    nextActions: [
      'start-practice',
      'review-evidence',
      'open-interactive-learning',
      'enter-simulation-or-arena',
    ],
  };
}
