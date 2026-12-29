import {
  SEGMENT_WIDTH,
  SHIP_X_OFFSET,
  VIEWPORT_HEIGHT,
  VIEWPORT_WIDTH,
  computeReferenceY,
  getLevelConfigById,
  getSectorForLevel,
  type LevelSegment,
  type RuntimeLevelTierConfig,
  type SeaSectorId,
  type TelemetryPoint,
} from '@/features/control-odyssey/domain/public-api';
import type { ControlHardwareLevels } from '@/lib/control-engine/odyssey-types';
import type {
  GameState,
  GhostAppearanceSnapshot,
  GhostTraceSample,
} from '@/resources/interactive-learning/control-odyssey/store/game-store';
import {
  SECTOR_ART_BUNDLES,
  SUBMERSIBLE_MODULE_SPRITES,
  getCompensatorCanardSprite,
  resolveNormalizedHardwareLevels,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';
import {
  getLoadedOdysseyImage,
  preloadOdysseySectorAssets,
  preloadOdysseySubmersibleAssets,
} from './odyssey-asset-loader';

export interface RendererParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
  kind?: 'spark' | 'bubble' | 'smoke';
}

export interface GameRendererScene {
  levelId: string;
  gameState: GameState;
  scrollX: number;
  shipY: number;
  shipV: number;
  shipU: number;
  actuatorSaturated: boolean;
  controlMode: 'MANUAL' | 'AUTO';
  autoOffset: number;
  maxDistance: number;
  segments: readonly LevelSegment[];
  tierConfig: RuntimeLevelTierConfig | null;
  telemetry: readonly TelemetryPoint[];
  ghostTrace: readonly GhostTraceSample[] | null;
  ghostAppearance?: GhostAppearanceSnapshot | null;
  hardwareLevels?: Partial<ControlHardwareLevels>;
}

export interface RenderedShipPose {
  shipY: number;
  pitchDeg: number;
  scaleX: number;
  scaleY: number;
  offsetX: number;
  offsetY: number;
  nearWall: boolean;
}

interface AmbientDust {
  x: number;
  y: number;
  depthFactor: number;
  radius: number;
  alpha: number;
  phase: number;
}

interface BoidsFish {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  hue: number;
  phase: number;
  scaredTimer: number;
}

interface AmbientCreature {
  x: number;
  y: number;
  speed: number;
  bobAmp: number;
  bobFreq: number;
  phase: number;
  scale: number;
  spriteIdx: number;
  flipX: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function hashInt(n: number): number {
  let x = (n | 0) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  if (typeof ctx.roundRect === 'function') {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
    return;
  }
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function safeLinearGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  stops: readonly [number, string][],
  fallback: string,
): CanvasGradient | string {
  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  if (!grad || typeof grad.addColorStop !== 'function') return fallback;
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

function safeRadialGradient(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  r0: number,
  x1: number,
  y1: number,
  r1: number,
  stops: readonly [number, string][],
  fallback: string,
): CanvasGradient | string {
  const grad = ctx.createRadialGradient(x0, y0, r0, x1, y1, r1);
  if (!grad || typeof grad.addColorStop !== 'function') return fallback;
  for (const [offset, color] of stops) {
    grad.addColorStop(offset, color);
  }
  return grad;
}

function hasNonMinimumPhaseZero(numerator: number[]): boolean {
  if (numerator.length < 2) return false;
  for (let i = 0; i < numerator.length - 1; i += 1) {
    if (numerator[i] * numerator[i + 1] < 0) return true;
  }
  return false;
}

interface GhostSampleInterpolation {
  y: number;
  pitchDeg: number;
}

function sampleGhostAtDistance(
  trace: readonly GhostTraceSample[],
  targetDistance: number,
): GhostSampleInterpolation | null {
  if (trace.length === 0) return null;
  if (targetDistance < trace[0].distance - 40 || targetDistance > trace[trace.length - 1].distance + 40) {
    return null;
  }

  // Binary search for surrounding samples
  let lo = 0;
  let hi = trace.length - 1;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (trace[mid].distance < targetDistance) lo = mid + 1;
    else hi = mid;
  }

  const idx = lo;
  if (idx === 0) {
    const next = trace[Math.min(1, trace.length - 1)];
    const dx = Math.max(1, next.distance - trace[0].distance);
    const slope = (next.y - trace[0].y) / dx;
    return {
      y: trace[0].y,
      pitchDeg: clamp((Math.atan(slope * 1.4) * 180) / Math.PI, -18, 18),
    };
  }

  const prev = trace[idx - 1];
  const curr = trace[idx];
  const span = curr.distance - prev.distance;
  const t = span > 1e-3 ? clamp((targetDistance - prev.distance) / span, 0, 1) : 0;
  const y = prev.y + (curr.y - prev.y) * t;

  // Smooth slope over a slightly wider window for stable pitch angle
  const pLeft = trace[Math.max(0, idx - 2)];
  const pRight = trace[Math.min(trace.length - 1, idx + 1)];
  const dx = Math.max(8, pRight.distance - pLeft.distance);
  const dy = pRight.y - pLeft.y;
  const pitchDeg = clamp((Math.atan2(dy * 1.35, dx) * 180) / Math.PI, -18, 18);

  return { y, pitchDeg };
}

const SECTOR_WALL_STYLES: Record<
  SeaSectorId,
  {
    coreDark: string;
    coreMid: string;
    rimLight: string;
    rimGlow: string;
    veilAlpha: number;
    searchlightAlpha: number;
    fishHues: readonly number[];
  }
> = {
  'shallow-bay': {
    coreDark: '#062030',
    coreMid: '#184b5c',
    rimLight: '#7dd3fc',
    rimGlow: 'rgba(56, 189, 248, 0.35)',
    veilAlpha: 0.16,
    searchlightAlpha: 0.14,
    fishHues: [38, 190, 48],
  },
  'thermocline-shelf': {
    coreDark: '#051c20',
    coreMid: '#133d42',
    rimLight: '#5eead4',
    rimGlow: 'rgba(45, 212, 191, 0.34)',
    veilAlpha: 0.22,
    searchlightAlpha: 0.22,
    fishHues: [174, 46, 195],
  },
  'abyssal-trench': {
    coreDark: '#04091b',
    coreMid: '#171f3e',
    rimLight: '#38bdf8',
    rimGlow: 'rgba(99, 102, 241, 0.42)',
    veilAlpha: 0.26,
    searchlightAlpha: 0.34,
    fishHues: [195, 220, 268],
  },
  'hydrothermal-vent': {
    coreDark: '#130709',
    coreMid: '#301415',
    rimLight: '#fb923c',
    rimGlow: 'rgba(249, 115, 22, 0.45)',
    veilAlpha: 0.24,
    searchlightAlpha: 0.3,
    fishHues: [24, 38, 12],
  },
  'polar-ice-rift': {
    coreDark: '#041624',
    coreMid: '#0e3c5c',
    rimLight: '#a5f3fc',
    rimGlow: 'rgba(103, 232, 249, 0.44)',
    veilAlpha: 0.2,
    searchlightAlpha: 0.26,
    fishHues: [188, 200, 170],
  },
};

export class GameRenderer {
  private readonly dust: AmbientDust[];
  private readonly fish: BoidsFish[];
  private readonly creatures: AmbientCreature[];
  private particles: RendererParticle[] = [];
  private smoothedPitchDeg = 0;
  private shakeRemainingMs = 0;
  private impactSlowMoRemainingMs = 0;
  private echoPhase = 0;
  private ambientTime = 0;
  private bubbleSpawnCarry = 0;
  private smokerSpawnCarry = 0;
  private lastTerminalTriggered: GameState | null = null;
  private lastPreloadedSector: SeaSectorId | null = null;
  private rockPatternCache = new Map<string, CanvasPattern | null>();
  private ghostCanvas: HTMLCanvasElement | null = null;
  private ghostCanvasKey = '';
  private canvasLogicalWidth = VIEWPORT_WIDTH;
  private canvasLogicalHeight = VIEWPORT_HEIGHT;

