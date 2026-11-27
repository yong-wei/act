## Purpose

Defines the pilot delivery requirements for redesigning Unit `1-1` and Unit `2-2` onto the Classroom 2.0 stage engine and Manifest v2 authoring pipeline while isolating the remaining 29 interactive courses from regressions during pilot qualification.

## ADDED Requirements

### Requirement: Unit 1-1 pilot delivers a 13-step panoramic dynamic stage
Unit `1-1` (`unit-1-1-see-the-full-picture`) SHALL be migrated to Classroom 2.0 as a 13-step Manifest v2 course replacing static multi-module walls with integrated intro video, interactive control plots, formula assembly, and dedicated spotlight code walkthrough steps.

#### Scenario: Unit 1-1 pilot renders end-to-end
- **WHEN** a teacher or student steps through Unit `1-1` in Classroom 2.0
- **THEN** Step 1 SHALL integrate the runtime `1-1-intro-video.mp4` asset with capability objectives, core open-loop and feedback diagnosis steps SHALL use Rust/WASM-backed dynamic plots and formula assembly instead of 13-module vertical stacks, and Steps 9–10 SHALL present concise spotlighted MATLAB/Octave diagnostic and feedback commands paired with live visual plots while placing full scripts in the deep-dive handout drawer
- **AND** no step SHALL rely on lesson-private hardcoded quiz arrays or legacy duplicated AI panels.

### Requirement: Unit 2-2 pilot eliminates G1 hardcoded JSX and TS math approximations
Unit `2-2` (`unit-2-2-time-response`) SHALL be migrated off its legacy hardcoded TSX step panels and TypeScript math approximations onto the canonical `authoring -> export -> runtime` Manifest v2 pipeline powered by the shared Rust/WASM compute kernel.

#### Scenario: Unit 2-2 pilot delivers POE time-domain exploration and derivations
- **WHEN** a teacher or student steps through Unit `2-2` in Classroom 2.0
- **THEN** the course SHALL deliver 13 single-screen steps covering the intro conflict, first-order 63.2% time-constant anchor, second-order continuous damping spectrum with directly draggable s-plane poles, on-curve hotspot identification for `tr/tp/Mp/ts`, multi-beat token-assembled formula derivation, worked examples including a class-wide feasible-region parameter tuning challenge, a concise code walkthrough step, targeted post-test, and summary infographic
- **AND** all time-domain curves, envelopes, tolerance bands, performance metrics, and feasible-region boundaries SHALL be computed by the shared Rust/WASM kernel with zero course-private TypeScript simulation math files remaining.

### Requirement: Pilot delivery preserves complete isolation for the remaining 29 courses
During pilot rollout of `1-1` and `2-2`, all other 29 interactive units and standard courses SHALL continue operating through their existing routes, manifests, and renderers without behavioral or visual regression.

#### Scenario: Non-pilot course is opened after pilot changes
- **WHEN** a teacher, student, or automated test opens any course other than `1-1` and `2-2`
- **THEN** its entry, waiting, teacher, student, and demo routes SHALL continue functioning unchanged on the existing v1 runtime path
- **AND** shared runtime and manifest parser changes SHALL remain backward compatible with all existing v1 runtime manifests.
