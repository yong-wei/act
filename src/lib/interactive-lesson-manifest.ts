import {
  resolveInteractiveResponseKind,
  type InteractiveResponseCategory,
  type InteractiveResponseScoringMode,
} from './interactive-response-contracts';

export type InteractiveTeacherControlMode =
  | 'not_applicable'
  | 'page_load_open'
  | 'teacher_toggle'
  | 'teacher_only'
  | 'teacher_direct';

export type InteractiveInteractionKind =
  | 'none'
  | 'display'
  | 'summary'
  | 'binary_choice'
  | 'parameter_slider'
  | 'triple_match'
  | 'card_sort'
  | 'structured_compare'
  | 'quiz_group'
  | 'multi_select'
  | 'multi_select_matrix'
  | 'quiz_card_grid'
  | 'activity_card_set'
  | 'interactive_figure_submit'
  | 'drag_match'
  | 'table_builder'
  | 'teacher_reveal_only'
  | 'single_choice'
  | 'worked_example_reveal'
  | 'task_card_workspace'
  | 'row_focus_toggle'
  | 'curve_compare_panel'
  | 'activity_cards'
  | 'step_reveal'
  | 'reason_chain'
  | 'matrix_choice_cards'
  | 'card_sort'
  | 'hotspot_labeling'
  | 'band_focus_panel'
  | 'goal_cards'
  | 'goal_cards_plus_ai'
  | 'evidence_mark_cards'
  | 'structured_compare'
  | 'scheme_vote_cards'
  | 'reflection_card'
  | 'rust_toy_training_panel'
  | 'rust_heading_rl_training_panel';

export interface InteractiveRuntimeLayoutRegion {
  id: string;
  width: 'full' | 'half';
  order: number;
}

export interface InteractiveRuntimeModuleManifest {
  id: string;
  title?: string;
  region: string;
  kind: string;
  mustBeVisible: boolean;
  payload: Record<string, unknown>;
}

export interface InteractiveRuntimeChoiceOptionManifest {
  value: string;
  label: string;
  misconceptionTag?: string;
  misconceptionLabel?: string;
  remediationHint?: string;
}

export interface InteractiveRuntimeReferenceMatchManifest {
  item: string;
  option: string;
}

export interface InteractiveRuntimeActivityCardManifest {
  id: string;
  title?: string;
  prompt: string;
  referenceAnswer?: string;
  explanation?: string;
  responseKind: string;
  legacyResponseKind?: string;
  responseCategory?: InteractiveResponseCategory;
  responseScoringMode?: InteractiveResponseScoringMode;
  submitScope: string;
  layoutSpan: string;
  options: InteractiveRuntimeChoiceOptionManifest[];
  matchItems?: InteractiveRuntimeChoiceOptionManifest[];
  matchOptions?: InteractiveRuntimeChoiceOptionManifest[];
  referenceMatches?: InteractiveRuntimeReferenceMatchManifest[];
  structuredFields?: string[];
  parameterFields?: Array<{ key: string; label: string; unit?: string }>;
  tableColumns?: string[];
  tableRowKeys?: string[];
  tableFields?: string[];
  tableSupplementalFields?: Array<{ key: string; label: string; unit?: string }>;
  problemSource?: string;
}

export const CLASSROOM_STAGE_LAYOUT_IDS = [
  'hero-media-bridge',
  'split-visual-explain',
  'formula-assembly-theater',
  'compute-lab-stage',
  'code-walkthrough-stage',
  'diagram-topology-stage',
  'dual-compare-stage',
  'live-poll-arena',
  'summary-infograph-hub',
] as const;

export type ClassroomStageLayoutId = typeof CLASSROOM_STAGE_LAYOUT_IDS[number];

export type StageFormulaColorRole = 'known' | 'transform' | 'cancel' | 'target' | 'result';

export interface StageFormulaToken {
  id: string;
  latex: string;
  colorRole?: StageFormulaColorRole;
  strikeThrough?: boolean;
  emphasis?: 'normal' | 'focus' | 'muted';
}

export interface StageFormulaLine {
  id: string;
  label?: string;
  tokens: StageFormulaToken[];
  note?: string;
}

export interface StageRegionBeatOverride {
  slot?: string;
  scale?: 'focus' | 'normal' | 'anchor';
  hidden?: boolean;
}

