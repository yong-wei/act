# Proposal: Live Vector Diagrams, Embedded Math Overlays, and Structural Control Interactions

## Problem Statement
1. Across the 31-lesson interactive handout book and 5 Classroom 2.0 manifests (`1-1`, `2-2`, `3-5`, `3-7`, `3-8`), ~203 technical figures (block diagrams, signal flow graphs, analytical/control plots, physical schematics, architecture flows, and overview summaries) are still rendered as static raster images.
2. Static images break visual unity across light/dark platform themes, blur on zoom, prevent structural interactivity, and cannot embed sharp theme-aware KaTeX mathematical notation.
3. Beyond Rust/WASM transfer-function simulations and MCQ quizzes, students need structural control interactions (block diagram signal path tracing, step-by-step series/parallel/feedback reduction with KaTeX derivations, block↔SFG isomorphism switching, Mason's gain formula path/loop highlighting, Routh table tracing, and interactive lesson overviews).

## Goals
- Replace all static technical figures with declarative single-source live vector + interactive components (`:::diagram{...}` / `diagramRef`) shared identically by the HTML Handout Book, Classroom 2.0 16:9 Stage, A4 Web Print, and XeLaTeX PDF export.
- Render mathematical formulas inside diagrams using SVG vector geometry + HTML KaTeX anchor overlays (explicitly forbidding SVG `<foreignObject>`) with matching high-contrast publication-light PDF exports via Playwright Chromium.
- Fix remaining raw LaTeX text leaks in `FormulaAssemblyStage` titles/notes and `HandoutBookHub` summaries.
- Complete Volume 1 (`1-1`..`1-5`) plus `2-1` (27 diagrams + classroom 2.0 structural integrations + interactive lesson overviews) as the reference benchmark before rolling out Volumes 2–5.

## Non-Goals
- Retaining or regenerating editorial cover comics (`*-cover-comic.png`) is deferred unless specified per lesson; cover comics remain untouched in Phase 1.
- Adding TypeScript ODE steppers or transfer-function discretizers is forbidden; all control-system step/Bode/Nyquist/root-locus data in live plots must use the Rust/WASM `control-engine`.
