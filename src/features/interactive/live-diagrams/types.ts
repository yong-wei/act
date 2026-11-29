import type { ControlAnalysisRequest, ControlAnalysisResult } from '@/resources/control-system/analysis/types';

export type DiagramTone = 'accent' | 'amber' | 'stable' | 'unstable' | 'violet' | 'neutral';

export type DiagramThemeMode = 'auto' | 'print';

export interface DiagramMathAnchor {
  id: string;
  /** ViewBox X coordinate */
  x: number;
  /** ViewBox Y coordinate */
  y: number;
  /** LaTeX expression (without surrounding $) */
  latex?: string;
  /** Optional plain Chinese label rendered alongside or standalone */
  text?: string;
  tone?: DiagramTone;
  align?: 'center' | 'left' | 'right';
  fontSize?: 'xs' | 'sm' | 'md' | 'lg';
  pill?: boolean;
  dimmed?: boolean;
}

export interface BlockNodeSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  latex?: string;
  subLabel?: string;
  tone?: DiagramTone;
  roleLabel?: string;
}

export interface JunctionNodeSpec {
  id: string;
  x: number;
  y: number;
  kind: 'sum' | 'branch';
  signs?: Array<{ dx: number; dy: number; sign: '+' | '-' }>;
}

export interface BlockEdgeSpec {
  id: string;
  points: Array<[number, number]>;
  label?: string;
  latex?: string;
  labelPos?: [number, number];
  dashed?: boolean;
  tone?: DiagramTone;
  noArrow?: boolean;
}

export interface BlockTraceOption {
  id: string;
  label: string;
  description: string;
  activeBlockIds: string[];
  activeEdgeIds: string[];
  activeJunctionIds?: string[];
  formulaLatex?: string;
}

export interface BlockReductionStep {
  id: string;
  label: string;
  description: string;
  formulaLatex: string;
  /** Restrict reduction step to a specific switchVariant id when combined with switchVariants */
  variantId?: string;
  hiddenBlockIds?: string[];
  hiddenEdgeIds?: string[];
  hiddenJunctionIds?: string[];
  extraBlocks?: BlockNodeSpec[];
  extraEdges?: BlockEdgeSpec[];
  activeBlockIds?: string[];
  activeEdgeIds?: string[];
}

export interface BlockSwitchVariant {
  id: string;
  label: string;
  description: string;
  hiddenBlockIds?: string[];
  hiddenEdgeIds?: string[];
  hiddenJunctionIds?: string[];
  extraBlocks?: BlockNodeSpec[];
  extraEdges?: BlockEdgeSpec[];
  extraJunctions?: JunctionNodeSpec[];
  formulaLatex?: string;
}

export interface BlockDiagramSpec {
  kind: 'block-diagram';
  id: string;
  title: string;
  subtitle?: string;
  viewBox: [number, number];
  blocks: BlockNodeSpec[];
  junctions: JunctionNodeSpec[];
  edges: BlockEdgeSpec[];
  traces?: BlockTraceOption[];
  reductionSteps?: BlockReductionStep[];
  switchVariants?: BlockSwitchVariant[];
  formulaBannerLatex?: string;
}

export interface SfgNodeSpec {
  id: string;
  x: number;
  y: number;
  label?: string;
  latex?: string;
  role?: 'input' | 'output' | 'mixed';
}

export interface SfgBranchSpec {
  id: string;
  from: string;
  to: string;
  /** Perpendicular arc height (+ curves upward/left, - downward/right) */
  curveOffset?: number;
  latex?: string;
  labelOffset?: [number, number];
  tone?: DiagramTone;
  dashed?: boolean;
}

export interface SfgForwardPath {
  id: string;
  label: string;
  gainLatex: string;
  cofactorLatex: string;
  nodeIds: string[];
  branchIds: string[];
  note?: string;
}

export interface SfgLoopSpec {
  id: string;
  label: string;
  gainLatex: string;
  nodeIds: string[];
  branchIds: string[];
}

export interface SfgNonTouchingPair {
  id: string;
  label: string;
  loopIds: string[];
  productLatex: string;
}

