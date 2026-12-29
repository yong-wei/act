import type {
  DisturbanceConfig,
  EnvelopeConfig,
  ReferenceSignalConfig,
  SignalEvent,
} from '@/lib/control-engine/odyssey-types';

export const VIEWPORT_WIDTH = 800;
export const VIEWPORT_HEIGHT = 400;
export const SHIP_X_OFFSET = 100;

export const SEGMENT_WIDTH = 20;
export const WALL_BUFFER = 200;

export interface LevelSegment {
  id: number;
  x: number;
  topY: number;
  bottomY: number;
  gapCenter: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const sumStepEvents = (events: SignalEvent[], x: number) =>
  events.reduce((sum, event) => (x >= event.at ? sum + event.amplitude : sum), 0);

export const computeReferenceY = (reference: ReferenceSignalConfig, x: number) => {
  const base = reference.base ?? VIEWPORT_HEIGHT / 2;
  const safeDistance = reference.startSafeDistance ?? 500;

  if (x < safeDistance) {
    return base;
  }

  switch (reference.type) {
    case 'step':
    case 'sequence':
    case 'custom':
      return base + sumStepEvents(reference.events, x);
    case 'ramp': {
      const startAt = reference.events[0]?.at ?? safeDistance;
      const rampRate = reference.rampRate ?? 0;
      return base + Math.max(0, x - startAt) * rampRate;
    }
    case 'accel': {
      const startAt = reference.events[0]?.at ?? safeDistance;
      const accelRate = reference.accelRate ?? 0;
      const dx = Math.max(0, x - startAt);
      return base + 0.5 * accelRate * dx * dx;
    }
    default:
      return base;
  }
};

const hasCausalRampConfig = (envelope: EnvelopeConfig) =>
  envelope.stepHoldPx !== undefined
  || envelope.stepRampPx !== undefined
  || envelope.undershootPocketPx !== undefined;

const computeCausalRampBounds = (
  x: number,
  maxDistance: number,
  referenceConfig: ReferenceSignalConfig,
  envelopeConfig: EnvelopeConfig,
): { topY: number; bottomY: number; gapCenter: number } => {
  if (x >= maxDistance) {
    return { topY: 0, bottomY: VIEWPORT_HEIGHT, gapCenter: VIEWPORT_HEIGHT / 2 };
  }

  const m = Math.max(20, envelopeConfig.margin);
  const holdPx = Math.max(0, envelopeConfig.stepHoldPx ?? 0);
  const rampPx = Math.max(1, envelopeConfig.stepRampPx ?? 1);
  const pocketPx = Math.max(0, envelopeConfig.undershootPocketPx ?? 0);
  const base = referenceConfig.base ?? VIEWPORT_HEIGHT / 2;
  const safeDistance = referenceConfig.startSafeDistance ?? 500;
  const referenceY = computeReferenceY(referenceConfig, x);

  let topY = clamp(referenceY - m, 0, VIEWPORT_HEIGHT);
  let bottomY = clamp(referenceY + m, 0, VIEWPORT_HEIGHT);

  const isStepSignal =
    referenceConfig.type === 'step'
    || referenceConfig.type === 'sequence'
    || referenceConfig.type === 'custom';

  if (isStepSignal && x >= safeDistance && referenceConfig.events.length > 0) {
    const sorted = [...referenceConfig.events].sort((a, b) => a.at - b.at);
    let cumulative = base;
    let index = 0;
    while (index < sorted.length) {
      const at = sorted[index].at;
      const yOld = cumulative;
      let delta = 0;
      while (index < sorted.length && sorted[index].at === at) {
        delta += sorted[index].amplitude;
        index += 1;
      }
      const yNew = yOld + delta;
      cumulative = yNew;

      if (x >= at && delta !== 0) {
        const dx = x - at;
        if (dx < holdPx + rampPx) {
          const alpha = clamp((dx - holdPx) / rampPx, 0, 1);
          const yLag = yOld + alpha * delta;
          const pocket = pocketPx * (1 - alpha);
          if (delta > 0) {
            topY = Math.min(topY, clamp(Math.min(yNew - m, yLag - m - pocket), 0, VIEWPORT_HEIGHT));
            bottomY = Math.max(bottomY, clamp(yNew + m, 0, VIEWPORT_HEIGHT));
          } else {
            topY = Math.min(topY, clamp(yNew - m, 0, VIEWPORT_HEIGHT));
            bottomY = Math.max(bottomY, clamp(Math.max(yNew + m, yLag + m + pocket), 0, VIEWPORT_HEIGHT));
          }
        }
      }
    }
  }

  return {
    topY,
    bottomY,
    gapCenter: (topY + bottomY) / 2,
  };
};

export class LevelGenerator {
  private lastX: number = 0;
  private lastGapCenter: number = VIEWPORT_HEIGHT / 2;
  private currentSegmentId: number = 0;

