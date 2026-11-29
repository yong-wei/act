# Specification: Interactive Live Diagrams & Structural Controls

## ADDED Requirements

### Requirement: Single-Source Live Vector Diagrams with Embedded KaTeX Overlay
The system SHALL render declarative technical diagrams (`:::diagram{ref="..." caption="..."}` and Classroom 2.0 `diagramRef`) as scalable SVG vector geometry paired with percentage-anchored governed KaTeX HTML overlays without using SVG `<foreignObject>`.

#### Scenario: Interactive handout and classroom stage render live diagram with KaTeX
- **WHEN** a handout section or Classroom 2.0 step references a registered `diagramRef`
- **THEN** the diagram renders natively using SVG primitives and `--stage-*` theme tokens with valid KaTeX formulas and zero `.katex-error` nodes.

### Requirement: Structural Control Interactions Beyond Transfer-Function Sliders
The system SHALL provide interactive structural labs for block-diagram signal tracing and step-by-step series/parallel/feedback reduction, signal-flow Mason gain path/loop highlighting with optional block↔SFG isomorphic switching, and interactive end-of-lesson knowledge overviews.

#### Scenario: Student interacts with block reduction or Mason SFG studio
- **WHEN** the user activates reduction steps or selects a forward path / feedback loop in the studio
- **THEN** the active topological elements highlight in the diagram and the live KaTeX derivation updates to reflect the selected step or Mason term.

### Requirement: Single-Source Vector PDF Export Parity
The publication PDF pipeline SHALL pre-render every referenced `:::diagram` (using server Rust/WASM `computeControlAnalysisServer` for control-system plots) into self-contained publication-light vector PDF figures (`media/rendered/<ref>.pdf`) embedded directly into XeLaTeX output, and publishing gates SHALL fail if any referenced diagram lacks a valid spec or vector PDF artifact.

#### Scenario: Build publication PDF for migrated lesson
- **WHEN** `build-publication-handout-pdfs.mjs --lesson 1-2` runs
- **THEN** all referenced `1-2` diagrams export as vector PDFs with `%PDF-` headers and embed cleanly in `1-2-handout.pdf`.
