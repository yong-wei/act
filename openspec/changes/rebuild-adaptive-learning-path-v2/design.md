## Context

Motivated by `proposal.md`, ACT Path 2.0 replaces the blocked legacy planning stack via a Strangler Fig cutover over upgraded course content:
- 31 rewritten `interactive-handout.json` files (231 sections, 56 micro-labs, 68 quickchecks) aligned 1:1 with `course-content/syllabus-refactor/blueprint.md` (5 modules / 31 lessons).
- 32 interactive course manifests (`interactive-manifest.json`, 481 steps).
- 7 pure-code ship simulation courses (`src/resources/simulations/experiments/catalog/*.json`, 20 atomic steps each = 140 steps).
- Existing Prisma tables (`LearningPath`, `LearningPathExecution`, `HandoutReadingProgress`, `StepSubmissionAttempt`, `StudentModelArtifact`, `ComparisonArtifact`, `VirtualSimulationReport`, `AdaptiveAssessmentAnswer`, `LearnerPortraitCurrentState`, `StudentPortraitV2Snapshot`).

## Goals / Non-Goals

**Goals:**
- Build a compact, connected Pedagogical Backbone Graph (PBG: 60–90 capability units + 140 atomic vessel steps + 4 edge types + ActKG many-to-one folding) and lightly synchronize `blueprint.md` lesson titles and section mappings.
- Enforce fail-closed semantic binding to PBG during online runtime publication (`publish-runtime.py`), auto-generating `course-content/runtime/learning-path/asset-index.v2.json`.
- Build `src/features/learning-path-v2/` as a deterministic, zero-blocking planner with real-time multi-source signal aggregation, multi-path parallelism, Session Lens time windowing, prefix-immutable two-tier gentle evolution, and progressive async zero-perception LLM narrative enrichment (`src/lib/ai/provider-runtime.ts`).
- Deliver modular UI surfaces: `/learning-path`, `/interactive-learning/adaptive-practice`, cross-page `JourneyCompanionBar`, `?step=` deep-linking in ship simulations, and read-only teacher (own class) & admin (all students) views.
- After verification, completely retire `/assessment/adaptive-practice` (no redirect), delete legacy planning modules/APIs/tests, decouple `konling-agent-runtime.ts` from legacy path tools, and purge legacy `LearningPath` database rows.

**Non-Goals:**
- Modifying 3D vessel models, Rust/WASM numerical solvers, or simulation scoring rubrics.
- Offline path planning or client-side local fallback asset indexes (platform runs online-only; campus deployments consume synced `course-content/runtime/` snapshots).
- Teacher path-assignment workflows or class-binding admission gates.
- Pushing to remote git or deploying to production/campus before explicit user sign-off.

## Decisions

### 1. Two-Layer Graph Decoupling (PBG + ActKG Folding)
- **Choice**: Author `pedagogical-backbone-graph.v1.json` (60–90 capability units + 140 `sim:<vessel>:step-<01..20>` nodes) over 4 edge types (`PREREQUISITE`, `DEEPENS`, `APPLIES_IN`, `REMEDIATES`), and fold the 1,234 ActKG concepts via explicit many-to-one `actkgFolding: canonicalId -> skillUnitId`.
- **Rationale**: Fixes ActKG synonym splitting and 67.6% isolation without invalidating historical assessment/portrait telemetry. Reference aids (`knowledge_card`, `infographic`, `textbook_section`) stay indexed by `skillUnitId` inside an on-demand drawer rather than diluting main learning steps.
- **Alternative rejected**: Direct manual cleanup of 1,234 ActKG nodes — brittle across authoring releases and leaves reference clutter in primary steps.

### 2. Seven-Vessel Tiering & Atomic 20-Step Modeling
- **Choice**: Expose 4 one-semester core vessels (`destroyer`, `cruise`, `container`, `lng`) on the primary launchpad and place 3 specialized vessels (`drilling`, `icebreaker`, `dredger`) in a collapsible "高阶/拓展探索" band. Model every step (`1..20`) as an independent graph node with intra-ship prerequisite edges and stage group metadata (`groupId`).
- **Rationale**: Enables interleaving vessel steps across Vol 1–5 (e.g., 055 Steps 1–5 with Vol 1–2, Steps 6–15 with Vol 3–4, Steps 16–20 with Vol 4–5) and per-step status sync with `StepSubmissionAttempt`, while keeping visual hierarchy compact via collapsible stage cards.

