## MODIFIED Requirements

### Requirement: Legacy adaptive entrypoints have a zero-production-import gate

Legacy adaptive entrypoints SHALL be deleted only after predecessor Personalization/Path 2.0 migrations are qualified at the intended revision and a current production import graph proves zero imports, dynamic loads, re-exports or active callers. After ACT Path 2.0 (`/learning-path` and `/interactive-learning/adaptive-practice`) passes end-to-end verification, all legacy adaptive path entrypoints, planning engines, legacy APIs, and the `/assessment/adaptive-practice` route SHALL be completely deleted with zero production imports, dynamic loads, re-exports, or route redirects remaining.

#### Scenario: A residual production import exists

- **WHEN** the inventory or architecture scan finds a production import, dynamic load or re-export of a retired adaptive entrypoint
- **THEN** retirement SHALL fail closed
- **AND** the entrypoint SHALL remain listed as unresolved debt until its caller is migrated and reverified.

#### Scenario: Only tests reference a retired symbol

- **WHEN** a retired symbol is referenced only by characterization fixtures or historical documentation
- **THEN** those references SHALL be classified explicitly
- **AND** they SHALL not justify retaining a production facade or authority.

#### Scenario: The current-head denominator is incomplete

- **WHEN** any in-scope retired production path lacks a consumer scan or deletion verification at the intended revision
- **THEN** the retirement tranche SHALL remain unqualified
- **AND** a count of zero for the other paths SHALL not substitute for the missing record.

#### Scenario: Legacy adaptive-practice route is permanently retired without redirect

- **WHEN** a client requests `/assessment/adaptive-practice` after Phase 4 retirement completes
- **THEN** the server SHALL NOT redirect to `/learning-path` or `/interactive-learning/adaptive-practice`
- **AND** the obsolete route module and legacy path-planning tree (`src/features/personalization/path-planning/`, `/api/learning-paths/*`, `/api/adaptive/path-advisor-*`) SHALL be absent from the codebase with zero compilation errors.

### Requirement: Shared historical storage is preserved by ownership

Retirement MUST preserve non-path assessment tables (`AdaptiveAssessmentSession`, `AdaptiveAssessmentAnswer`, `StudentPortraitV2Snapshot`, `HandoutReadingProgress`, `StepSubmissionAttempt`) and `LearningPath` schema compatibility for ACT Path 2.0 (`plannerVersion = 'act-path-v2'`). Phase 4 retirement SHALL run an explicit idempotent cleanup script to purge obsolete legacy `LearningPath` records (`plannerVersion IS NULL OR plannerVersion != 'act-path-v2'`) and legacy `AdaptivePathCandidateBatch` rows without removing any `act-path-v2` paths.

#### Scenario: A legacy table serves another domain

- **WHEN** a current non-adaptive domain still reads a legacy `Question` or `UserAnswer` table
- **THEN** the table and explicitly owned adapter MAY remain
- **AND** the retired adaptive authority SHALL not continue writing or exposing a competing attempt contract.

#### Scenario: Legacy LearningPath history purge script runs after cutover

- **WHEN** `scripts/db/purge-legacy-learning-paths.ts --apply` runs against the database
- **THEN** all `AdaptivePathCandidate` / `AdaptivePathCandidateBatch` rows and all `LearningPath` rows where `plannerVersion` is null or not equal to `'act-path-v2'` (plus their cascaded legacy execution/deviation/intervention/decision rows) SHALL be removed
- **AND** all existing `act-path-v2` rows SHALL remain completely intact.