  constructor() {
    this.dust = Array.from({ length: 52 }, (_, index) => {
      const r1 = hashInt(index * 17 + 3);
      const r2 = hashInt(index * 31 + 11);
      return {
        x: r1 * VIEWPORT_WIDTH,
        y: r2 * VIEWPORT_HEIGHT,
        depthFactor: 0.35 + (index % 5) * 0.22,
        radius: 0.8 + (index % 3) * 0.65,
        alpha: 0.14 + (index % 5) * 0.06,
        phase: r1 * Math.PI * 2,
      };
    });

    this.fish = Array.from({ length: 18 }, (_, idx) => {
      const r1 = hashInt(idx * 53 + 7);
      const r2 = hashInt(idx * 97 + 19);
      return {
        x: 160 + r1 * (VIEWPORT_WIDTH - 120),
        y: 120 + r2 * 160,
        vx: -18 - (idx % 4) * 7,
        vy: ((idx % 3) - 1) * 6,
        size: 3.2 + (idx % 3) * 1.15,
        hue: idx % 3,
        phase: r1 * Math.PI * 2,
        scaredTimer: 0,
      };
    });

    this.creatures = Array.from({ length: 4 }, (_, idx) => ({
      x: 180 + idx * 230,
      y: 95 + (idx % 3) * 90,
      speed: 14 + idx * 5,
      bobAmp: 8 + (idx % 2) * 5,
      bobFreq: 0.9 + idx * 0.25,
      phase: idx * 1.7,
      scale: 0.56 + (idx % 2) * 0.14,
      spriteIdx: idx,
      flipX: idx % 2 === 1,
    }));

    if (typeof window !== 'undefined') {
      preloadOdysseySubmersibleAssets();
    }
  }

  resetEffects() {
    this.particles = [];
    this.smoothedPitchDeg = 0;
    this.shakeRemainingMs = 0;
    this.impactSlowMoRemainingMs = 0;
    this.echoPhase = 0;
    this.bubbleSpawnCarry = 0;
    this.smokerSpawnCarry = 0;
    this.lastTerminalTriggered = null;
  }