export interface StageBeatManifest {
  id: string;
  label: string;
  cue?: string;
  visibleModuleIds?: string[];
  focusModuleIds?: string[];
  dimModuleIds?: string[];
  regionOverrides?: Record<string, StageRegionBeatOverride>;
  formulaLineIds?: string[];
  formulaActiveLineId?: string;
  codeHighlightLines?: number[];
  plotState?: Record<string, unknown>;
  highlightGraphIds?: string[];
  textRevealIds?: string[];
}

export interface StageHandoutSectionManifest {
  id: string;
  title: string;
  body?: string;
  bullets?: string[];
  formulas?: string[];
  symbols?: Array<{ symbol: string; meaning: string; unit?: string }>;
  code?: { language: string; source: string };
  table?: { columns: string[]; rows: string[][] };
}

export interface StageHandoutDrawerManifest {
  title?: string;
  summary?: string;
  sections: StageHandoutSectionManifest[];
}

export interface StageSpeakerNotesManifest {
  talkingPoints: string[];
  boardCues?: string[];
  timingHint?: string;
  misconceptionWatch?: string[];
}

export interface StageMediaBridgeManifest {
  introVideoFilename?: string;
  fallbackComicSrc?: string;
  caption?: string;
  defaultView?: 'video' | 'comic';
}

export const STAGE_TITLE_MAX_VISUAL_WIDTH = 18.5;
export const STAGE_SUBTITLE_MAX_VISUAL_WIDTH = 30.0;
export const STAGE_BEAT_LABEL_MAX_VISUAL_WIDTH = 6.2;

/**
 * Estimates rendered visual width (in CJK full-width character units) of stage header
 * titles, subtitles, and beat labels, approximating inline KaTeX expressions cleanly.
 */
export function computeStageTextVisualWidth(text: string): number {
  let s = text ?? '';
  s = s.replace(/\\text\{([^}]*)\}/g, '$1');
  s = s.replace(/\\mathrm\{([^}]*)\}/g, '$1');
  s = s.replace(/\\mathbf\{([^}]*)\}/g, '$1');
  s = s.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '$1/$2');
  s = s.replace(/\\(?:le|ge|approx|cdot|times|pm|omega|zeta|sigma|tau|phi|theta|Delta|infty|pi|alpha|beta|gamma)\b/g, 'x');
  s = s.replace(/\\[a-zA-Z]+/g, '');
  s = s.replace(/[$^{}_]/g, '').trim();

  let total = 0;
  for (const ch of s) {
    const code = ch.charCodeAt(0);
    if (ch === ' ') {
      total += 0.35;
    } else if (code > 127 && !'≤≥≈·×±ωζστφθΔ∞παβγ'.includes(ch)) {
      total += 1.0;
    } else {
      total += 0.62;
    }
  }
  return Number(total.toFixed(2));
}

export interface InteractiveRuntimeStepManifest {
  id: string;
  title: string;
  subtitle?: string;
  bopppsStage?: string;
  stageDurationSec?: number;
  stageLayout?: ClassroomStageLayoutId | string;
  beats?: StageBeatManifest[];
  handoutDrawer?: StageHandoutDrawerManifest;
  speakerNotes?: StageSpeakerNotesManifest;
  mediaBridge?: StageMediaBridgeManifest;
  layout: {
    template: string;
    regions: InteractiveRuntimeLayoutRegion[];
  };
  modules: InteractiveRuntimeModuleManifest[];
  contentBlocks: Record<string, unknown>;
  evidenceSequence: string[];
  interactionSpec: {
    interactionKind: InteractiveInteractionKind;
    studentTask?: string;
    activityCards?: InteractiveRuntimeActivityCardManifest[];
    submitFields?: string[];
    stepRevealPolicy?: Record<string, unknown>;
    answerReveal?: string;
  };
  teacherControls: {
    releaseActivity: InteractiveTeacherControlMode;
    openBrowse: InteractiveTeacherControlMode;
    teacherStepReveal: InteractiveTeacherControlMode;
    revealReferenceAnswer: InteractiveTeacherControlMode;
  };
  studentAccess: Record<string, unknown>;
  teacherInsightSpec: {
    widgets: string[];
  };
  telemetrySpec: {
    summaryFields: string[];
    misconceptionTags: string[];
  };
  aiContextSpec: {
    pageGoal: string;
    deliveryMode: string;
    tools?: string[];
    allowedScope?: string[];
    forbiddenScope?: string[];
    antiSpoiler?: boolean;
  };
  interactiveFigureSpec: Record<string, unknown> & {
    layoutMirror?: string;
    controlsPlacement?: string;
    controlsCollapsedByDefault?: boolean;
  };
  previewContract: {
    demoPath: string;
  };
  acceptanceChecks: string[];
}

