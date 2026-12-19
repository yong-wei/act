export type InteractiveHandoutEdition = 'interactive' | 'compat';

export type HandoutTableAlignment = 'left' | 'center' | 'right';

export interface HandoutStepSyncRef {
  stepId: string;
  stepTitle?: string;
  bopppsStage?: string;
}

export interface HandoutTipDefinition {
  id: string;
  term: string;
  body: string;
  refLessonId?: string;
}

export interface HandoutSymbolItem {
  symbol: string;
  meaning: string;
  unit?: string;
}

export type InteractiveHandoutBlock =
  | {
      id: string;
      type: 'paragraph';
      markdown: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'heading';
      level: 1 | 2 | 3 | 4;
      title: string;
      anchorId?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'list';
      ordered: boolean;
      start?: number;
      items: string[];
      stepIds: string[];
    }
  | {
      id: string;
      type: 'blockquote';
      markdown: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'table';
      headers: string[];
      rows: string[][];
      alignments?: HandoutTableAlignment[];
      colWidths?: number[];
      caption?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'code';
      language: string;
      code: string;
      caption?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'figure';
      src: string;
      alt: string;
      caption?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'diagram';
      diagramRef: string;
      title?: string;
      caption?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'hr';
      stepIds: string[];
    }
  | {
      id: string;
      type: 'lab';
      widgetId: string;
      scene: string;
      title: string;
      caption?: string;
      initialParams: Record<string, number>;
      plantNumerator?: number[];
      plantDenominator?: number[];
      gainRange?: [number, number, number];
      settlingBandRatio?: number;
      timeHorizonSec?: number;
      showNyquist?: boolean;
      controllerKind?: 'pid' | 'lead' | 'lag';
      feasibleRegion?: {
        maxOvershootPercent: number;
        maxSettlingTimeSec: number;
        minZeta: number;
        minSigma: number;
      };
      presets: Array<{ label: string; params: Record<string, number>; note?: string }>;
      printFigures?: Array<{ src: string; caption: string }>;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'compare-loop';
      widgetId: string;
      title: string;
      caption?: string;
      plantNumerator: number[];
      plantDenominator: number[];
      initialGain: number;
      minGain: number;
      maxGain: number;
      gainStep: number;
      printFigures?: Array<{ src: string; caption: string }>;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'derivation';
      widgetId: string;
      title: string;
      steps: Array<{ label: string; formula: string; note?: string; equationNumber?: string }>;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'deepdive';
      blockKey: string;
      title: string;
      summary?: string;
      markdown: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'quickcheck';
      cardId: string;
      title?: string;
      prompt: string;
      options: Array<{ value: string; label: string }>;
      referenceAnswer: string;
      explanation: string;
      relatedStepId?: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'callout';
      tone: 'insight' | 'boundary' | 'hook' | 'tip';
      title: string;
      markdown: string;
      stepIds: string[];
    }
  | {
      id: string;
      type: 'symbols';
      title: string;
      items: HandoutSymbolItem[];
      stepIds: string[];
    };

export interface InteractiveHandoutSection {
  anchorId: string;
  order: number;
  level: 2 | 3;
  title: string;
  parentAnchorId?: string;
  stepIds: string[];
  stepRefs: HandoutStepSyncRef[];
  blocks: InteractiveHandoutBlock[];
  plainText: string;
}

export interface InteractiveHandoutDocument {
  schemaVersion: 'interactive-handout.v1';
  lessonId: string;
  routeSegment: string;
  volumeId: string;
  volumeTitle: string;
  title: string;
  subtitle?: string;
  summary: string;
  edition: InteractiveHandoutEdition;
  estimatedMinutes: number;
  charCount: number;
  stepMap: Record<string, { anchorId: string; sectionTitle: string }>;
  sections: InteractiveHandoutSection[];
  symbols: HandoutSymbolItem[];
  stats: {
    sectionCount: number;
    labCount: number;
    quickCheckCount: number;
    tipCount: number;
    deepDiveCount: number;
    displayEquationCount?: number;
  };
}

export interface HandoutBookIndexSectionEntry {
  anchorId: string;
  order: number;
  level: 2 | 3;
  title: string;
  stepIds: string[];
  excerpt: string;
  searchText: string;
}

export interface HandoutBookIndexLessonEntry {
  lessonId: string;
  routeSegment: string;
  volumeId: string;
  volumeTitle: string;
  title: string;
  summary: string;
  edition: InteractiveHandoutEdition;
  estimatedMinutes: number;
  charCount: number;
  keywords: string[];
  stats: InteractiveHandoutDocument['stats'];
  sections: HandoutBookIndexSectionEntry[];
}

export interface HandoutBookVolumeEntry {
  volumeId: string;
  volumeNumber: string;
  title: string;
  subtitle: string;
  description: string;
  lessonIds: string[];
}

export interface InteractiveHandoutBookIndex {
  schemaVersion: 'interactive-handout-book-index.v1';
  generatedAt: string;
  totalLessons: number;
  interactiveCount: number;
  compatCount: number;
  volumes: HandoutBookVolumeEntry[];
  lessons: HandoutBookIndexLessonEntry[];
}
