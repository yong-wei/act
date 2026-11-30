## Purpose

Defines the publish-time fail-closed semantic binding gate and automatic online path asset index refresh (`asset-index.v2.json`) executed whenever teaching runtime assets are published.

## ADDED Requirements

### Requirement: Runtime publication enforces fail-closed PBG semantic binding
Every online publication of the course runtime SHALL validate that all interactive handout sections (231 sections), interactive courses (32 units), vessel simulation atomic steps (140 steps), and plannable interactive tools/assessments declare valid `skillUnitIds` present in the Pedagogical Backbone Graph.

#### Scenario: A newly added or modified resource lacks valid semantic binding
- **WHEN** the path asset index builder or runtime publisher runs against a resource whose PBG binding is missing or references a nonexistent `skillUnitId`
- **THEN** validation SHALL fail closed with a clear offending resource diagnostic and abort publication.

#### Scenario: Synthetic test directories publish without full runtime tree
- **WHEN** `publish-runtime.py` is invoked against an isolated temporary directory or with `--skip-path-index` during unit tests
- **THEN** it MAY bypass full-repo asset index compilation while continuing to fail closed on default runtime releases.

### Requirement: Runtime publication automatically refreshes the online path asset index
When all semantic bindings pass, the compiler SHALL emit an updated `course-content/runtime/learning-path/asset-index.v2.json` containing primary plannable assets and `referenceAidsBySkillUnit` before CAS tree hashing completes so online path planning always reads synchronized published resources.

#### Scenario: Publish completes after adding a handout section or binding update
- **WHEN** `publish-runtime.py` finishes validating the default runtime tree
- **THEN** `course-content/runtime/learning-path/asset-index.v2.json` SHALL contain an up-to-date `pbgHash`, all plannable primary nodes with deep-link URLs, and drawer-scoped reference aids.