export interface InteractiveRuntimeManifest {
  contractVersion?: number;
  lessonId: string;
  courseTitle: string;
  courseRouteSegment: string;
  previewMode: Record<string, unknown>;
  mediaPolicy: Record<string, unknown>;
  telemetryStrategy: string;
  teacherInsightStrategy: string;
  requiredStepFields: string[];
  stepOrder: string[];
  steps: InteractiveRuntimeStepManifest[];
}

function asRecord(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {};
  }
  return value as Record<string, unknown>;
}

function normalizeContentBlocks(value: unknown): Record<string, unknown> {
  if (Array.isArray(value)) {
    return Object.fromEntries(
      value
        .map((item) => {
          const block = asRecord(item);
          const blockId = typeof block.id === 'string' ? block.id : '';
          if (!blockId) return null;
          const content = { ...block };
          delete content.id;
          return [blockId, content] as const;
        })
        .filter((item): item is readonly [string, Record<string, unknown>] => Boolean(item)),
    );
  }

  return asRecord(value);
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.map((item) => String(item));
}

function normalizeRegion(value: unknown): InteractiveRuntimeLayoutRegion {
  const region = asRecord(value);
  const width = region.width === 'half' ? 'half' : 'full';
  const order = Number(region.order ?? 0);
  return {
    id: String(region.id ?? ''),
    width,
    order,
  };
}

function normalizeModule(value: unknown): InteractiveRuntimeModuleManifest {
  const moduleRecord = asRecord(value);
  return {
    id: String(moduleRecord.id ?? ''),
    title: moduleRecord.title ? String(moduleRecord.title) : undefined,
    region: String(moduleRecord.region ?? ''),
    kind: String(moduleRecord.kind ?? ''),
    mustBeVisible: Boolean(moduleRecord.must_be_visible ?? moduleRecord.mustBeVisible),
    payload: asRecord(moduleRecord.payload),
  };
}

function normalizeChoiceOption(value: unknown): InteractiveRuntimeChoiceOptionManifest | null {
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    const text = String(value);
    return { value: text, label: text };
  }

  const option = asRecord(value);
  const rawLabel = option.label ?? option.text ?? option.value ?? option.id;
  const rawValue = option.value ?? option.id ?? rawLabel;
  const label = String(rawLabel ?? '');
  const optionValue = String(rawValue ?? label);

  if (!label.trim() && !optionValue.trim()) {
    return null;
  }

  const misconceptionTag = [option.misconception_tag, option.misconceptionTag].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
  )?.trim();
  const misconceptionLabel = [option.misconception_label, option.misconceptionLabel].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
  )?.trim();
  const remediationHint = [option.remediation_hint, option.remediationHint].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
  )?.trim();

  return {
    value: optionValue,
    label: label || optionValue,
    ...(misconceptionTag ? { misconceptionTag } : {}),
    ...(misconceptionLabel ? { misconceptionLabel } : {}),
    ...(remediationHint ? { remediationHint } : {}),
  };
}

function normalizeChoiceOptions(value: unknown): InteractiveRuntimeChoiceOptionManifest[] {
  if (!Array.isArray(value)) return [];
  return value
    .map(normalizeChoiceOption)
    .filter((item): item is InteractiveRuntimeChoiceOptionManifest => Boolean(item));
}

function normalizeReferenceMatches(value: unknown): InteractiveRuntimeReferenceMatchManifest[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const match = asRecord(item);
      const left = match.item ?? match.source ?? match.left;
      const right = match.option ?? match.target ?? match.right;
      if (typeof left !== 'string' || typeof right !== 'string') return null;
      if (!left.trim() || !right.trim()) return null;
      return { item: left, option: right };
    })
    .filter((item): item is InteractiveRuntimeReferenceMatchManifest => Boolean(item));
}

function normalizeParameterFields(value: unknown): Array<{ key: string; label: string; unit?: string }> {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      const field = asRecord(item);
      const key = [field.key, field.id, field.field, field.name].find(
        (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
      );
      if (!key) return null;
      const label = [field.label, field.title].find(
        (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
      ) ?? key;
      const unit = typeof field.unit === 'string' && field.unit.trim() ? field.unit : undefined;
      return { key, label, ...(unit ? { unit } : {}) };
    })
    .filter((item): item is { key: string; label: string; unit?: string } => Boolean(item));
}