export interface SignalFlowSpec {
  kind: 'signal-flow';
  id: string;
  title: string;
  subtitle?: string;
  viewBox: [number, number];
  nodes: SfgNodeSpec[];
  branches: SfgBranchSpec[];
  forwardPaths: SfgForwardPath[];
  loops: SfgLoopSpec[];
  nonTouchingPairs?: SfgNonTouchingPair[];
  masonDeltaLatex: string;
  masonOverallLatex: string;
  /** Optional isomorphic block diagram view for instant block<->SFG comparison */
  isomorphicBlocks?: {
    viewBox: [number, number];
    blocks: BlockNodeSpec[];
    junctions: JunctionNodeSpec[];
    edges: BlockEdgeSpec[];
    mappings?: Array<{
      sfgElementId: string;
      blockElementIds: string[];
    }>;
  };
}

export interface WasmPlotCurveSpec {
  id: string;
  label: string;
  tone: DiagramTone;
  requestKey: string;
  request: ControlAnalysisRequest;
  seriesKind?: 'step' | 'bode-mag' | 'bode-phase' | 'nyquist' | 'poles' | 'pm-sweep' | 'root-locus';
  sweepRequests?: Array<{ gain: number; requestKey: string; request: ControlAnalysisRequest }>;
  dashed?: boolean;
}

export interface AnalyticPlotSpec {
  id: string;
  title: string;
  subtitle?: string;
  kind:
    | 'u12_direct_step'
    | 'u12_splane_mag'
    | 'u12_splane_phase'
    | 'u22_feasible_region'
    | 'u23_square_harmonics'
    | 'u23_sine_in_out'
    | 'u31_stability_plane'
    | 'u31_modes_catalog'
    | 'u31_convolution_modal'
    | 'u34_turning_track';
  xLabel: string;
  yLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  defaultProbe?: { x: number; y: number };
}

export interface WasmPlotPanelSpec {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'step' | 'bode-mag' | 'bode-phase' | 'nyquist' | 'pole-zero' | 'pm-sweep' | 'root-locus';
  xLabel: string;
  yLabel: string;
  xRange: [number, number];
  yRange: [number, number];
  xLog?: boolean;
  curves: WasmPlotCurveSpec[];
  annotations?: Array<{
    x: number;
    y: number;
    text?: string;
    latex?: string;
    tone?: DiagramTone;
  }>;
}

export interface LivePlotSpec {
  kind: 'live-plot';
  id: string;
  title: string;
  subtitle?: string;
  columns?: 1 | 2;
  engine: 'wasm-control' | 'analytic';
  panels?: WasmPlotPanelSpec[];
  analyticPanel?: AnalyticPlotSpec;
  takeawayLatex?: string;
}

export interface ArchitectureNodeSpec {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  latex?: string;
  detail: string;
  tone?: DiagramTone;
  badge?: string;
  lane?: string;
}

export interface ArchitectureEdgeSpec {
  id: string;
  points: Array<[number, number]>;
  label?: string;
  latex?: string;
  labelPos?: [number, number];
  tone?: DiagramTone;
  dashed?: boolean;
}

export interface ArchitectureFlowSpec {
  kind: 'architecture-flow';
  id: string;
  title: string;
  subtitle?: string;
  viewBox: [number, number];
  lanes?: Array<{ y: number; h: number; label: string; tone?: DiagramTone }>;
  nodes: ArchitectureNodeSpec[];
  edges: ArchitectureEdgeSpec[];
  scenarios?: Array<{
    id: string;
    label: string;
    description: string;
    activeNodeIds: string[];
    activeEdgeIds: string[];
    highlightFormulaLatex?: string;
  }>;
}

export interface InteractiveOverviewCardSpec {
  id: string;
  tag: string;
  title: string;
  formulaLatex: string;
  summary: string;
  bullets: string[];
  tone: DiagramTone;
  anchorId?: string;
}

export interface InteractiveOverviewSpec {
  kind: 'interactive-overview';
  id: string;
  lessonId: string;
  title: string;
  subtitle?: string;
  hubTitle: string;
  hubFormulaLatex: string;
  hubSubtitle: string;
  cards: InteractiveOverviewCardSpec[];
}

export type LiveDiagramSpec =
  | BlockDiagramSpec
  | SignalFlowSpec
  | LivePlotSpec
  | ArchitectureFlowSpec
  | InteractiveOverviewSpec;

export type PrecomputedWasmResults = Record<string, ControlAnalysisResult>;
