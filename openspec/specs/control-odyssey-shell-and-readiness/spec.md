# control-odyssey-shell-and-readiness Specification

## Purpose
TBD - created by archiving change unify-control-workbench-and-odyssey-ui. Update Purpose after archive.
## Requirements
### Requirement: Control Odyssey page uses the unified platform AppShell
`/interactive-learning/control-odyssey` SHALL render inside `AppShell` with student navigation, breadcrumbs, `JourneyCompanionBar`, and floating-dock safe area metadata.

#### Scenario: Standalone or Arena-launched Control Odyssey loads
- **WHEN** a user visits `/interactive-learning/control-odyssey`
- **THEN** the page SHALL render the unified collapsible platform navigation and immersive scene container
- **AND** fallback loading states SHALL use semantic platform background and text tokens.

### Requirement: Arena bridge banner adapts cleanly to semantic platform themes
`OdysseyArenaBridgeShell` SHALL display challenge task metadata, return navigation, and official telemetry submission score using semantic platform tokens rather than isolated dark-only background overrides.

#### Scenario: Arena bridge displays challenge context
- **WHEN** `arenaTask` selects an Odyssey task
- **THEN** `OdysseyArenaBridgeShell` SHALL render with `surface-card` / `bg-card` semantic styling and preserve return-link query context.

### Requirement: GameCanvas communicates control-engine readiness without blocking start flows
`GameCanvas` SHALL track asynchronous control-engine readiness (`loading`, `ready`, `error`), provide a retry trigger on initialization failure using student-safe copy, and never block synchronous gameplay initiation buttons for uninitialized tests.

#### Scenario: Control engine loads asynchronously or encounters an error
- **WHEN** the control engine has not finished loading or fails initialization inside `GameCanvas`
- **THEN** `GameCanvas` SHALL render a status overlay explaining readiness or retry action without mentioning `Rust` or `WASM`.