function normalizeReferenceAnswer(value: unknown): string | undefined {
  if (value === undefined || value === null) return undefined;
  if (Array.isArray(value)) {
    return value.map((item) => String(item)).filter(Boolean).join(' / ');
  }
  if (typeof value === 'object') {
    return JSON.stringify(value);
  }
  const text = String(value);
  return text.trim() ? text : undefined;
}

function normalizeActivityCard(value: unknown): InteractiveRuntimeActivityCardManifest {
  const card = asRecord(value);
  const responseKind = resolveInteractiveResponseKind(String(card.response_kind ?? card.responseKind ?? ''));
  const explanation = [card.explanation, card.answer_explanation, card.answerExplanation].find(
    (candidate): candidate is string => typeof candidate === 'string' && candidate.trim().length > 0,
  )?.trim();
  return {
    id: String(card.id ?? ''),
    title: card.title ? String(card.title) : undefined,
    prompt: String(card.prompt ?? ''),
    referenceAnswer: normalizeReferenceAnswer(card.reference_answer ?? card.referenceAnswer),
    ...(explanation ? { explanation } : {}),
    responseKind: responseKind.kind,
    legacyResponseKind: responseKind.legacyResponseKind,
    responseCategory: responseKind.category,
    responseScoringMode: responseKind.scoring,
    submitScope: String(card.submit_scope ?? card.submitScope ?? ''),
    layoutSpan: String(card.layout_span ?? card.layoutSpan ?? ''),
    options: normalizeChoiceOptions(card.options),
    matchItems: normalizeChoiceOptions(card.match_items ?? card.matchItems),
    matchOptions: normalizeChoiceOptions(card.match_options ?? card.matchOptions),
    referenceMatches: normalizeReferenceMatches(card.reference_matches ?? card.referenceMatches),
    structuredFields: asStringArray(card.structured_fields ?? card.structuredFields),
    parameterFields: normalizeParameterFields(card.parameter_fields ?? card.parameterFields),
    tableColumns: asStringArray(card.columns ?? card.table_columns ?? card.tableColumns),
    tableRowKeys: asStringArray(card.row_keys ?? card.rowKeys ?? card.table_row_keys ?? card.tableRowKeys),
    tableSupplementalFields: normalizeParameterFields(card.fields ?? card.table_supplemental_fields ?? card.tableSupplementalFields),
    problemSource: card.problem_source || card.problemSource
      ? String(card.problem_source ?? card.problemSource)
      : undefined,
  };
}

function normalizeStageRegionOverrides(value: unknown): Record<string, StageRegionBeatOverride> | undefined {
  const source = asRecord(value);
  const entries: Array<[string, StageRegionBeatOverride]> = [];
  for (const [key, rawOverride] of Object.entries(source)) {
    const rec = asRecord(rawOverride);
    const scale = rec.scale === 'focus' || rec.scale === 'anchor' || rec.scale === 'normal'
      ? rec.scale
      : undefined;
    const slot = typeof rec.slot === 'string' && rec.slot.trim() ? rec.slot.trim() : undefined;
    const hidden = typeof rec.hidden === 'boolean' ? rec.hidden : undefined;
    if (scale || slot || hidden !== undefined) {
      entries.push([key, { ...(slot ? { slot } : {}), ...(scale ? { scale } : {}), ...(hidden !== undefined ? { hidden } : {}) }]);
    }
  }
  return entries.length ? Object.fromEntries(entries) : undefined;
}

