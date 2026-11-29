## Purpose

Defines the 16:9 single-screen adaptive classroom stage runtime, light/dark precision editorial visual system, registered semantic stage layouts, beat-driven HTML-native motion choreography, token-level formula assembly, and dual-layer stage/handout content consumption for interactive courses.

## ADDED Requirements

### Requirement: Classroom stage renders as a single-screen 16:9 adaptive viewport
The interactive classroom runtime SHALL present teaching steps inside a single-screen 16:9 stage canvas that proportionally adapts to any desktop, projection, or fullscreen viewport without internal vertical scrolling on the primary stage.

#### Scenario: Stage scales across window and fullscreen sizes
- **WHEN** a teacher or student views a lesson step in a non-16:9 browser window or activates browser fullscreen mode
- **THEN** the stage canvas SHALL scale proportionally to occupy the maximum available viewport area while preserving internal 16:9 geometry and minimum projection legibility
- **AND** the primary stage SHALL NOT introduce internal vertical scrollbars or clip visible content.

#### Scenario: Dense step content exceeds single-screen visual budget
- **WHEN** a step requires extended derivations, symbol dictionaries, full scripts, or background handout prose beyond the single-screen budget
- **THEN** the runtime SHALL separate concise visual anchors onto the stage across ordered beats
- **AND** SHALL provide an on-demand deep-dive handout drawer containing the complete self-contained reading material without scrolling the stage.

### Requirement: Classroom stage supports complete light and dark themes
The classroom stage SHALL provide cohesive light and dark visual themes that automatically follow the user's active theme preference while maintaining high classroom projection legibility and consistent semantic color roles.

#### Scenario: User switches between light and dark mode
- **WHEN** a teacher or student switches theme preference between light and dark modes
- **THEN** the stage canvas, typography, formulas, control plots, diagrams, and semantic highlight tokens SHALL switch cleanly without missing surface tokens or illegible contrast
- **AND** semantic formula and plot roles (known, transform, cancel, target, result, stable, unstable) SHALL remain distinguishable in both modes.

### Requirement: Stage steps render through registered semantic 16:9 layouts
The runtime SHALL render Classroom 2.0 steps through a finite set of registered semantic 16:9 layouts instead of collapsing all steps into a single vertical stack.

#### Scenario: Step selects a registered semantic layout
- **WHEN** a step manifest declares one of the registered semantic layouts (`hero-media-bridge`, `split-visual-explain`, `formula-assembly-theater`, `compute-lab-stage`, `code-walkthrough-stage`, `diagram-topology-stage`, `dual-compare-stage`, `live-poll-arena`, or `summary-infograph-hub`)
- **THEN** the runtime SHALL arrange modules according to that layout's explicit two-dimensional spatial regions
- **AND** an unregistered layout id SHALL fail manifest validation rather than silently degrading into an unvalidated vertical stack.

#### Scenario: Opening step integrates lesson intro video
- **WHEN** the opening step uses `hero-media-bridge` and a ready lesson intro video exists in the bound runtime bundle
- **THEN** the stage SHALL allow direct playback of the intro video alongside the step's core engineering conflict and capability objectives, with fallback or toggle to the opening visual comic.

#### Scenario: Code walkthrough step synchronizes code focus with visual output
- **WHEN** a step uses `code-walkthrough-stage`
- **THEN** advancing beats SHALL spotlight concise teaching code lines while dimming inactive lines
- **AND** the companion visual panel SHALL synchronize its displayed plot or system output with the active code beat.

### Requirement: Beat-driven HTML-native motion differentiates the stage from static slides
The runtime SHALL execute declarative beat-driven motion choreography—including text fade/dim focus, shared-element spatial movement and scaling, token-level formula assembly, and live graphical animation—synchronized to beat progression.

#### Scenario: Advancing a beat animates formula assembly and spatial focus
- **WHEN** the active beat advances within a step containing a formula assembly or multi-region stage
- **THEN** matching formula tokens SHALL smoothly translate, scale, recolor, or strike through into their new positions, and spatial regions SHALL smoothly resize and reposition between focus and anchor states
- **AND** when the user enables reduced-motion accessibility preferences, the same beat state transitions SHALL complete cleanly without disorienting motion.

### Requirement: Course entry and classroom waiting surfaces are role-focused and uncluttered
The redesigned course entry and teacher classroom waiting surfaces SHALL prioritize immediate role-appropriate actions and full-visibility classroom joining without legacy multi-screen chrome.

#### Scenario: Teacher launches class into fullscreen waiting poster
- **WHEN** an authorized teacher starts a Classroom 2.0 session
- **THEN** the waiting view SHALL display a high-contrast full-viewport join poster with a large QR code, prominent 6-digit join code, live joined student count, optional intro video preview, and a direct start-teaching action.
