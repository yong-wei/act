## Purpose

Defines the zero-blocking, multi-path, vessel-driven adaptive learning path system (`/learning-path`), its deterministic multi-source planning and gentle prefix-immutable evolution engine, silent async LLM enrichment, cross-page companion navigation, and strict role boundaries.

## ADDED Requirements

### Requirement: Zero-form launchpad supports four entry paths and three live-switchable modes
The `/learning-path` workspace SHALL launch users directly into active routes (or a zero-form launchpad for first-time learners) supporting four creation entries (`vessel` featuring 4 one-semester core vessels prominently and 3 extended vessels in a collapsible band, `course-volume` for Vol 1–5, automatic `weakness` breakthrough, and `custom-intent` via one-sentence natural language input) and three live-switchable planning modes (`pbl-engineering`, `systematic-mastery`, `diagnostic-sprint`).

#### Scenario: Unbound student generates a core-vessel learning path immediately
- **WHEN** a logged-in student with zero historical records and no class binding selects the 055 Destroyer core card on `/learning-path`
- **THEN** the engine SHALL return and render a complete multi-stage executable path within 200ms of deterministic planning without blocking forms, class-binding prompts, or empty-path failures.

#### Scenario: One-sentence custom intent parses with deterministic fallback
- **WHEN** a learner enters a natural-language goal such as "想通过邮轮仿真补强频域稳定裕度"
- **THEN** the intent endpoint SHALL map it to matching PBG skill units, vessel track, and mode even if the external LLM service is unconfigured or times out.

### Requirement: Long-horizon roadmap decouples total curriculum progression from Session Lens focus
Generated paths SHALL organize full 3–5 stage multi-modal roadmaps (combining interactive handout sections, inline quickchecks, micro-labs, interactive courses, and atomic vessel simulation steps without an arbitrary 12-step cap), while a live `Session Lens` selector (`25m`, `45m`, `90m`) highlights the current session's recommended execution window without truncating or failing path generation.

#### Scenario: Switching Session Lens preserves full roadmap
- **WHEN** a learner switches Session Lens between 25m, 45m, and 90m on an active path
- **THEN** the complete node list and progress SHALL remain intact while the highlighted daily focus window updates to fit the chosen duration.

### Requirement: Learners can maintain multiple parallel active learning paths
Students SHALL be able to create, view, switch between, archive, and delete multiple concurrent active learning paths (for example, one ship-driven PBL track alongside one course-volume revision track).

#### Scenario: Student runs two parallel active paths
- **WHEN** a student creates a Volume 3 path while keeping an existing Destroyer path active
- **THEN** both paths SHALL persist as active routes selectable from the top parallel-route switcher with independent current-node cursors and completion tracking.

### Requirement: Atomic simulation steps interleave and fold cleanly across stages
All 7 vessels × 20 simulation steps SHALL be tracked as independent atomic path nodes with step-level deep links (`/simulations/{vesselKey}?step={sequence}&pathId=...&pathNodeId=...`), while consecutive simulation steps in the same stage render inside collapsible stage step groups on `/learning-path`.

#### Scenario: Cross-page handout or simulation completion updates active path progress
- **WHEN** a learner navigates from `/learning-path` to a deep-linked handout anchor or vessel simulation step via the Journey Companion Bar and marks it complete (or submits passing telemetry via `HandoutReadingProgress` / `StepSubmissionAttempt`)
- **THEN** the corresponding path node SHALL be marked completed and the active cursor SHALL advance smoothly.

### Requirement: Completed prefix stays immutable during silent cold-start and two-tier gentle evolution
As background signals accumulate from `HandoutReadingProgress`, `StepSubmissionAttempt`, `StudentModelArtifact`, `ComparisonArtifact`, `VirtualSimulationReport`, and `AdaptiveAssessmentAnswer`, all completed prefix nodes and their order SHALL remain permanently locked, while adaptation uses two gentle tiers: (1) appending 1–2 skippable remediation detour micro-nodes after local failures/misconceptions, and (2) offering a non-intrusive diff banner to adopt suffix optimization or next-stage extension once evidence stabilizes.

#### Scenario: Failed quickcheck inserts a skippable remediation branch without altering completed steps
- **WHEN** a learner answers an inline quickcheck incorrectly on a path node
- **THEN** completed prefix nodes SHALL remain unchanged
- **AND** up to two remediation detour nodes flagged `skippable: true` SHALL appear immediately after the current node with a single-click skip option.

### Requirement: LLM narrative enrichment operates asynchronously with zero frontend failure perception
Personalized route introductions, stage transitions, and node guidance copy SHALL be generated asynchronously in the background after deterministic path creation and cached on the path record; narrative slots SHALL consume zero visual placeholder space before generation and SHALL remain completely silent (zero error banners, toasts, or broken placeholders) if generation fails or LLM credentials are absent.

#### Scenario: LLM service is unavailable or times out during background narrative generation
- **WHEN** `/api/learning-path-v2/[id]/narrative` cannot obtain LLM output within timeout or lacks provider credentials
- **THEN** the endpoint SHALL return a non-error silent status and the frontend SHALL keep rendering the deterministic path cleanly without any error message or spinner.

### Requirement: Reference aids live in an on-demand drawer and cross-page companion bar connects surfaces
Legacy `knowledge_card`, `infographic`, and `textbook_section` materials SHALL appear only inside the node's on-demand「随身参考」drawer rather than occupying primary roadmap steps, while interactive handouts, interactive courses, and the 7 vessel simulations SHALL render the lightweight Journey Companion Bar when an active path context is present.

#### Scenario: Learner inspects reference aids and navigates to a learning resource
- **WHEN** a learner views a node in `/learning-path` and opens its「随身参考」drawer, then launches the node's handout or ship simulation target
- **THEN** cards, infographics, and textbook sections SHALL remain scoped inside the drawer rather than appearing as standalone main-path steps
- **AND** the destination page SHALL display the Journey Companion Bar linking back to `/learning-path` with next-step completion control.

### Requirement: Zero class-binding block, sandbox isolation, and strict role viewing separation
Students SHALL generate and execute individualized paths without class binding or teacher-assigned routes; teachers and administrators visiting `/learning-path` SHALL operate strictly inside an isolated personal sandbox (`pathStatus: 'sandbox'`) without writing student learning data; teachers SHALL view read-only path progress exclusively for students enrolled in their own classes, while administrators SHALL view read-only platform-wide path progress inside `/admin/states`.

#### Scenario: Teacher attempts to inspect a student outside their assigned classes
- **WHEN** a teacher requests `/api/learning-path-v2/teacher/classes/[classId]/students/[studentId]` for a class they do not own
- **THEN** the server SHALL reject the request with HTTP 403 Forbidden.

#### Scenario: Student-facing path surfaces never leak internal system keys
- **WHEN** any student-facing `/learning-path` screen, companion bar, or narrative renders
- **THEN** it SHALL NOT display raw `PBG`, `ActKG`, `WASM`, `Rust`, `canonicalId`, `skillUnitId`, `plannerVersion`, internal event keys, or content hashes.