function normalizeStageBeats(value: unknown): StageBeatManifest[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const beats = value
    .map((item, index): StageBeatManifest | null => {
      const rec = asRecord(item);
      const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `beat-${index + 1}`;
      const label = typeof rec.label === 'string' && rec.label.trim() ? rec.label.trim() : `节拍 ${index + 1}`;
      const codeLinesRaw = rec.code_highlight_lines ?? rec.codeHighlightLines;
      const codeHighlightLines = Array.isArray(codeLinesRaw)
        ? codeLinesRaw.map((n) => Number(n)).filter((n) => Number.isInteger(n) && n > 0)
        : undefined;
      const plotState = rec.plot_state ?? rec.plotState;
      return {
        id,
        label,
        ...(typeof rec.cue === 'string' && rec.cue.trim() ? { cue: rec.cue.trim() } : {}),
        ...(Array.isArray(rec.visible_module_ids ?? rec.visibleModuleIds)
          ? { visibleModuleIds: asStringArray(rec.visible_module_ids ?? rec.visibleModuleIds) }
          : {}),
        ...(Array.isArray(rec.focus_module_ids ?? rec.focusModuleIds)
          ? { focusModuleIds: asStringArray(rec.focus_module_ids ?? rec.focusModuleIds) }
          : {}),
        ...(Array.isArray(rec.dim_module_ids ?? rec.dimModuleIds)
          ? { dimModuleIds: asStringArray(rec.dim_module_ids ?? rec.dimModuleIds) }
          : {}),
        ...(normalizeStageRegionOverrides(rec.region_overrides ?? rec.regionOverrides)
          ? { regionOverrides: normalizeStageRegionOverrides(rec.region_overrides ?? rec.regionOverrides) }
          : {}),
        ...(Array.isArray(rec.formula_line_ids ?? rec.formulaLineIds)
          ? { formulaLineIds: asStringArray(rec.formula_line_ids ?? rec.formulaLineIds) }
          : {}),
        ...(typeof (rec.formula_active_line_id ?? rec.formulaActiveLineId) === 'string'
          ? { formulaActiveLineId: String(rec.formula_active_line_id ?? rec.formulaActiveLineId) }
          : {}),
        ...(codeHighlightLines?.length ? { codeHighlightLines } : {}),
        ...(plotState && typeof plotState === 'object' && !Array.isArray(plotState)
          ? { plotState: plotState as Record<string, unknown> }
          : {}),
        ...(Array.isArray(rec.highlight_graph_ids ?? rec.highlightGraphIds)
          ? { highlightGraphIds: asStringArray(rec.highlight_graph_ids ?? rec.highlightGraphIds) }
          : {}),
        ...(Array.isArray(rec.text_reveal_ids ?? rec.textRevealIds)
          ? { textRevealIds: asStringArray(rec.text_reveal_ids ?? rec.textRevealIds) }
          : {}),
      };
    })
    .filter((beat): beat is StageBeatManifest => Boolean(beat));
  return beats.length ? beats : undefined;
}

function normalizeHandoutDrawer(value: unknown): StageHandoutDrawerManifest | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const rec = asRecord(value);
  const rawSections = Array.isArray(rec.sections) ? rec.sections : [];
  const sections: StageHandoutSectionManifest[] = rawSections.map((item, index) => {
    const sec = asRecord(item);
    const rawSymbols = Array.isArray(sec.symbols) ? sec.symbols : [];
    const symbols = rawSymbols
      .map((sym) => {
        const s = asRecord(sym);
        const symbol = String(s.symbol ?? '').trim();
        const meaning = String(s.meaning ?? '').trim();
        if (!symbol || !meaning) return null;
        const unit = typeof s.unit === 'string' && s.unit.trim() ? s.unit.trim() : undefined;
        return { symbol, meaning, ...(unit ? { unit } : {}) };
      })
      .filter((sym): sym is { symbol: string; meaning: string; unit?: string } => Boolean(sym));
    const rawCode = sec.code && typeof sec.code === 'object' && !Array.isArray(sec.code) ? asRecord(sec.code) : null;
    const code = rawCode && typeof rawCode.source === 'string' && rawCode.source.trim()
      ? { language: String(rawCode.language ?? 'matlab'), source: rawCode.source }
      : undefined;
    const rawTable = sec.table && typeof sec.table === 'object' && !Array.isArray(sec.table) ? asRecord(sec.table) : null;
    const tableColumns = rawTable ? asStringArray(rawTable.columns) : [];
    const tableRows = rawTable && Array.isArray(rawTable.rows)
      ? rawTable.rows.filter(Array.isArray).map((row) => row.map((cell) => String(cell ?? '')))
      : [];
    const table = tableColumns.length && tableRows.length ? { columns: tableColumns, rows: tableRows } : undefined;
    return {
      id: typeof sec.id === 'string' && sec.id.trim() ? sec.id.trim() : `handout-sec-${index + 1}`,
      title: String(sec.title ?? `延伸内容 ${index + 1}`),
      ...(typeof sec.body === 'string' && sec.body.trim() ? { body: sec.body.trim() } : {}),
      ...(Array.isArray(sec.bullets) && sec.bullets.length ? { bullets: asStringArray(sec.bullets) } : {}),
      ...(Array.isArray(sec.formulas) && sec.formulas.length ? { formulas: asStringArray(sec.formulas) } : {}),
      ...(symbols.length ? { symbols } : {}),
      ...(code ? { code } : {}),
      ...(table ? { table } : {}),
    };
  });
  if (!sections.length && typeof rec.summary !== 'string') return undefined;
  return {
    ...(typeof rec.title === 'string' && rec.title.trim() ? { title: rec.title.trim() } : {}),
    ...(typeof rec.summary === 'string' && rec.summary.trim() ? { summary: rec.summary.trim() } : {}),
    sections,
  };
}

