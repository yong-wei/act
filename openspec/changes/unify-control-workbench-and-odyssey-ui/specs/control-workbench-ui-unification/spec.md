# control-workbench-ui-unification Specification

## Purpose

Define the analysis-first multi-zone layout, cloud state and snapshot synchronization behavior, and desensitized in-situ Konling AI teaching assistant integration for the unified Control Workbench shell.

## ADDED Requirements

### Requirement: Workbench arranges controls and primary instruments in stable zones
`ControlWorkbenchShell` SHALL organize the workspace into a compact top context strip, a secondary engineering control rail (sidebar on wide viewports and collapsible mobile sheets on narrow viewports), a primary instrument canvas, and an evidence/support footer while preserving all platform governance attributes.

#### Scenario: Wide viewport separates rail and instrument canvas
- **WHEN** the Control Workbench renders on desktop viewports
- **THEN** design flow, object selection, cloud snapshot management, and panel layout controls SHALL occupy a compact secondary rail
- **AND** active controller presets and response curves SHALL occupy the primary instrument canvas.

### Requirement: Workbench synchronizes drafts and snapshots with graceful guest fallback
The workbench shell SHALL integrate cloud persistence for layout, controller drafts, and named comparison snapshots when authenticated, and fall back to local session storage when unauthenticated (`401`).

#### Scenario: Signed-in student saves and compares a snapshot
- **WHEN** an authenticated student saves a named snapshot from the workbench
- **THEN** the snapshot SHALL persist via `/api/control-workbench/snapshots`
- **AND** selecting a saved snapshot for comparison SHALL overlay its stored response summary on supported preset charts.

#### Scenario: Unauthenticated visitor uses workbench locally
- **WHEN** cloud state loading receives HTTP `401`
- **THEN** the workbench SHALL switch silently to local session mode without blocking parameter editing or chart updates.

### Requirement: Workbench exposes desensitized context to the Konling AI assistant
The workbench shell SHALL sync current task title, preset, design step, and controller visibility to the optional Global AI context when available and SHALL never leak hidden black-box plant parameters or hidden official scenarios.

#### Scenario: Black-box task opens in-situ Konling entry
- **WHEN** a black-box challenge is active in the workbench
- **THEN** the Konling assistant entry point SHALL advertise black-box visibility only without including hidden transfer-function coefficients.
