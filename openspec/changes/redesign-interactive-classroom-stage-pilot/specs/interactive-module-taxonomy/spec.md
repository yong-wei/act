## ADDED Requirements

### Requirement: Unified classroom control lab is a registered shared compute capability
The interactive module taxonomy SHALL register `control-stage-lab` as a shared Rust/WASM-backed compute capability under canonical `compute.panel` for interactive classroom exploration (first/second-order time response with envelope and tolerance bands, analytical performance metrics, directly draggable s-plane pole-to-response mapping, three-domain linkage, and specification feasible-region overlays).

#### Scenario: Manifest declares the shared classroom control lab capability
- **WHEN** a runtime manifest module declares `kind: compute.panel` with `payload.capabilityRef: control-stage-lab` and a valid declared preset/mode payload
- **THEN** the module registry gate SHALL recognize `control-stage-lab` as a registered shared capability
- **AND** all numerical curves, metrics, and constraint regions SHALL be produced by the shared Rust/WASM control engine without course-private TypeScript physics or step-response formulas.

#### Scenario: Course embeds private TypeScript response math
- **WHEN** a Classroom 2.0 pilot or migrated course computes step responses, damping metrics, or feasible regions in TypeScript outside the registered Rust/WASM boundary
- **THEN** implementation validation SHALL fail
- **AND** the failure SHALL require routing the calculation through `control-stage-lab` and the shared Rust/WASM engine.

### Requirement: Stage choreography metadata remains orthogonal to canonical module classes
Classroom 2.0 stage layout, beat sequencing, deep-dive handout drawers, teacher speaker notes, and intro media bridges SHALL be represented as step-level or orthogonal module metadata rather than introducing new course-specific or presentation-specific module classes.

#### Scenario: Manifest v2 declares beats, formula assembly tokens, and speaker notes
- **WHEN** a Manifest v2 step declares `stage_layout`, `beats`, `handout_drawer`, `speaker_notes`, `media_bridge`, or formula token assembly metadata
- **THEN** every module within the step SHALL continue using only registered finite canonical module classes (`content.*`, `visual.*`, `activity.*`, `compute.panel`, `analytics.summary`, `layout.support`)
- **AND** existing Manifest v1 courses without these optional v2 fields SHALL continue passing validation unchanged.