function normalizeSpeakerNotes(value: unknown): StageSpeakerNotesManifest | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const rec = asRecord(value);
  const talkingPoints = asStringArray(rec.talking_points ?? rec.talkingPoints);
  const boardCues = asStringArray(rec.board_cues ?? rec.boardCues);
  const misconceptionWatch = asStringArray(rec.misconception_watch ?? rec.misconceptionWatch);
  const timingHint = typeof (rec.timing_hint ?? rec.timingHint) === 'string'
    ? String(rec.timing_hint ?? rec.timingHint).trim()
    : undefined;
  if (!talkingPoints.length && !boardCues.length && !timingHint && !misconceptionWatch.length) {
    return undefined;
  }
  return {
    talkingPoints,
    ...(boardCues.length ? { boardCues } : {}),
    ...(timingHint ? { timingHint } : {}),
    ...(misconceptionWatch.length ? { misconceptionWatch } : {}),
  };
}

function normalizeMediaBridge(value: unknown): StageMediaBridgeManifest | undefined {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return undefined;
  const rec = asRecord(value);
  const introVideoFilename = typeof (rec.intro_video_filename ?? rec.introVideoFilename) === 'string'
    ? String(rec.intro_video_filename ?? rec.introVideoFilename).trim()
    : undefined;
  const fallbackComicSrc = typeof (rec.fallback_comic_src ?? rec.fallbackComicSrc) === 'string'
    ? String(rec.fallback_comic_src ?? rec.fallbackComicSrc).trim()
    : undefined;
  const caption = typeof rec.caption === 'string' && rec.caption.trim() ? rec.caption.trim() : undefined;
  const rawView = rec.default_view ?? rec.defaultView;
  const defaultView = rawView === 'video' || rawView === 'comic' ? rawView : undefined;
  if (!introVideoFilename && !fallbackComicSrc) return undefined;
  return {
    ...(introVideoFilename ? { introVideoFilename } : {}),
    ...(fallbackComicSrc ? { fallbackComicSrc } : {}),
    ...(caption ? { caption } : {}),
    ...(defaultView ? { defaultView } : {}),
  };
}

