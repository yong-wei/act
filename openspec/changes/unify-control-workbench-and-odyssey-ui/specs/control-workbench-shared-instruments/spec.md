# control-workbench-shared-instruments Specification

## Purpose

Define shared theme-aware UI instruments (`WorkbenchParamField`, `WorkbenchCurveChart`, `WorkbenchMetricStrip`, `WorkbenchSnapshotBar`) and real-time browser control-engine integration across composite, predictive, and black-box workbench presets.

## ADDED Requirements

### Requirement: Shared workbench presets use semantic platform theme tokens
`CompositeControlPreset`, `PredictiveControlPreset`, and `BlackBoxIdentificationPreset` SHALL render with semantic platform theme tokens compatible with both light and dark themes rather than hardcoded dark slate classes.

#### Scenario: Light and dark theme consistency
- **WHEN** any shared workbench instrument or preset card renders
- **THEN** surfaces, borders, text hierarchy, and interactive focus states SHALL bind to semantic platform classes such as `surface-card`, `bg-card`, `border-border`, `text-foreground`, `text-subtle`, and `text-primary`.

### Requirement: Shared SVG chart renders multi-series curves with interactive readout
`WorkbenchCurveChart` SHALL render multi-series time/waveform curves, optional reference bounds, snapshot comparison overlays, and interactive hover/focus readouts with stable geometry and honest loading, empty, or error states.

#### Scenario: Pinned snapshot comparison curve overlays active preview
- **WHEN** a user selects a saved snapshot containing curve points while tuning parameters
- **THEN** `WorkbenchCurveChart` SHALL render both the live response series and a dashed comparison overlay curve.

### Requirement: Presets drive live browser curves without leaking official-only metrics
Composite and predictive presets SHALL invoke the compact browser control analysis engine with sequence guarding to display live step and control waveforms, while black-box presets SHALL visualize dataset excitation/output traces and lazy-loaded six-degree-of-freedom preview roll/fin waveforms.

#### Scenario: Predictive local preview keeps hidden official scenarios undisclosed
- **WHEN** `PredictiveControlPreset` runs a local browser preview
- **THEN** `hiddenScenarioWorst` SHALL remain marked as official-only (`隐藏场景指标仅官方评测后参与总分`) in the metric strip.

### Requirement: Student-visible instrument copy avoids internal engine terms
All student-visible labels, badges, and status messages in shared workbench components and presets SHALL NOT expose internal implementation words (`Rust`, `WASM`, `积分器`) or internal machine identifiers.

#### Scenario: Engine analysis status is displayed
- **WHEN** a preset shows live calculation or virtual preview readiness
- **THEN** it SHALL describe the subsystem as `控制引擎` or `实时分析` in Chinese.