  syncCanvasSize(canvas: HTMLCanvasElement, containerWidth?: number, containerHeight?: number) {
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;
    const rawW = containerWidth && containerWidth > 0 ? containerWidth : canvas.clientWidth || VIEWPORT_WIDTH;
    const rawH = containerHeight && containerHeight > 0 ? containerHeight : canvas.clientHeight || VIEWPORT_HEIGHT;

    const logicalW = Math.max(240, Math.round(rawW));
    const logicalH = Math.max(120, Math.round(rawH));

    this.canvasLogicalWidth = logicalW;
    this.canvasLogicalHeight = logicalH;

    const targetW = Math.round(logicalW * dpr);
    const targetH = Math.round(logicalH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    canvas.style.width = `${logicalW}px`;
    canvas.style.height = `${logicalH}px`;
  }

  getVisibleWorldWidth(): number {
    const scale = Math.min(
      this.canvasLogicalWidth / VIEWPORT_WIDTH,
      this.canvasLogicalHeight / VIEWPORT_HEIGHT,
    );
    if (!Number.isFinite(scale) || scale <= 0) return VIEWPORT_WIDTH;
    return Math.max(VIEWPORT_WIDTH, this.canvasLogicalWidth / scale);
  }

  triggerCollisionEffects(shipY: number, accentColor: string) {
    this.shakeRemainingMs = 190;
    this.impactSlowMoRemainingMs = 250;
    this.particles = Array.from({ length: 38 }, (_, idx) => {
      const angle = (idx / 38) * Math.PI * 2 + (idx % 3) * 0.14;
      const speed = 75 + (idx % 7) * 40;
      return {
        x: SHIP_X_OFFSET,
        y: shipY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.65 + (idx % 4) * 0.14,
        maxLife: 0.95,
        size: 1.8 + (idx % 3) * 1.1,
        color: idx % 2 === 0 ? '#f97316' : idx % 3 === 0 ? '#ef4444' : accentColor,
        kind: idx % 4 === 0 ? 'bubble' : 'spark',
      };
    });
  }

  triggerVictoryConfetti(shipY: number, accentColor: string, glowColor: string) {
    this.particles = Array.from({ length: 48 }, (_, idx) => {
      const spread = -Math.PI * 0.72 + (idx / 48) * Math.PI * 1.44;
      const speed = 95 + (idx % 6) * 44;
      return {
        x: SHIP_X_OFFSET + 18,
        y: shipY,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 42,
        life: 1.3 + (idx % 5) * 0.18,
        maxLife: 1.9,
        size: 2.3 + (idx % 3) * 1.15,
        color: idx % 3 === 0 ? '#34d399' : idx % 2 === 0 ? glowColor : accentColor,
        kind: 'spark',
      };
    });
  }

  needsAnimation(gameState: GameState): boolean {
    return (
      gameState === 'RUNNING'
      || this.particles.length > 0
      || this.shakeRemainingMs > 0
      || this.impactSlowMoRemainingMs > 0
    );
  }

  private getRockPattern(ctx: CanvasRenderingContext2D, src: string): CanvasPattern | null {
    const img = getLoadedOdysseyImage(src);
    if (!img) return null;
    if (this.rockPatternCache.has(src)) {
      return this.rockPatternCache.get(src) ?? null;
    }
    if (typeof ctx.createPattern !== 'function') return null;
    const pattern = ctx.createPattern(img, 'repeat');
    this.rockPatternCache.set(src, pattern);
    return pattern;
  }

  /**
   * Build or retrieve an offscreen holographic sprite matching the EXACT historical
   * submersible evolution stage & equipped modules from the PB ghost run.
   */
  private getGhostSpriteCanvas(
    appearance: GhostAppearanceSnapshot | null | undefined,
    fallbackHw?: Partial<ControlHardwareLevels>,
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const hw = resolveNormalizedHardwareLevels(appearance?.hardwareLevels ?? fallbackHw);
    const evo = resolveSubmersibleEvolution(hw);
    const isAuto = (appearance?.controlMode ?? 'AUTO') === 'AUTO';
    const compKind = isAuto ? (appearance?.compensatorKind ?? 'none') : 'none';
    const hasVFB = Boolean(isAuto && appearance?.enableSpeedFeedback);
    const hasSmith = Boolean(isAuto && appearance?.enableSmithPredictor);
    const hasTwoDof = Boolean(isAuto && appearance?.enableTwoDof);
    const showPumpjet = hw.actuator >= 4 && evo.stage <= 3;
    const showArm = hw.avionics >= 4 && evo.stage <= 2;

    const hullImg = getLoadedOdysseyImage(evo.hullSprite);
    if (!hullImg) return null;

    const canardSrc = getCompensatorCanardSprite(compKind);
    const canardImg = canardSrc ? getLoadedOdysseyImage(canardSrc) : null;
    const vfbImg = hasVFB ? getLoadedOdysseyImage(SUBMERSIBLE_MODULE_SPRITES.moduleVfb) : null;
    const pumpImg = showPumpjet ? getLoadedOdysseyImage(SUBMERSIBLE_MODULE_SPRITES.modulePumpjet) : null;
    const armImg = showArm ? getLoadedOdysseyImage(SUBMERSIBLE_MODULE_SPRITES.moduleArm) : null;

    const key = [
      evo.stage,
      compKind,
      canardImg ? 1 : 0,
      hasVFB && vfbImg ? 1 : 0,
      showPumpjet && pumpImg ? 1 : 0,
      showArm && armImg ? 1 : 0,
      hasSmith ? 1 : 0,
      hasTwoDof ? 1 : 0,
    ].join(':');

    if (this.ghostCanvas && this.ghostCanvasKey === key) {
      return this.ghostCanvas;
    }

    const w = 192;
    const h = 96;
    const off = this.ghostCanvas ?? document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    if (!octx) return null;

    octx.clearRect(0, 0, w, h);

    // Draw exact historical layered submersible
    if (pumpImg) {
      octx.drawImage(pumpImg, w * 0.01, h * 0.43, w * 0.2, h * 0.28);
    }
    if (vfbImg) {
      octx.drawImage(vfbImg, w * 0.38, h * 0.73, w * 0.24, h * 0.2);
    }
    octx.drawImage(hullImg, 0, 0, w, h);
    if (armImg) {
      octx.drawImage(armImg, w * 0.72, h * 0.69, w * 0.25, h * 0.26);
    }
    if (canardImg) {
      octx.drawImage(canardImg, w * 0.5, h * 0.14, w * 0.24, h * 0.28);
    }

    // Apply ethereal holographic cyan-violet spectral glaze preserving silhouette & inner detail
    octx.globalCompositeOperation = 'source-atop';
    const holoGrad = octx.createLinearGradient(0, 0, w, h);
    holoGrad.addColorStop(0, 'rgba(167, 139, 250, 0.58)');
    holoGrad.addColorStop(0.5, 'rgba(56, 189, 248, 0.48)');
    holoGrad.addColorStop(1, 'rgba(192, 132, 252, 0.62)');
    octx.fillStyle = holoGrad;
    octx.fillRect(0, 0, w, h);

    // Fine holographic scanlines clipped strictly to the submersible silhouette
    octx.fillStyle = 'rgba(224, 242, 254, 0.18)';
    for (let y = 0; y < h; y += 4) {
      octx.fillRect(0, y, w, 1);
    }

    octx.globalCompositeOperation = 'source-over';
    if (hasSmith) {
      octx.strokeStyle = 'rgba(103, 232, 249, 0.78)';
      octx.lineWidth = 2;
      octx.setLineDash([4, 3]);
      octx.beginPath();
      octx.ellipse(w * 0.91, h * 0.5, 6, 18, 0, 0, Math.PI * 2);
      octx.stroke();
      octx.setLineDash([]);
    }
    if (hasTwoDof) {
      octx.strokeStyle = 'rgba(251, 191, 36, 0.52)';
      octx.lineWidth = 1.5;
      octx.setLineDash([4, 4]);
      octx.beginPath();
      octx.ellipse(w * 0.52, h * 0.5, w * 0.28, h * 0.28, 0, 0, Math.PI * 2);
      octx.stroke();
      octx.setLineDash([]);
    }

    this.ghostCanvas = off;
    this.ghostCanvasKey = key;
    return off;
  }

  render(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    scene: GameRendererScene,
    frameElapsedMs: number,
  ): RenderedShipPose {
    const dtSec = clamp(frameElapsedMs / 1000, 0, 0.08);
    const sector = getSectorForLevel(scene.levelId);
    const levelConfig = getLevelConfigById(scene.levelId);
    const palette = sector.palette;
    const wallStyle = SECTOR_WALL_STYLES[sector.id];
    const artBundle = SECTOR_ART_BUNDLES[sector.id];

    if (typeof window !== 'undefined' && this.lastPreloadedSector !== sector.id) {
      this.lastPreloadedSector = sector.id;
      preloadOdysseySectorAssets(sector.id);
    }

    if (scene.gameState === 'GAME_OVER' && this.lastTerminalTriggered !== 'GAME_OVER') {
      this.lastTerminalTriggered = 'GAME_OVER';
      this.triggerCollisionEffects(scene.shipY, palette.accent);
    } else if (scene.gameState === 'VICTORY' && this.lastTerminalTriggered !== 'VICTORY') {
      this.lastTerminalTriggered = 'VICTORY';
      this.triggerVictoryConfetti(scene.shipY, palette.accent, palette.glow);
    } else if (scene.gameState === 'IDLE' || scene.gameState === 'RUNNING') {
      this.lastTerminalTriggered = null;
    }

    if (this.shakeRemainingMs > 0) {
      this.shakeRemainingMs = Math.max(0, this.shakeRemainingMs - frameElapsedMs);
    }
    if (this.impactSlowMoRemainingMs > 0) {
      this.impactSlowMoRemainingMs = Math.max(0, this.impactSlowMoRemainingMs - frameElapsedMs);
    }

    if (scene.gameState === 'RUNNING') {
      this.ambientTime += dtSec;
      this.echoPhase = (this.echoPhase + dtSec * 1.4) % 1;

      // Spawn continuous hydrodynamic thruster bubbles
      const thrustMag = clamp(Math.abs(scene.shipU) / 2.2, 0.2, 1.5);
      this.bubbleSpawnCarry += dtSec * (11 + thrustMag * 18);
      while (this.bubbleSpawnCarry >= 1 && this.particles.length < 130) {
        this.bubbleSpawnCarry -= 1;
        const r1 = hashInt(Math.floor(this.ambientTime * 1000) + this.particles.length * 13);
        const r2 = hashInt(Math.floor(this.ambientTime * 1000) + this.particles.length * 29);
        this.particles.push({
          x: SHIP_X_OFFSET - 38 - r1 * 8,
          y: scene.shipY + (r2 - 0.5) * 10,
          vx: -65 - thrustMag * 65 - r1 * 30,
          vy: -16 - r2 * 22,
          life: 0.55 + r1 * 0.5,
          maxLife: 1.05,
          size: 1.2 + r2 * 2.1,
          color: scene.actuatorSaturated ? '#fdba74' : '#e0f2fe',
          kind: 'bubble',
        });
      }
    } else {
      this.ambientTime += dtSec * 0.35;
    }

    const particleTimeScale = this.impactSlowMoRemainingMs > 0 ? 0.25 : 1;
    if (this.particles.length > 0) {
      const nextParticles: RendererParticle[] = [];
      for (const p of this.particles) {
        const nextLife = p.life - dtSec * particleTimeScale;
        if (nextLife <= 0) continue;
        p.x += p.vx * dtSec * particleTimeScale;
        p.y += p.vy * dtSec * particleTimeScale;
        if (p.kind === 'bubble') {
          p.vy -= 26 * dtSec * particleTimeScale; // Buoyancy lift
          p.vx *= 0.96;
        } else if (p.kind === 'smoke') {
          p.vy -= 14 * dtSec * particleTimeScale;
          p.size += 5.5 * dtSec * particleTimeScale;
        } else {
          p.vy += 65 * dtSec * particleTimeScale;
        }
        p.life = nextLife;
        nextParticles.push(p);
      }
      this.particles = nextParticles;
    }

    const targetPitchDeg = clamp((Math.atan2(scene.shipV, 220) * 180) / Math.PI, -18, 18);
    this.smoothedPitchDeg += (targetPitchDeg - this.smoothedPitchDeg) * (scene.gameState === 'RUNNING' ? 0.22 : 1);

    const dprX = this.canvasLogicalWidth > 0 ? canvas.width / this.canvasLogicalWidth : 1;
    const dprY = this.canvasLogicalHeight > 0 ? canvas.height / this.canvasLogicalHeight : 1;
    const uniformScale = Math.min(
      this.canvasLogicalWidth / VIEWPORT_WIDTH,
      this.canvasLogicalHeight / VIEWPORT_HEIGHT,
    );
    const safeScale = Number.isFinite(uniformScale) && uniformScale > 0 ? uniformScale : 1;
    const visibleWorldWidth = Math.max(VIEWPORT_WIDTH, this.canvasLogicalWidth / safeScale);
    const visibleWorldHeight = Math.max(VIEWPORT_HEIGHT, this.canvasLogicalHeight / safeScale);
    const worldTop = -(visibleWorldHeight - VIEWPORT_HEIGHT) / 2;
    const worldBottom = VIEWPORT_HEIGHT + (visibleWorldHeight - VIEWPORT_HEIGHT) / 2;
    const offsetYLogical = -worldTop * safeScale;

    ctx.save();
    ctx.setTransform(safeScale * dprX, 0, 0, safeScale * dprY, 0, offsetYLogical * dprY);

    // Impact Screen Shake
    if (this.shakeRemainingMs > 0) {
      const mag = (this.shakeRemainingMs / 180) * 6;
      const shakeX = Math.sin(this.shakeRemainingMs * 0.45) * mag;
      const shakeY = Math.cos(this.shakeRemainingMs * 0.62) * mag;
      ctx.translate(shakeX, shakeY);
    }

    const worldX = scene.scrollX + SHIP_X_OFFSET;

    // =========================================================================
    // Layer 1: Seamless Panoramic Deep-Sea Background + Atmospheric Light Shafts
    // =========================================================================
    const bgImg = getLoadedOdysseyImage(artBundle.background);
    if (bgImg && bgImg.naturalWidth > 0 && bgImg.naturalHeight > 0) {
      const tileW = Math.round((bgImg.naturalWidth / bgImg.naturalHeight) * visibleWorldHeight);
      const offset = -(((scene.scrollX * 0.16) % tileW + tileW) % tileW);
      for (let drawX = offset; drawX < visibleWorldWidth; drawX += tileW) {
        ctx.drawImage(bgImg, drawX, worldTop, tileW + 1, visibleWorldHeight);
      }
      // Subtle readability tint so trajectories & submarine stay ultra crisp
      ctx.fillStyle = `rgba(3, 12, 24, ${wallStyle.veilAlpha.toFixed(2)})`;
      ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
    } else {
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        worldTop,
        0,
        worldBottom,
        [
          [0, palette.shallow],
          [0.45, palette.mid],
          [1, palette.deep],
        ],
        palette.deep,
      );
      ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
    }

    // Animated volumetric caustic light shafts / hydrothermal bottom glow
    ctx.save();
    if (sector.id === 'hydrothermal-vent') {
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        VIEWPORT_HEIGHT * 0.55,
        0,
        worldBottom,
        [
          [0, 'rgba(249, 115, 22, 0)'],
          [1, 'rgba(234, 88, 12, 0.22)'],
        ],
        'rgba(0,0,0,0)',
      );
      ctx.fillRect(0, VIEWPORT_HEIGHT * 0.55, visibleWorldWidth, worldBottom - VIEWPORT_HEIGHT * 0.55);
    } else {
      const shaftSpan = visibleWorldWidth + 240;
      for (let i = 0; i < 4; i += 1) {
        const sway = Math.sin(this.ambientTime * 0.7 + i * 1.4) * 18;
        const shaftX = ((i * (shaftSpan / 4) - scene.scrollX * 0.22) % shaftSpan + shaftSpan) % shaftSpan - 120 + sway;
        ctx.fillStyle = safeLinearGradient(
          ctx,
          shaftX,
          worldTop,
          shaftX + 90,
          VIEWPORT_HEIGHT * 0.85,
          [
            [0, `${palette.glow}1a`],
            [1, 'rgba(0,0,0,0)'],
          ],
          'rgba(0,0,0,0)',
        );
        ctx.beginPath();
        ctx.moveTo(shaftX, worldTop);
        ctx.lineTo(shaftX + 68, worldTop);
        ctx.lineTo(shaftX + 160, worldBottom);
        ctx.lineTo(shaftX + 36, worldBottom);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Subtle hydrographic depth grid + 500m distance markers
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.07)';
    ctx.lineWidth = 1;
    const gridSpacing = 100;
    const gridOffset = -(scene.scrollX * 0.45) % gridSpacing;
    for (let gx = gridOffset; gx <= visibleWorldWidth; gx += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(gx, worldTop);
      ctx.lineTo(gx, worldBottom);
      ctx.stroke();
    }
    for (let gy = 80; gy < VIEWPORT_HEIGHT; gy += 80) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(visibleWorldWidth, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(226, 232, 240, 0.34)';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    const firstMark = Math.floor(scene.scrollX / 500) * 500;
    for (let m = firstMark; m <= scene.scrollX + visibleWorldWidth + 500; m += 500) {
      if (m <= 0) continue;
      const mx = m - scene.scrollX;
      if (mx < -40 || mx > visibleWorldWidth + 20) continue;
      ctx.strokeStyle = `${palette.accent}2e`;
      ctx.beginPath();
      ctx.moveTo(mx, 14);
      ctx.lineTo(mx, VIEWPORT_HEIGHT - 14);
      ctx.stroke();
      ctx.fillText(`${m}m`, mx + 4, VIEWPORT_HEIGHT - 10);
    }
    ctx.restore();

    // =========================================================================
    // Layer 1.5: Ambient Cruising Deep-Sea Creatures + Interactive Fish School
    // Rendered BEFORE rock walls so marine life swims strictly inside open water
    // =========================================================================
    if (artBundle.creatureSprites.length > 0) {
      ctx.save();
      for (const creature of this.creatures) {
        if (scene.gameState === 'RUNNING') {
          creature.x -= (creature.speed + 24) * dtSec;
          if (creature.x < -90) {
            creature.x = VIEWPORT_WIDTH + 70 + hashInt(Math.floor(this.ambientTime * 100) + creature.spriteIdx * 17) * 140;
            const spawnSeg = scene.segments[scene.segments.length - 2];
            if (spawnSeg && spawnSeg.bottomY - spawnSeg.topY > 60) {
              creature.y = spawnSeg.topY + 26 + hashInt(Math.floor(this.ambientTime * 73) + creature.spriteIdx * 31) * (spawnSeg.bottomY - spawnSeg.topY - 52);
            } else {
              creature.y = 110 + hashInt(Math.floor(this.ambientTime * 73) + creature.spriteIdx * 31) * 180;
            }
          }
        }
        const spriteSrc = artBundle.creatureSprites[creature.spriteIdx % artBundle.creatureSprites.length];
        const cImg = getLoadedOdysseyImage(spriteSrc);
        if (!cImg) continue;

        const bobY = Math.sin(this.ambientTime * creature.bobFreq + creature.phase) * creature.bobAmp;
        const drawW = 54 * creature.scale;
        const drawH = drawW * (cImg.naturalHeight / Math.max(1, cImg.naturalWidth));

        ctx.save();
        ctx.globalAlpha = 0.72;
        ctx.translate(creature.x, creature.y + bobY);
        if (creature.flipX && sector.id !== 'abyssal-trench') {
          ctx.scale(-1, 1);
        }
        ctx.drawImage(cImg, -drawW / 2, -drawH / 2, drawW, drawH);
        ctx.restore();
      }
      ctx.restore();
    }

    // Startled interactive fish school inside open water corridor (behind rock walls)
    ctx.save();
    for (const f of this.fish) {
      const fWorldX = f.x + scene.scrollX;
      const fSeg = scene.segments.find((s) => s.x <= fWorldX && s.x + SEGMENT_WIDTH > fWorldX);
      if (fSeg && fSeg.bottomY - fSeg.topY > 36) {
        const minY = fSeg.topY + 14;
        const maxY = fSeg.bottomY - 14;
        if (f.y < minY) {
          f.y = minY;
          f.vy = Math.abs(f.vy) + 10;
        } else if (f.y > maxY) {
          f.y = maxY;
          f.vy = -Math.abs(f.vy) - 10;
        }
      }
      if (scene.gameState === 'RUNNING') {
        const dx = f.x - SHIP_X_OFFSET;
        const dy = f.y - scene.shipY;
        const distSq = dx * dx + dy * dy;
        if (distSq < 130 * 130 && distSq > 1) {
          const dist = Math.sqrt(distSq);
          const push = (1 - dist / 130) * 195;
          f.vx += (dx / dist) * push * dtSec;
          f.vy += (dy / dist) * push * dtSec;
          f.scaredTimer = 0.7;
        } else {
          f.scaredTimer = Math.max(0, f.scaredTimer - dtSec);
          f.vx += (-26 - f.vx) * dtSec * 1.8;
          f.vy += (Math.sin(this.ambientTime * 2.2 + f.phase) * 12 - f.vy) * dtSec * 1.8;
        }
        f.x += f.vx * dtSec;
        f.y += f.vy * dtSec;
        if (f.x < -30 || f.x > VIEWPORT_WIDTH + 60 || f.y < 16 || f.y > VIEWPORT_HEIGHT - 16) {
          f.x = VIEWPORT_WIDTH + 20 + hashInt(Math.floor(this.ambientTime * 100) + Math.round(f.phase * 100)) * 90;
          const spawnSeg = scene.segments[scene.segments.length - 2];
          if (spawnSeg && spawnSeg.bottomY - spawnSeg.topY > 56) {
            const margin = 22;
            f.y = spawnSeg.topY + margin + hashInt(Math.round(f.phase * 137)) * (spawnSeg.bottomY - spawnSeg.topY - margin * 2);
          } else {
            f.y = 140 + hashInt(Math.round(f.phase * 137)) * 120;
          }
          f.vx = -22 - (f.size % 3) * 8;
          f.vy = 0;
        }
      }

      const angle = Math.atan2(f.vy, f.vx);
      const wiggle = Math.sin(this.ambientTime * (f.scaredTimer > 0 ? 18 : 8) + f.phase) * 0.25;
      const hue = wallStyle.fishHues[f.hue % wallStyle.fishHues.length];
      ctx.save();
      ctx.translate(f.x, f.y);
      ctx.rotate(angle);
      ctx.fillStyle = `hsla(${hue}, 82%, 72%, 0.72)`;
      ctx.beginPath();
      ctx.ellipse(0, 0, f.size * 1.45, f.size * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-f.size * 1.2, 0);
      ctx.lineTo(-f.size * 2.35, -f.size * (0.7 + wiggle));
      ctx.lineTo(-f.size * 2.35, f.size * (0.7 - wiggle));
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();

    // =========================================================================
    // Layer 2: Organic Textured Rock/Ice Channel Walls + Wall-Attached Coral/Reef Props
    // =========================================================================
    const currentSeg = scene.segments.find(
      (seg) => seg.x <= worldX && seg.x + SEGMENT_WIDTH > worldX,
    );
    const clearance = currentSeg
      ? Math.min(scene.shipY - 8 - currentSeg.topY, currentSeg.bottomY - (scene.shipY + 8))
      : 999;
    const nearWall = clearance < 24 && scene.gameState === 'RUNNING';

    if (scene.segments.length > 0) {
      const segs = scene.segments;
      const firstX = segs[0].x - scene.scrollX;
      const lastX = segs[segs.length - 1].x + SEGMENT_WIDTH - scene.scrollX;
      const rockPattern = this.getRockPattern(ctx, artBundle.rockTexture);

      // Build organic craggy rock silhouette matching the exact collision corridor (topY / bottomY)
      // Top & bottom rock masses extend seamlessly to worldTop / worldBottom so fullscreen viewports have ZERO black bars.
      const wallCoverRight = Math.max(lastX, visibleWorldWidth + SEGMENT_WIDTH);
      const traceTopWallPath = () => {
        ctx.beginPath();
        ctx.moveTo(firstX, worldTop);
        for (let i = 0; i < segs.length; i += 1) {
          const seg = segs[i];
          const leftEdge = seg.x - scene.scrollX;
          const q1 = leftEdge + SEGMENT_WIDTH * 0.25;
          const q2 = leftEdge + SEGMENT_WIDTH * 0.55;
          const rightEdge = leftEdge + SEGMENT_WIDTH;
          const bump1 = hashInt(seg.x * 13 + 7) * 3.5;
          const bump2 = hashInt(seg.x * 29 + 3) * 3.5;
          ctx.lineTo(leftEdge, seg.topY);
          ctx.lineTo(q1, Math.max(0, seg.topY - bump1));
          ctx.lineTo(q2, seg.topY + 1.2);
          ctx.lineTo(rightEdge, Math.max(0, seg.topY - bump2));
        }
        ctx.lineTo(wallCoverRight, segs[segs.length - 1].topY);
        ctx.lineTo(wallCoverRight, worldTop);
        ctx.closePath();
      };

      const traceBottomWallPath = () => {
        ctx.beginPath();
        ctx.moveTo(firstX, worldBottom);
        for (let i = 0; i < segs.length; i += 1) {
          const seg = segs[i];
          const leftEdge = seg.x - scene.scrollX;
          const q1 = leftEdge + SEGMENT_WIDTH * 0.25;
          const q2 = leftEdge + SEGMENT_WIDTH * 0.55;
          const rightEdge = leftEdge + SEGMENT_WIDTH;
          const bump1 = hashInt(seg.x * 19 + 11) * 3.5;
          const bump2 = hashInt(seg.x * 37 + 5) * 3.5;
          ctx.lineTo(leftEdge, seg.bottomY);
          ctx.lineTo(q1, Math.min(VIEWPORT_HEIGHT, seg.bottomY + bump1));
          ctx.lineTo(q2, seg.bottomY - 1.2);
          ctx.lineTo(rightEdge, Math.min(VIEWPORT_HEIGHT, seg.bottomY + bump2));
        }
        ctx.lineTo(wallCoverRight, segs[segs.length - 1].bottomY);
        ctx.lineTo(wallCoverRight, worldBottom);
        ctx.closePath();
      };

      // Top rock mass with world-locked seamless rock/ice texture
      ctx.save();
      traceTopWallPath();
      ctx.clip();
      if (rockPattern) {
        ctx.save();
        ctx.translate(-(scene.scrollX % 256), 0);
        ctx.fillStyle = rockPattern;
        ctx.fillRect(-256, worldTop - 256, visibleWorldWidth + 512, visibleWorldHeight + 512);
        ctx.restore();
      } else {
        ctx.fillStyle = wallStyle.coreMid;
        ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
      }
      // Deep shadow strata gradient from top border into rock face
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        worldTop,
        0,
        190,
        [
          [0, `${wallStyle.coreDark}ee`],
          [0.55, `${wallStyle.coreDark}78`],
          [1, 'rgba(0,0,0,0.08)'],
        ],
        wallStyle.coreDark,
      );
      ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
      ctx.restore();

      // Bottom rock mass with world-locked seamless rock/ice texture
      ctx.save();
      traceBottomWallPath();
      ctx.clip();
      if (rockPattern) {
        ctx.save();
        ctx.translate(-(scene.scrollX % 256), 0);
        ctx.fillStyle = rockPattern;
        ctx.fillRect(-256, worldTop - 256, visibleWorldWidth + 512, visibleWorldHeight + 512);
        ctx.restore();
      } else {
        ctx.fillStyle = wallStyle.coreMid;
        ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
      }
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        VIEWPORT_HEIGHT - 190,
        0,
        worldBottom,
        [
          [0, 'rgba(0,0,0,0.08)'],
          [0.45, `${wallStyle.coreDark}78`],
          [1, `${wallStyle.coreDark}ee`],
        ],
        wallStyle.coreDark,
      );
      ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
      ctx.restore();

      // Dark rocky bevel contour framing the carved underwater trench
      ctx.save();
      ctx.strokeStyle = `${wallStyle.coreDark}cc`;
      ctx.lineWidth = 4.5;
      ctx.lineJoin = 'round';
      traceTopWallPath();
      ctx.stroke();
      traceBottomWallPath();
      ctx.stroke();
      ctx.restore();

      // Wall-attached decorative corals, kelp, glass sponges, hydrothermal smokers & polar icicles
      ctx.save();
      const swayBase = Math.sin(this.ambientTime * 1.9);
      for (let i = 0; i < segs.length; i += 1) {
        const seg = segs[i];
        const drawX = seg.x - scene.scrollX + SEGMENT_WIDTH * 0.5;
        if (drawX < -70 || drawX > visibleWorldWidth + 70) continue;

        const hBottom = hashInt(seg.x * 41 + 17);
        const prevSeg = segs[i - 1];
        const nextSeg = segs[i + 1];
        const flatBottom =
          (!prevSeg || Math.abs(prevSeg.bottomY - seg.bottomY) < 16)
          && (!nextSeg || Math.abs(nextSeg.bottomY - seg.bottomY) < 16);

        // Floor flora / reef / smoker props anchored cleanly into floor rock
        if (flatBottom && hBottom > 0.54 && seg.bottomY < VIEWPORT_HEIGHT - 16 && artBundle.wallProps.length > 0) {
          const propIdx = Math.floor(hashInt(seg.x * 73 + 5) * artBundle.wallProps.length);
          const propSrc = artBundle.wallProps[propIdx];
          const propImg = getLoadedOdysseyImage(propSrc);
          if (propImg) {
            const propH = 26 + hashInt(seg.x * 91 + 2) * 20;
            const propW = propH * (propImg.naturalWidth / Math.max(1, propImg.naturalHeight));
            const flip = hashInt(seg.x * 107) > 0.5 ? -1 : 1;
            const swayRad = propSrc.includes('kelp') || propSrc.includes('seafan') || propSrc.includes('crinoid')
              ? swayBase * 0.08
              : 0;

            ctx.save();
            ctx.translate(drawX, seg.bottomY + 8);
            ctx.rotate(swayRad);
            ctx.scale(flip, 1);
            ctx.globalAlpha = 0.94;
            ctx.drawImage(propImg, -propW / 2, -propH + 6, propW, propH);
            ctx.restore();

            // Hydrothermal black smoker rising mineral plume
            if (
              sector.id === 'hydrothermal-vent'
              && propSrc.includes('smoker')
              && scene.gameState === 'RUNNING'
            ) {
              this.smokerSpawnCarry += dtSec * 3.2;
              if (this.smokerSpawnCarry >= 1 && this.particles.length < 135) {
                this.smokerSpawnCarry -= 1;
                this.particles.push({
                  x: drawX,
                  y: seg.bottomY - propH + 10,
                  vx: -18 + (hashInt(seg.x + Math.floor(this.ambientTime * 30)) - 0.5) * 14,
                  vy: -24 - hashInt(seg.x * 7) * 18,
                  life: 0.9,
                  maxLife: 1.0,
                  size: 3.5,
                  color: 'rgba(15, 23, 42, 0.55)',
                  kind: 'smoke',
                });
              }
            }
          }
        }

        // Ceiling overhang props: hanging glacial icicles in polar rift, subtle rock crystals/anemones elsewhere
        const hTop = hashInt(seg.x * 61 + 23);
        const flatTop =
          (!prevSeg || Math.abs(prevSeg.topY - seg.topY) < 16)
          && (!nextSeg || Math.abs(nextSeg.topY - seg.topY) < 16);
        const ceilingList = artBundle.ceilingProps;
        if (ceilingList && ceilingList.length > 0 && flatTop && hTop > 0.62 && seg.topY > 18) {
          const propIdx = Math.floor(hashInt(seg.x * 83 + 9) * ceilingList.length);
          const propSrc = ceilingList[propIdx];
          const propImg = getLoadedOdysseyImage(propSrc);
          if (propImg) {
            const propH = 24 + hashInt(seg.x * 59 + 4) * 18;
            const propW = propH * (propImg.naturalWidth / Math.max(1, propImg.naturalHeight));
            ctx.save();
            ctx.translate(drawX, seg.topY - 6);
            ctx.globalAlpha = 0.9;
            ctx.drawImage(propImg, -propW / 2, -2, propW, propH);
            ctx.restore();
          }
        } else if (!ceilingList && flatTop && hTop > 0.8 && seg.topY > 22 && artBundle.wallProps.length > 0) {
          // Sparse ceiling sea-fans/kelp clinging naturally to overhanging cave rock
          const clingSrc = artBundle.wallProps[artBundle.wallProps.length - 1];
          const propImg = getLoadedOdysseyImage(clingSrc);
          if (propImg && !clingSrc.includes('smoker') && !clingSrc.includes('shipwreck')) {
            const propH = 18 + hashInt(seg.x * 59 + 4) * 10;
            const propW = propH * (propImg.naturalWidth / Math.max(1, propImg.naturalHeight));
            ctx.save();
            ctx.translate(drawX, seg.topY - 4);
            ctx.scale(1, -1);
            ctx.globalAlpha = 0.72;
            ctx.drawImage(propImg, -propW / 2, -propH + 6, propW, propH);
            ctx.restore();
          }
        }
      }
      ctx.restore();

      // Exact collision-boundary tactical rim (subtle natural rim normally, crisp red sonar alert <24px)
      const barrierColor = nearWall ? '#ef4444' : wallStyle.rimLight;
      ctx.save();
      ctx.strokeStyle = nearWall ? barrierColor : `${barrierColor}52`;
      ctx.lineWidth = nearWall ? 2.6 : 1.25;
      ctx.shadowColor = nearWall ? '#ef4444' : wallStyle.rimGlow;
      ctx.shadowBlur = nearWall ? 14 : 4;

      ctx.beginPath();
      segs.forEach((seg, idx) => {
        const leftEdge = seg.x - scene.scrollX;
        const rightEdge = leftEdge + SEGMENT_WIDTH;
        if (idx === 0) ctx.moveTo(leftEdge, seg.topY);
        else ctx.lineTo(leftEdge, seg.topY);
        ctx.lineTo(rightEdge, seg.topY);
      });
      ctx.stroke();

      ctx.beginPath();
      segs.forEach((seg, idx) => {
        const leftEdge = seg.x - scene.scrollX;
        const rightEdge = leftEdge + SEGMENT_WIDTH;
        if (idx === 0) ctx.moveTo(leftEdge, seg.bottomY);
        else ctx.lineTo(leftEdge, seg.bottomY);
        ctx.lineTo(rightEdge, seg.bottomY);
      });
      ctx.stroke();
      ctx.restore();

      // Proximity danger radial glow right at the nearest wall point
      if (nearWall && currentSeg) {
        const warnY = scene.shipY - 8 - currentSeg.topY < currentSeg.bottomY - (scene.shipY + 8)
          ? currentSeg.topY
          : currentSeg.bottomY;
        ctx.fillStyle = safeRadialGradient(
          ctx,
          SHIP_X_OFFSET,
          warnY,
          4,
          SHIP_X_OFFSET,
          warnY,
          62,
          [
            [0, 'rgba(239, 68, 68, 0.58)'],
            [1, 'rgba(239, 68, 68, 0)'],
          ],
          'rgba(239, 68, 68, 0.28)',
        );
        ctx.beginPath();
        ctx.arc(SHIP_X_OFFSET, warnY, 62, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // =========================================================================
    // Layer 2.5: Drifting Marine Snow / Hydrothermal Embers
    // =========================================================================
    ctx.save();
    for (const speck of this.dust) {
      const sx = ((speck.x - scene.scrollX * speck.depthFactor) % VIEWPORT_WIDTH + VIEWPORT_WIDTH) % VIEWPORT_WIDTH;
      const sy = speck.y + Math.sin(this.ambientTime * 1.3 + speck.phase) * 3;
      ctx.fillStyle = sector.id === 'hydrothermal-vent'
        ? `rgba(253, 186, 116, ${(speck.alpha * 1.1).toFixed(2)})`
        : `rgba(224, 242, 254, ${speck.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, speck.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // =========================================================================
    // Layer 3: Control Phenomena (Step Beacons, Dark Current Plumes, Delay Echo, NMP Alert)
    // =========================================================================
    const activeTier = scene.tierConfig;
    if (activeTier) {
      for (const ev of activeTier.reference.events) {
        const ahead = ev.at - worldX;
        if (ahead < -20 || ahead > 280) continue;
        const bx = ev.at - scene.scrollX;
        const targetY = computeReferenceY(activeTier.reference, ev.at);
        const alpha = clamp(1 - Math.abs(ahead) / 300, 0.22, 0.92);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(bx, Math.max(24, targetY - 64));
        ctx.lineTo(bx, Math.min(VIEWPORT_HEIGHT - 24, targetY + 64));
        ctx.stroke();
        ctx.setLineDash([]);

        const signLabel = ev.amplitude >= 0 ? `▼ +${Math.round(ev.amplitude)}m` : `▲ ${Math.round(ev.amplitude)}m`;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.8)';
        drawRoundedRectPath(ctx, bx - 29, clamp(targetY - 12, 16, VIEWPORT_HEIGHT - 36), 58, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(signLabel, bx, clamp(targetY + 2, 30, VIEWPORT_HEIGHT - 22));
        ctx.restore();
      }

      // Dark-current disturbance plumes with animated vertical flow ribbons
      if (activeTier.disturbance.type === 'output-step') {
        for (const event of activeTier.disturbance.events) {
          const duration = event.duration ?? 160;
          const drawX = event.at - scene.scrollX;
          if (drawX > VIEWPORT_WIDTH + 60 || drawX + duration < -60) continue;

          const isUp = event.amplitude < 0;
          const coreColor = isUp ? 'rgba(56, 189, 248, 0.25)' : 'rgba(248, 113, 113, 0.25)';
          ctx.fillStyle = safeLinearGradient(
            ctx,
            drawX,
            0,
            drawX + duration,
            0,
            [
              [0, 'rgba(0,0,0,0)'],
              [0.22, coreColor],
              [0.78, coreColor],
              [1, 'rgba(0,0,0,0)'],
            ],
            coreColor,
          );
          ctx.fillRect(drawX, 0, duration, VIEWPORT_HEIGHT);

          ctx.strokeStyle = isUp ? 'rgba(125, 211, 252, 0.72)' : 'rgba(252, 165, 165, 0.72)';
          ctx.lineWidth = 1.5;
          const flowShift = ((this.ambientTime * 68) % 85) * (isUp ? -1 : 1);
          for (let py = 40; py < VIEWPORT_HEIGHT; py += 85) {
            const yPos = ((py + flowShift) % VIEWPORT_HEIGHT + VIEWPORT_HEIGHT) % VIEWPORT_HEIGHT;
            const cx = drawX + duration * 0.5;
            const dir = isUp ? -1 : 1;
            ctx.beginPath();
            ctx.moveTo(cx, yPos - dir * 16);
            ctx.lineTo(cx, yPos + dir * 16);
            ctx.lineTo(cx - 6, yPos + dir * 9);
            ctx.moveTo(cx, yPos + dir * 16);
            ctx.lineTo(cx + 6, yPos + dir * 9);
            ctx.stroke();
          }
        }
      }
    }

    // Pure delay echo rings around AUV
    const plantDelay = levelConfig.model.delay ?? 0;
    if (plantDelay > 0) {
      ctx.save();
      for (let rIdx = 0; rIdx < 2; rIdx += 1) {
        const phase = (this.echoPhase + rIdx * 0.5) % 1;
        const radius = 18 + phase * (30 + plantDelay * 22);
        const alpha = (1 - phase) * 0.45;
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.arc(SHIP_X_OFFSET - 8, scene.shipY, radius, -Math.PI * 0.42, Math.PI * 0.42);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Non-minimum phase initial reverse kick warning
    const isNmpPlant =
      levelConfig.model.form === 'tf'
        ? hasNonMinimumPhaseZero(levelConfig.model.numerator)
        : levelConfig.model.zeros.some((z) => z > 0);
    if (isNmpPlant && activeTier) {
      const imminent = activeTier.reference.events.find(
        (ev) => ev.at - worldX > -40 && ev.at - worldX < 180,
      );
      if (imminent) {
        ctx.save();
        ctx.fillStyle = 'rgba(251, 146, 60, 0.94)';
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.72)';
        ctx.lineWidth = 1.6;
        const warnDir = imminent.amplitude > 0 ? -1 : 1;
        const ax = SHIP_X_OFFSET + 46;
        const ay = scene.shipY;
        ctx.beginPath();
        ctx.moveTo(ax, ay);
        ctx.lineTo(ax, ay + warnDir * 18);
        ctx.lineTo(ax - 4, ay + warnDir * 12);
        ctx.moveTo(ax, ay + warnDir * 18);
        ctx.lineTo(ax + 4, ay + warnDir * 12);
        ctx.stroke();
        ctx.font = 'bold 9px sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('反向初动', ax + 6, ay + warnDir * 14);
        ctx.restore();
      }
    }

    // =========================================================================
    // Layer 4: Trajectories & True Historical-Appearance Holographic Ghost
    // =========================================================================
    if (activeTier && scene.segments.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.68)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      scene.segments.forEach((seg, idx) => {
        const drawX = seg.x - scene.scrollX;
        const refY = clamp(computeReferenceY(activeTier.reference, seg.x), 0, VIEWPORT_HEIGHT);
        if (idx === 0) ctx.moveTo(drawX, refY);
        else ctx.lineTo(drawX, refY);
      });
      ctx.stroke();
      ctx.restore();

      if (scene.controlMode === 'AUTO' && Math.abs(scene.autoOffset) > 0.5) {
        ctx.save();
        ctx.beginPath();
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.78)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([7, 4]);
        scene.segments.forEach((seg, idx) => {
          const drawX = seg.x - scene.scrollX;
          const adjustedRef = clamp(
            computeReferenceY(activeTier.reference, seg.x) + scene.autoOffset,
            0,
            VIEWPORT_HEIGHT,
          );
          if (idx === 0) ctx.moveTo(drawX, adjustedRef);
          else ctx.lineTo(drawX, adjustedRef);
        });
        ctx.stroke();
        ctx.restore();
      }
    }

    // Personal Best Ghost Replay Trail + Historical Submersible Holographic Afterimage
    if (scene.ghostTrace && scene.ghostTrace.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.58)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 4]);
      let started = false;

      for (const sample of scene.ghostTrace) {
        const sx = sample.distance - scene.scrollX;
        if (sx < -40 || sx > VIEWPORT_WIDTH + 40) continue;
        if (!started) {
          ctx.moveTo(sx, sample.y);
          started = true;
        } else {
          ctx.lineTo(sx, sample.y);
        }
      }
      if (started) ctx.stroke();
      ctx.setLineDash([]);

      const ghostHead = sampleGhostAtDistance(scene.ghostTrace, worldX);
      if (ghostHead) {
        const ghostCanvas = this.getGhostSpriteCanvas(scene.ghostAppearance, scene.hardwareLevels);
        const ghostW = 120;
        const ghostH = 62;

        // 2 fading trailing afterimage echoes behind the main ghost
        const echoOffsets = [
          { dx: -26, alpha: 0.13 },
          { dx: -13, alpha: 0.24 },
          { dx: 0, alpha: 0.52 },
        ];

        for (const echo of echoOffsets) {
          const sampled = echo.dx === 0
            ? ghostHead
            : sampleGhostAtDistance(scene.ghostTrace, worldX + echo.dx);
          if (!sampled) continue;

          ctx.save();
          ctx.translate(SHIP_X_OFFSET + echo.dx, sampled.y);
          ctx.rotate((sampled.pitchDeg * Math.PI) / 180);
          ctx.globalAlpha = echo.alpha;

          if (ghostCanvas) {
            if (echo.dx === 0) {
              ctx.shadowColor = 'rgba(192, 132, 252, 0.8)';
              ctx.shadowBlur = 12;
            }
            ctx.drawImage(ghostCanvas, -ghostW / 2, -ghostH / 2, ghostW, ghostH);
          } else {
            // Crisp whale-back submersible silhouette fallback while WebP loads
            ctx.fillStyle = 'rgba(167, 139, 250, 0.35)';
            ctx.strokeStyle = 'rgba(216, 180, 254, 0.85)';
            ctx.lineWidth = 1.4;
            ctx.beginPath();
            ctx.moveTo(-36, -6);
            ctx.lineTo(-42, -20);
            ctx.lineTo(-26, -12);
            ctx.quadraticCurveTo(6, -16, 36, -4);
            ctx.quadraticCurveTo(42, 0, 36, 7);
            ctx.quadraticCurveTo(6, 14, -34, 8);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
          ctx.restore();
        }

        // Miniature holographic PB badge above ghost
        ctx.save();
        ctx.font = 'bold 9px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(216, 180, 254, 0.86)';
        ctx.fillText('PB 残影', SHIP_X_OFFSET, ghostHead.y - 31);
        ctx.restore();
      }
      ctx.restore();
    }

    // Real-time error-colored trail behind AUV
    if (scene.telemetry.length > 1) {
      ctx.save();
      ctx.lineWidth = 2.6;
      const startIndex = Math.max(1, scene.telemetry.length - 95);
      for (let i = startIndex; i < scene.telemetry.length; i += 1) {
        const prev = scene.telemetry[i - 1];
        const curr = scene.telemetry[i];
        const x1 = prev.distance - scene.scrollX;
        const x2 = curr.distance - scene.scrollX;
        if (x2 < 0 || x1 > SHIP_X_OFFSET + 8) continue;
        const err = Math.abs(curr.y - curr.r);
        ctx.strokeStyle =
          err < 12
            ? 'rgba(52, 211, 153, 0.88)'
            : err < 30
              ? 'rgba(251, 191, 36, 0.88)'
              : 'rgba(244, 63, 94, 0.9)';
        ctx.beginPath();
        ctx.moveTo(x1, prev.rawY ?? prev.y);
        ctx.lineTo(x2, curr.rawY ?? curr.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // =========================================================================
    // Layer 5: Volumetric Bow Searchlight, Wake & ±8px Collision Shield Bracket
    // =========================================================================
    ctx.save();
    // Volumetric searchlight cone sweeping with submersible pitch
    ctx.save();
    ctx.translate(SHIP_X_OFFSET + 38, scene.shipY);
    ctx.rotate((this.smoothedPitchDeg * Math.PI) / 180);
    const beamLen = 210;
    const beamSpread = 58;
    ctx.fillStyle = safeLinearGradient(
      ctx,
      0,
      0,
      beamLen,
      0,
      [
        [0, `rgba(254, 249, 195, ${wallStyle.searchlightAlpha.toFixed(2)})`],
        [0.45, `rgba(125, 211, 252, ${(wallStyle.searchlightAlpha * 0.45).toFixed(2)})`],
        [1, 'rgba(125, 211, 252, 0)'],
      ],
      'rgba(0,0,0,0)',
    );
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(beamLen, -beamSpread);
    ctx.lineTo(beamLen, beamSpread);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle ±8px collision shield bracket (clearly shows exact hitbox when near wall)
    ctx.strokeStyle = nearWall ? 'rgba(239, 68, 68, 0.88)' : 'rgba(56, 189, 248, 0.28)';
    ctx.lineWidth = nearWall ? 1.6 : 1;
    drawRoundedRectPath(ctx, SHIP_X_OFFSET - 24, scene.shipY - 8, 48, 16, 8);
    ctx.stroke();

    // Thrust wake stream proportional to |u|
    const thrustStrength = clamp(Math.abs(scene.shipU) / 2.5, 0.18, 1.35);
    const wakeLen = 24 + thrustStrength * 40;
    const wakeHeadColor = scene.actuatorSaturated ? 'rgba(251, 146, 60, 0.8)' : 'rgba(56, 189, 248, 0.62)';
    ctx.fillStyle = safeLinearGradient(
      ctx,
      SHIP_X_OFFSET - 36,
      scene.shipY,
      SHIP_X_OFFSET - 36 - wakeLen,
      scene.shipY,
      [
        [0, wakeHeadColor],
        [1, 'rgba(56, 189, 248, 0)'],
      ],
      wakeHeadColor,
    );
    ctx.beginPath();
    ctx.moveTo(SHIP_X_OFFSET - 36, scene.shipY - 4.5 * thrustStrength);
    ctx.lineTo(SHIP_X_OFFSET - 36 - wakeLen, scene.shipY);
    ctx.lineTo(SHIP_X_OFFSET - 36, scene.shipY + 4.5 * thrustStrength);
    ctx.closePath();
    ctx.fill();

    if (scene.actuatorSaturated && scene.gameState === 'RUNNING') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.88)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(SHIP_X_OFFSET - 34, scene.shipY, 15, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // =========================================================================
    // Layer 6: Deep-Sea Docking Stargate, Particles & Cinematic Depth Vignette
    // =========================================================================
    const finishDistance = activeTier?.distance ?? scene.maxDistance;
    const finishX = finishDistance - scene.scrollX;
    if (finishX > -100 && finishX < visibleWorldWidth + 140) {
      ctx.save();
      const gateGrad = safeLinearGradient(
        ctx,
        finishX - 18,
        0,
        finishX + 18,
        0,
        [
          [0, 'rgba(52, 211, 153, 0)'],
          [0.5, 'rgba(52, 211, 153, 0.42)'],
          [1, 'rgba(52, 211, 153, 0)'],
        ],
        'rgba(52, 211, 153, 0.25)',
      );
      ctx.fillStyle = gateGrad;
      ctx.fillRect(finishX - 18, 0, 36, VIEWPORT_HEIGHT);

      // Metallic gantry pillars
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.6;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(finishX, 16);
      ctx.lineTo(finishX, VIEWPORT_HEIGHT - 16);
      ctx.stroke();
      ctx.setLineDash([]);

      // Optional polar deep-sea beacon landmark next to finish gate
      const beaconImg = getLoadedOdysseyImage('/assets/control-odyssey/props/polar-beacon.webp');
      if (beaconImg) {
        ctx.globalAlpha = 0.88;
        ctx.drawImage(beaconImg, finishX + 6, VIEWPORT_HEIGHT - 96, 76, 76);
        ctx.globalAlpha = 1;
      }

      ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
      ctx.strokeStyle = '#6ee7b7';
      ctx.lineWidth = 1.2;
      drawRoundedRectPath(ctx, finishX - 36, 14, 72, 22, 11);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('深海对接门', finishX, 29);
      ctx.restore();
    }

    // Active bubbles, hydrothermal smoke & impact/victory particles
    if (this.particles.length > 0) {
      ctx.save();
      for (const p of this.particles) {
        const ratio = clamp(p.life / p.maxLife, 0, 1);
        ctx.globalAlpha = p.kind === 'smoke' ? ratio * 0.45 : ratio;
        if (p.kind === 'bubble') {
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 0.9;
          ctx.fillStyle = 'rgba(224, 242, 254, 0.22)';
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    // Subtle cinematic deep-sea depth vignette around viewport perimeter
    ctx.save();
    ctx.fillStyle = safeRadialGradient(
      ctx,
      visibleWorldWidth * 0.5,
      VIEWPORT_HEIGHT * 0.5,
      visibleWorldHeight * 0.42,
      visibleWorldWidth * 0.5,
      VIEWPORT_HEIGHT * 0.5,
      visibleWorldWidth * 0.64,
      [
        [0, 'rgba(2, 6, 23, 0)'],
        [1, 'rgba(2, 6, 23, 0.36)'],
      ],
      'rgba(0,0,0,0)',
    );
    ctx.fillRect(0, worldTop, visibleWorldWidth, visibleWorldHeight);
    ctx.restore();

    ctx.restore();

    return {
      shipY: scene.shipY,
      pitchDeg: this.smoothedPitchDeg,
      scaleX: safeScale,
      scaleY: safeScale,
      offsetX: 0,
      offsetY: offsetYLogical,
      nearWall,
    };
  }
}