  constructor() {
    this.reset();
  }

  reset() {
    this.lastX = 0;
    this.lastGapCenter = VIEWPORT_HEIGHT / 2;
    this.currentSegmentId = 0;
  }

  generateSegments(
    targetX: number,
    maxDistance: number,
    referenceConfig: ReferenceSignalConfig,
    envelopeConfig: EnvelopeConfig,
    disturbanceConfig?: DisturbanceConfig,
  ): LevelSegment[] {
    const segments: LevelSegment[] = [];

    const FINISH_BUFFER = 800;
    const useCausalRamp = hasCausalRampConfig(envelopeConfig);

    if (useCausalRamp) {
      while (this.lastX < targetX + WALL_BUFFER) {
        if (this.lastX > maxDistance + FINISH_BUFFER) {
          break;
        }
        const { topY, bottomY, gapCenter } = computeCausalRampBounds(
          this.lastX,
          maxDistance,
          referenceConfig,
          envelopeConfig,
        );
        segments.push({
          id: this.currentSegmentId++,
          x: this.lastX,
          topY,
          bottomY,
          gapCenter,
        });
        this.lastX += SEGMENT_WIDTH;
        this.lastGapCenter = gapCenter;
      }
      return segments;
    }

    const envelopeMargin = Math.max(20, envelopeConfig.margin);
    const boostMargin = Math.max(20, Math.round(envelopeMargin * 0.6));
    const stepBuffer = 100;
    const stepSignalTypes: ReferenceSignalConfig['type'][] = ['step', 'sequence', 'custom'];

    while (this.lastX < targetX + WALL_BUFFER) {
      let nextGapCenter = this.lastGapCenter;
      const isFinishZone = this.lastX >= maxDistance;
      const isDisturbanceZone = disturbanceConfig?.type === 'output-step'
        ? disturbanceConfig.events.some((event) => {
            const duration = event.duration ?? 160;
            const buffer = 120;
            return this.lastX >= event.at - buffer && this.lastX <= event.at + duration + buffer;
          })
        : false;
      let stepMargin = 0;
      if (!isFinishZone && stepSignalTypes.includes(referenceConfig.type)) {
        const isStepZone = referenceConfig.events.some(
          (event) => Math.abs(this.lastX - event.at) <= stepBuffer,
        );
        if (isStepZone) {
          const referenceY = computeReferenceY(referenceConfig, this.lastX);
          const delta = Math.abs(referenceY - this.lastGapCenter);
          const baseBoost = Math.max(20, Math.round(envelopeMargin * 0.35));
          const deltaBoost = Math.min(Math.round(delta * 0.6), envelopeMargin);
          stepMargin = baseBoost + deltaBoost;
        }
      }

      const margin = isDisturbanceZone
        ? envelopeMargin + boostMargin + stepMargin
        : envelopeMargin + stepMargin;
      const gapHeight = isFinishZone ? VIEWPORT_HEIGHT : Math.min(VIEWPORT_HEIGHT, margin * 2);

      if (isFinishZone) {
        nextGapCenter = this.lastGapCenter;
        if (this.lastX > maxDistance + FINISH_BUFFER) {
          break;
        }
      } else {
        const referenceY = computeReferenceY(referenceConfig, this.lastX);
        const halfGap = gapHeight / 2;
        nextGapCenter = clamp(referenceY, halfGap, VIEWPORT_HEIGHT - halfGap);
      }

      const segment: LevelSegment = {
        id: this.currentSegmentId++,
        x: this.lastX,
        topY: nextGapCenter - gapHeight / 2,
        bottomY: nextGapCenter + gapHeight / 2,
        gapCenter: nextGapCenter,
      };

      segments.push(segment);
      this.lastX += SEGMENT_WIDTH;
      this.lastGapCenter = nextGapCenter;
    }

    return segments;
  }
}
