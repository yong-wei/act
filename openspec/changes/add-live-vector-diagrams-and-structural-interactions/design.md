# Design: Live Diagram Engine & Single-Source Vector PDF Projection

## Architecture
```
Authoring Markdown (:::diagram{ref="..."}) & Classroom Manifest (diagramRef)
        │
        ▼  Single Source Registry: src/lib/interactive-handout/diagrams/
   LiveDiagramSpec (union)
   ├── block-diagram        -> BlockDiagramStudio (path highlight, reduction steps, open/closed toggle)
   ├── signal-flow          -> SignalFlowMasonStudio (P_k / L_i / non-touching loops, Mason KaTeX formula, block↔SFG toggle)
   ├── live-plot            -> LiveControlPlot (Rust/WASM multi-gain/four-view/sweep + analytic 2D s-plane fields & curves)
   ├── architecture-flow    -> ArchitectureFlowDiagram (modeling paths, physical actuators, causality chains)
   └── interactive-overview -> InteractiveLessonOverview (quadrant/hub click exploration + KaTeX takeaways)
        │
        ├──► Browser Reader & Classroom 2.0 Stage: <LiveDiagramCanvas> SVG + absolute KaTeX DOM overlay (`theme="auto"`)
        ├──► Web A4 Print (/handout-print): <LiveDiagramRenderer theme="print" /> inline vector SVG + KaTeX
        └──► XeLaTeX Publication PDF: render-live-diagrams-for-pdf.ts renders static markup + Rust/WASM server results
             via Playwright Chromium into `course-content/runtime/lessons/<id>/media/rendered/<ref>.pdf`
```

## Key Invariants
1. **No `<foreignObject>`**: SVG handles crisp paths, grids, blocks, summing junctions, nodes, arrows, and motion highlights inside a fixed `aspectRatio` box; mathematical formulas sit in a matching percentage-positioned HTML overlay using `tryRenderGovernedKatex`.
2. **Rust/WASM Authority**: Any continuous/closed-loop step, Bode, Nyquist, or root-locus curve plotted in `live-plot` must come from `useControlEngine` in the browser and `computeControlAnalysisServer` in Node PDF pre-rendering. Analytic closed-form expressions (e.g., unit `1-2` direct ODE solution or 2D $s$-plane log-magnitude/phase fields) compute exact algebraic evaluations only.
3. **Zero LaTeX/Directive Leakage**: Neither web readers, classroom stages, print pages, nor XeLaTeX PDFs may expose raw `:::diagram` fences or unrendered `$...$` syntax.