### 3. Publish-Time Binding Validation & Read-Only Index
- **Choice**: Compile and validate `asset-index.v2.json` inside `scripts/learning-path/build-path-asset-index.ts`, automatically triggered by `scripts/runtime-release/publish-runtime.py` whenever publishing `course-content/runtime` (skipping synthetic temp-dir test roots unless targeted).
- **Rationale**: Guarantees 100% of newly published handouts, interactive courses, and vessel steps have PBG semantic bindings before reaching production, while runtime planning stays `<200ms` in-memory over verified JSON.

### 4. Reusing `LearningPath` Without Destructive Schema Churn
- **Choice**: Store v2 paths in existing `prisma.learningPath` tagged with `plannerVersion: 'act-path-v2'`, `pathStatus: 'active' | 'completed' | 'archived' | 'sandbox'`, typed JSON payloads (`pathPayload`, `explanationPayload`, `inputSnapshot`), and idempotent `LearningPathExecution` rows.
- **Rationale**: Existing schema already supports multiple rows per `userId` (`@@index([userId, goalId, pathStatus])`), avoiding risky schema migrations while enabling Phase 4 cleanup to isolate and delete `plannerVersion IS NULL OR plannerVersion != 'act-path-v2'`.

### 5. Deterministic Core + Silent Async LLM Narrative
- **Choice**: Build and persist the complete path deterministically first (`POST /api/learning-path-v2`), then optionally trigger `POST /api/learning-path-v2/[id]/narrative` from the client in the background. Narrative UI slots take zero layout height before completion and never render loaders or error states if LLM is unconfigured/slow/failing. Custom one-sentence intent uses LLM JSON parsing with deterministic keyword fallback (`POST /api/learning-path-v2/parse-intent`).
- **Rationale**: Zero perceived latency and 100% reliability even when external LLM endpoints throttle or time out.

### 6. Strangler Fig Rollout & Complete Legacy Deletion
- **Choice**: Build and browser-verify `/learning-path`, `/interactive-learning/adaptive-practice`, `JourneyCompanionBar`, and teacher/admin read-only panels first (Phase 0–3); only then delete `/assessment/adaptive-practice`, `/api/learning-paths/*`, `/api/adaptive/path-advisor-*`, `src/features/personalization/path-planning/`, obsolete `experience/` journey files, and execute `scripts/db/purge-legacy-learning-paths.ts` (Phase 4). Preserve non-path callers (e.g., Konling regular chat, teacher diagnosis) via clean decoupling.

## Risks / Trade-offs

- **[Risk] Deleting legacy modules breaks non-path callers (`konling-agent-runtime.ts`, `/profile`, `/arena`, `/missions`)** → Audit every caller with `rg` before deletion; update links to `/learning-path` or `/interactive-learning/adaptive-practice`, remove legacy path advisor tools cleanly from Konling, and verify with full `NODE_OPTIONS="--max-old-space-size=8192" npm run typecheck`.
- **[Risk] `publish-runtime.py` hook slows or breaks synthetic test-root unit tests** → Only auto-run `build-path-asset-index.ts` when `root == DEFAULT_ROOT.resolve()` and `--skip-path-index` is not passed.
- **[Risk] Replaying real evidence alters completed prefix during suffix optimization** → Enforce invariant in `evolution.ts` & tests: nodes in `completedNodeIds` / prior to `currentNodeIndex` are immutable; Layer 1 inserts skippable detours after current node; Layer 2 proposes suffix-only diff requiring explicit adopt action.
- **[Risk] Simulation deep-linking `?step=` could conflict with stored step progression** → Honor `?step=N` only as initial UI focus/tab scroll target when within `1..20`, leaving `StepSubmissionAttempt` gating and rust/WASM simulation runtime untouched.

## Migration Plan

1. Phase 0–1: Author & validate PBG, `blueprint.md` lightweight sync, semantic binding compiler, and `publish-runtime.py` hook.
2. Phase 2–3: Ship `src/features/learning-path-v2/`, APIs, `/learning-path`, `/interactive-learning/adaptive-practice`, nav switch, `JourneyCompanionBar`, teacher/admin views; run Vitest + typecheck + live Playwright/browser verification.
3. Phase 4: Execute legacy deletion (routes/engines/APIs/tests), run `scripts/db/purge-legacy-learning-paths.ts --apply` on local dev DB, verify zero TypeScript errors, verify `/assessment/adaptive-practice` returns 404, and run targeted regression checks.