function normalizeStep(stepId: string, value: unknown): InteractiveRuntimeStepManifest {
  const step = asRecord(value);
  const layout = asRecord(step.layout);
  const interactionSpec = asRecord(step.interaction_spec);
  const interactionKind = String(
    interactionSpec.interaction_kind ?? interactionSpec.interactionKind ?? 'none',
  ) as InteractiveInteractionKind;
  const teacherControls = asRecord(step.teacher_controls);
  const teacherInsightSpec = asRecord(step.teacher_insight_spec);
  const telemetrySpec = asRecord(step.telemetry_spec);
  const aiContextSpec = asRecord(step.ai_context_spec);
  const interactiveFigureSpec = asRecord(step.interactive_figure_spec);
  const figureControls = asRecord(interactiveFigureSpec.controls);
  const previewContract = asRecord(step.preview_contract);
  const rawStageLayout = step.stage_layout ?? step.stageLayout;
  const stageLayout = typeof rawStageLayout === 'string' && rawStageLayout.trim()
    ? rawStageLayout.trim()
    : undefined;
  const rawDuration = step.stage_duration_sec ?? step.stageDurationSec;
  const stageDurationSec = Number.isFinite(Number(rawDuration)) && Number(rawDuration) > 0
    ? Math.round(Number(rawDuration))
    : undefined;
  const bopppsStage = typeof (step.boppps_stage ?? step.bopppsStage) === 'string'
    ? String(step.boppps_stage ?? step.bopppsStage).trim()
    : undefined;
  const beats = normalizeStageBeats(step.beats);
  const handoutDrawer = normalizeHandoutDrawer(step.handout_drawer ?? step.handoutDrawer);
  const speakerNotes = normalizeSpeakerNotes(step.speaker_notes ?? step.speakerNotes);
  const mediaBridge = normalizeMediaBridge(step.media_bridge ?? step.mediaBridge);

  const rawSubtitle = step.subtitle ?? step.stage_subtitle ?? step.stageSubtitle;
  const subtitle = typeof rawSubtitle === 'string' && rawSubtitle.trim()
    ? rawSubtitle.trim()
    : undefined;

  return {
    id: stepId,
    title: String(step.title ?? stepId),
    ...(subtitle ? { subtitle } : {}),
    ...(bopppsStage ? { bopppsStage } : {}),
    ...(stageDurationSec ? { stageDurationSec } : {}),
    ...(stageLayout ? { stageLayout } : {}),
    ...(beats ? { beats } : {}),
    ...(handoutDrawer ? { handoutDrawer } : {}),
    ...(speakerNotes ? { speakerNotes } : {}),
    ...(mediaBridge ? { mediaBridge } : {}),
    layout: {
      template: String(layout.template ?? stageLayout ?? 'stacked_regions'),
      regions: Array.isArray(layout.regions) ? layout.regions.map(normalizeRegion) : [],
    },
    modules: Array.isArray(step.modules) ? step.modules.map(normalizeModule) : [],
    contentBlocks: normalizeContentBlocks(step.content_blocks),
    evidenceSequence: asStringArray(step.evidence_sequence),
    interactionSpec: {
      interactionKind,
      studentTask: interactionSpec.student_task ? String(interactionSpec.student_task) : undefined,
      activityCards: Array.isArray(interactionSpec.activity_cards)
        ? interactionSpec.activity_cards.map(normalizeActivityCard)
        : undefined,
      submitFields: asStringArray(interactionSpec.submit_fields ?? interactionSpec.submitFields),
      stepRevealPolicy: interactionSpec.step_reveal_policy
        ? asRecord(interactionSpec.step_reveal_policy)
        : undefined,
      answerReveal: interactionSpec.reveal_answer || interactionSpec.answer_reveal || interactionSpec.answerReveal
        ? String(interactionSpec.reveal_answer ?? interactionSpec.answer_reveal ?? interactionSpec.answerReveal)
        : undefined,
    },
    teacherControls: {
      releaseActivity: String(
        teacherControls.release_activity
        ?? teacherControls.releaseActivity
        ?? (isInteractiveRuntimePageType(interactionKind) ? 'teacher_toggle' : 'not_applicable'),
      ) as InteractiveTeacherControlMode,
      openBrowse: String(
        teacherControls.open_browse ?? teacherControls.openBrowse ?? 'not_applicable',
      ) as InteractiveTeacherControlMode,
      teacherStepReveal: String(
        teacherControls.teacher_step_reveal ?? teacherControls.teacherStepReveal ?? 'not_applicable',
      ) as InteractiveTeacherControlMode,
      revealReferenceAnswer: String(
        teacherControls.reveal_reference_answer
        ?? teacherControls.revealReferenceAnswer
        ?? (interactionKind === 'quiz_group' || interactionKind === 'single_choice' ? 'teacher_toggle' : 'not_applicable'),
      ) as InteractiveTeacherControlMode,
    },
    studentAccess: asRecord(step.student_access),
    teacherInsightSpec: {
      widgets: asStringArray(teacherInsightSpec.widgets),
    },
    telemetrySpec: {
      summaryFields: asStringArray(telemetrySpec.summary_fields ?? telemetrySpec.summaryFields),
      misconceptionTags: asStringArray(
        telemetrySpec.misconception_tags ?? telemetrySpec.misconceptionTags,
      ),
    },
    aiContextSpec: {
      pageGoal: String(aiContextSpec.page_goal ?? aiContextSpec.pageGoal ?? ''),
      deliveryMode: String(aiContextSpec.delivery_mode ?? aiContextSpec.deliveryMode ?? ''),
      ...(Array.isArray(aiContextSpec.tools)
        ? { tools: asStringArray(aiContextSpec.tools) }
        : {}),
      allowedScope: asStringArray(aiContextSpec.allowed_scope ?? aiContextSpec.allowedScope),
      forbiddenScope: asStringArray(aiContextSpec.forbidden_scope ?? aiContextSpec.forbiddenScope),
      ...(Boolean(aiContextSpec.anti_spoiler ?? aiContextSpec.antiSpoiler) ? { antiSpoiler: true } : {}),
    },
    interactiveFigureSpec: {
      ...interactiveFigureSpec,
      layoutMirror: typeof interactiveFigureSpec.layout_mirror === 'string'
        ? interactiveFigureSpec.layout_mirror
        : typeof interactiveFigureSpec.layoutMirror === 'string'
          ? interactiveFigureSpec.layoutMirror
          : undefined,
      controlsPlacement: typeof figureControls.placement === 'string'
        ? figureControls.placement
        : undefined,
      controlsCollapsedByDefault: typeof figureControls.collapsed_by_default === 'boolean'
        ? figureControls.collapsed_by_default
        : typeof figureControls.collapsedByDefault === 'boolean'
          ? figureControls.collapsedByDefault
          : undefined,
    },
    previewContract: {
      demoPath: String(previewContract.demo_path ?? previewContract.demoPath ?? ''),
    },
    acceptanceChecks: asStringArray(step.acceptance_checks),
  };
}

