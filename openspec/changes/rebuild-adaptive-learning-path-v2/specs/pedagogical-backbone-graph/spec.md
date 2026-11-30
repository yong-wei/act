## Purpose

Defines the upper-layer Pedagogical Backbone Graph (PBG) and lightweight syllabus synchronization contract that provide a dense, acyclic capability skeleton for adaptive learning path planning while folding lower-level ActKG concepts for reference and telemetry aggregation.

## ADDED Requirements

### Requirement: Pedagogical Backbone Graph maintains structural integrity
The system SHALL maintain a curated Pedagogical Backbone Graph artifact (`pedagogical-backbone-graph.v1.json`) containing between 60 and 90 teaching capability units covering Modules 1 through 5 (31 lessons and all 231 handout sections), 7 vessel tracks totaling 140 atomic simulation step nodes (`sim:<vessel>:step-<01..20>`), and four edge types (`PREREQUISITE`, `DEEPENS`, `APPLIES_IN`, `REMEDIATES`).

#### Scenario: Graph validation runs against course assets
- **WHEN** the PBG validator runs
- **THEN** the `PREREQUISITE` subgraph SHALL contain zero cycles
- **AND** zero core capability units SHALL have degree 0 on the combined PBG graph
- **AND** all 31 lessons, 231 interactive handout sections, and 140 atomic vessel simulation steps SHALL map cleanly to valid skill unit identifiers without dangling references.

### Requirement: Seven vessel tracks enforce one-semester core and extended tiering
The PBG SHALL partition the 7 pure-code ship simulations into 4 one-semester core tracks (`destroyer`, `cruise`, `container`, `lng`) and 3 advanced/extended tracks (`drilling`, `icebreaker`, `dredger`), with each vessel exposing 20 independent atomic step nodes connected by explicit intra-ship prerequisite edges and grouped into pedagogical stages.

#### Scenario: Planner or launchpad inspects vessel metadata
- **WHEN** the launchpad or planner queries vessel tracks from the PBG
- **THEN** core vessels SHALL be marked with `core` tier and extended vessels SHALL be marked with `extended` tier
- **AND** each of the 140 step nodes SHALL expose sequence number, stage grouping, prerequisite steps, and linked capability units.

### Requirement: Lower-layer ActKG concepts fold many-to-one into PBG capability units
Every active projected concept in `authority-learning-content-manifest.json` SHALL fold via a many-to-one `canonicalId -> skillUnitId` mapping inside `actkgFolding`, consolidating synonym splits while keeping legacy cards, infographics, and textbook sections available as reference aids without occupying primary path steps.

#### Scenario: Assessment and reference evidence aggregates upward
- **WHEN** learner evidence or reference resources reference an underlying ActKG `canonicalId`
- **THEN** the folding map SHALL resolve that identifier to a valid `skillUnitId` in the PBG so evidence strengthens skill mastery estimates and reference materials attach to the matching drawer.

### Requirement: Syllabus blueprint reflects updated interactive handout structure
`course-content/syllabus-refactor/blueprint.md` SHALL preserve existing confirmed curriculum decisions while staying lightly synchronized with the 31 rewritten interactive handouts regarding official lesson titles, section counts, and capability unit coverage.

#### Scenario: Curriculum author inspects blueprint alignment
- **WHEN** `blueprint.md` is compared against the 31 runtime `interactive-handout.json` files
- **THEN** every lesson ID `1-1` through `5-6` SHALL match the published handout title and section count.