export function normalizeInteractiveRuntimeManifest(raw: unknown): InteractiveRuntimeManifest | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null;
  }

  const manifest = raw as Record<string, unknown>;
  const rawSteps = asRecord(manifest.steps);
  const stepOrder = Object.keys(rawSteps);
  const steps = stepOrder.map((stepId) => normalizeStep(stepId, rawSteps[stepId]));

  const rawVersion = manifest.contract_version ?? manifest.contractVersion;
  const contractVersion = Number.isFinite(Number(rawVersion)) ? Number(rawVersion) : undefined;

  return {
    ...(contractVersion ? { contractVersion } : {}),
    lessonId: String(manifest.lesson_id ?? manifest.lessonId ?? ''),
    courseTitle: String(manifest.course_title ?? manifest.courseTitle ?? ''),
    courseRouteSegment: String(manifest.course_route_segment ?? manifest.courseRouteSegment ?? ''),
    previewMode: asRecord(manifest.preview_mode ?? manifest.previewMode),
    mediaPolicy: asRecord(manifest.media_policy ?? manifest.mediaPolicy),
    telemetryStrategy: String(manifest.telemetry_strategy ?? manifest.telemetryStrategy ?? ''),
    teacherInsightStrategy: String(
      manifest.teacher_insight_strategy ?? manifest.teacherInsightStrategy ?? '',
    ),
    requiredStepFields: asStringArray(
      manifest.required_step_fields ?? manifest.requiredStepFields,
    ),
    stepOrder,
    steps,
  };
}

export function isRegisteredClassroomStageLayout(layoutId: string | undefined): layoutId is ClassroomStageLayoutId {
  return typeof layoutId === 'string'
    && (CLASSROOM_STAGE_LAYOUT_IDS as readonly string[]).includes(layoutId);
}

export function stripTeacherOnlyManifestFields(
  manifest: InteractiveRuntimeManifest,
  options?: { preserveReferenceAnswers?: boolean },
): InteractiveRuntimeManifest {
  const preserveAnswers = options?.preserveReferenceAnswers === true;
  return {
    ...manifest,
    steps: manifest.steps.map((step) => {
      const nextStep: InteractiveRuntimeStepManifest = {
        ...step,
        speakerNotes: undefined,
        telemetrySpec: {
          ...step.telemetrySpec,
          misconceptionTags: [],
        },
      };
      if (!preserveAnswers && step.handoutDrawer?.sections?.length) {
        const hasActivityCards = (step.interactionSpec.activityCards?.length ?? 0) > 0;
        const safeSections = step.handoutDrawer.sections.filter((sec) => {
          if (/解答|答案|参考/.test(sec.title)) return false;
          if ((hasActivityCards || step.aiContextSpec?.antiSpoiler) && /自测|冲突|矛盾|极性|代价|前测/.test(sec.title)) {
            return false;
          }
          return true;
        });
        nextStep.handoutDrawer = {
          ...step.handoutDrawer,
          sections: safeSections,
        };
      }
      if (step.interactionSpec.activityCards?.length) {
        nextStep.interactionSpec = {
          ...step.interactionSpec,
          activityCards: step.interactionSpec.activityCards.map((card) => ({
            ...card,
            referenceAnswer: preserveAnswers ? card.referenceAnswer : undefined,
            referenceMatches: preserveAnswers ? card.referenceMatches : undefined,
            explanation: preserveAnswers ? card.explanation : undefined,
            options: card.options.map(({ value, label }) => ({ value, label })),
          })),
        };
      }
      return nextStep;
    }),
  };
}

export function getInteractiveRuntimeStep(
  manifest: InteractiveRuntimeManifest,
  stepId: string,
): InteractiveRuntimeStepManifest | null {
  return manifest.steps.find((step) => step.id === stepId) ?? null;
}

export function getInteractiveRuntimeStepIndex(
  manifest: InteractiveRuntimeManifest,
  stepId: string,
): number {
  return manifest.steps.findIndex((step) => step.id === stepId);
}

export function isInteractiveRuntimePageType(pageType: string) {
  return pageType !== 'display' && pageType !== 'summary' && pageType !== 'none';
}
