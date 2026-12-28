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
  type TelemetryPoint,
} from '@/features/control-odyssey/domain/public-api';
import type { GameState, GhostTraceSample } from '@/resources/interactive-learning/control-odyssey/store/game-store';

export interface RendererParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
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
}

export interface RenderedShipPose {
  shipY: number;
  pitchDeg: number;
  scaleX: number;
  scaleY: number;
  nearWall: boolean;
}

interface AmbientDust {
  x: number;
  y: number;
  depthFactor: number;
  radius: number;
  alpha: number;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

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
  // For ascending polynomial c0 + c1*s + ..., RHP zero exists if c0 and c1 have opposite signs (e.g., [1, -tau_z])
  for (let i = 0; i < numerator.length - 1; i += 1) {
    if (numerator[i] * numerator[i + 1] < 0) return true;
  }
  return false;
}

export class GameRenderer {
  private readonly dust: AmbientDust[];
  private particles: RendererParticle[] = [];
  private smoothedPitchDeg = 0;
  private shakeRemainingMs = 0;
  private impactSlowMoRemainingMs = 0;
  private echoPhase = 0;
  private lastTerminalTriggered: GameState | null = null;
  private canvasLogicalWidth = VIEWPORT_WIDTH;
  private canvasLogicalHeight = VIEWPORT_HEIGHT;

  constructor() {
    this.dust = Array.from({ length: 44 }, (_, index) => {
      const seed = (index + 1) * 9301 + 49297;
      const r1 = ((seed % 233280) / 233280);
      const r2 = (((seed * 7) % 233280) / 233280);
      return {
        x: r1 * VIEWPORT_WIDTH,
        y: r2 * VIEWPORT_HEIGHT,
        depthFactor: 0.4 + (index % 4) * 0.25,
        radius: 0.9 + (index % 3) * 0.65,
        alpha: 0.14 + (index % 5) * 0.06,
      };
    });
  }

  resetEffects() {
    this.particles = [];
    this.smoothedPitchDeg = 0;
    this.shakeRemainingMs = 0;
    this.impactSlowMoRemainingMs = 0;
    this.echoPhase = 0;
    this.lastTerminalTriggered = null;
  }

  syncCanvasSize(canvas: HTMLCanvasElement, containerWidth?: number, containerHeight?: number) {
    const dpr = typeof window !== 'undefined' ? Math.min(window.devicePixelRatio || 1, 2.5) : 1;
    const rawW = containerWidth && containerWidth > 0 ? containerWidth : canvas.clientWidth || VIEWPORT_WIDTH;
    const rawH = containerHeight && containerHeight > 0 ? containerHeight : canvas.clientHeight || VIEWPORT_HEIGHT;

    // Maintain 2:1 logical aspect ratio inside available container
    let logicalW = rawW;
    let logicalH = rawW / 2;
    if (rawH > 0 && logicalH > rawH) {
      logicalH = rawH;
      logicalW = rawH * 2;
    }
    logicalW = Math.max(240, Math.round(logicalW));
    logicalH = Math.max(120, Math.round(logicalH));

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

  triggerCollisionEffects(shipY: number, accentColor: string) {
    this.shakeRemainingMs = 180;
    this.impactSlowMoRemainingMs = 250;
    this.particles = Array.from({ length: 34 }, (_, idx) => {
      const angle = (idx / 34) * Math.PI * 2 + (idx % 3) * 0.15;
      const speed = 70 + (idx % 7) * 38;
      return {
        x: SHIP_X_OFFSET,
        y: shipY,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 0.65 + (idx % 4) * 0.12,
        maxLife: 0.9,
        size: 1.6 + (idx % 3) * 0.9,
        color: idx % 2 === 0 ? '#f97316' : idx % 3 === 0 ? '#ef4444' : accentColor,
      };
    });
  }

  triggerVictoryConfetti(shipY: number, accentColor: string, glowColor: string) {
    this.particles = Array.from({ length: 46 }, (_, idx) => {
      const spread = -Math.PI * 0.7 + (idx / 46) * Math.PI * 1.4;
      const speed = 90 + (idx % 6) * 42;
      return {
        x: SHIP_X_OFFSET + 16,
        y: shipY,
        vx: Math.cos(spread) * speed,
        vy: Math.sin(spread) * speed - 40,
        life: 1.3 + (idx % 5) * 0.18,
        maxLife: 1.9,
        size: 2.2 + (idx % 3) * 1.1,
        color: idx % 3 === 0 ? '#34d399' : idx % 2 === 0 ? glowColor : accentColor,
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

  render(
    ctx: CanvasRenderingContext2D,
    canvas: HTMLCanvasElement,
    scene: GameRendererScene,
    frameElapsedMs: number,
  ): RenderedShipPose {
    const dtSec = clamp(frameElapsedMs / 1000, 0, 0.08);
    if (scene.gameState === 'GAME_OVER' && this.lastTerminalTriggered !== 'GAME_OVER') {
      this.lastTerminalTriggered = 'GAME_OVER';
      const sector = getSectorForLevel(scene.levelId);
      this.triggerCollisionEffects(scene.shipY, sector.palette.accent);
    } else if (scene.gameState === 'VICTORY' && this.lastTerminalTriggered !== 'VICTORY') {
      this.lastTerminalTriggered = 'VICTORY';
      const sector = getSectorForLevel(scene.levelId);
      this.triggerVictoryConfetti(scene.shipY, sector.palette.accent, sector.palette.glow);
    } else if (scene.gameState === 'IDLE' || scene.gameState === 'RUNNING') {
      this.lastTerminalTriggered = null;
    }

    if (this.shakeRemainingMs > 0) {
      this.shakeRemainingMs = Math.max(0, this.shakeRemainingMs - frameElapsedMs);
    }
    if (this.impactSlowMoRemainingMs > 0) {
      this.impactSlowMoRemainingMs = Math.max(0, this.impactSlowMoRemainingMs - frameElapsedMs);
    }
    const particleTimeScale = this.impactSlowMoRemainingMs > 0 ? 0.25 : 1;
    if (this.particles.length > 0) {
      const nextParticles: RendererParticle[] = [];
      for (const p of this.particles) {
        const nextLife = p.life - dtSec * particleTimeScale;
        if (nextLife <= 0) continue;
        p.x += p.vx * dtSec * particleTimeScale;
        p.y += p.vy * dtSec * particleTimeScale;
        p.vy += 65 * dtSec * particleTimeScale;
        p.life = nextLife;
        nextParticles.push(p);
      }
      this.particles = nextParticles;
    }

    if (scene.gameState === 'RUNNING') {
      this.echoPhase = (this.echoPhase + dtSec * 1.4) % 1;
    }

    const targetPitchDeg = clamp((Math.atan2(scene.shipV, 220) * 180) / Math.PI, -18, 18);
    this.smoothedPitchDeg += (targetPitchDeg - this.smoothedPitchDeg) * (scene.gameState === 'RUNNING' ? 0.22 : 1);

    const scaleX = canvas.width / VIEWPORT_WIDTH;
    const scaleY = canvas.height / VIEWPORT_HEIGHT;

    ctx.save();
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);

    // L6 Screen Shake
    if (this.shakeRemainingMs > 0) {
      const mag = (this.shakeRemainingMs / 180) * 6;
      const shakeX = Math.sin(this.shakeRemainingMs * 0.45) * mag;
      const shakeY = Math.cos(this.shakeRemainingMs * 0.62) * mag;
      ctx.translate(shakeX, shakeY);
    }

    const sector = getSectorForLevel(scene.levelId);
    const levelConfig = getLevelConfigById(scene.levelId);
    const palette = sector.palette;
    const worldX = scene.scrollX + SHIP_X_OFFSET;

    // =========================================================================
    // Layer 1: Sea Sector Parallax (Deep Ocean Gradient, Caustics, 500m Grid)
    // =========================================================================
    ctx.fillStyle = safeLinearGradient(
      ctx,
      0,
      0,
      0,
      VIEWPORT_HEIGHT,
      [
        [0, palette.shallow],
        [0.45, palette.mid],
        [1, palette.deep],
      ],
      palette.deep,
    );
    ctx.fillRect(0, 0, VIEWPORT_WIDTH, VIEWPORT_HEIGHT);

    // Subtle caustic light shafts
    ctx.save();
    for (let i = 0; i < 4; i += 1) {
      const shaftX = ((i * 260 - scene.scrollX * 0.18) % (VIEWPORT_WIDTH + 220)) - 110;
      ctx.fillStyle = safeLinearGradient(
        ctx,
        shaftX,
        0,
        shaftX + 90,
        VIEWPORT_HEIGHT * 0.8,
        [
          [0, `${palette.glow}18`],
          [1, 'rgba(0,0,0,0)'],
        ],
        'rgba(0,0,0,0)',
      );
      ctx.beginPath();
      ctx.moveTo(shaftX, 0);
      ctx.lineTo(shaftX + 75, 0);
      ctx.lineTo(shaftX + 165, VIEWPORT_HEIGHT);
      ctx.lineTo(shaftX + 35, VIEWPORT_HEIGHT);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    // Engineering grid + 500m depth markers (0.5x parallax)
    ctx.save();
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.1)';
    ctx.lineWidth = 1;
    const gridSpacing = 100;
    const gridOffset = -(scene.scrollX * 0.5) % gridSpacing;
    for (let gx = gridOffset; gx <= VIEWPORT_WIDTH; gx += gridSpacing) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, VIEWPORT_HEIGHT);
      ctx.stroke();
    }
    for (let gy = 80; gy < VIEWPORT_HEIGHT; gy += 80) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(VIEWPORT_WIDTH, gy);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(203, 213, 225, 0.28)';
    ctx.font = '10px ui-monospace, SFMono-Regular, monospace';
    ctx.textAlign = 'left';
    const firstMark = Math.floor(scene.scrollX / 500) * 500;
    for (let m = firstMark; m <= scene.scrollX + VIEWPORT_WIDTH + 500; m += 500) {
      if (m <= 0) continue;
      const mx = m - scene.scrollX;
      if (mx < -40 || mx > VIEWPORT_WIDTH + 20) continue;
      ctx.strokeStyle = `${palette.accent}35`;
      ctx.beginPath();
      ctx.moveTo(mx, 14);
      ctx.lineTo(mx, VIEWPORT_HEIGHT - 14);
      ctx.stroke();
      ctx.fillText(`${m}m`, mx + 4, VIEWPORT_HEIGHT - 10);
    }
    ctx.restore();

    // Foreground hydrodynamic micro-dust
    ctx.save();
    for (const speck of this.dust) {
      const sx = ((speck.x - scene.scrollX * speck.depthFactor) % VIEWPORT_WIDTH + VIEWPORT_WIDTH) % VIEWPORT_WIDTH;
      ctx.fillStyle = `rgba(226, 232, 240, ${speck.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, speck.y, speck.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // =========================================================================
    // Layer 2: Smooth Trench Corridor & <18px Proximity Sonar Alert
    // =========================================================================
    const currentSeg = scene.segments.find(
      (seg) => seg.x <= worldX && seg.x + SEGMENT_WIDTH > worldX,
    );
    const clearance = currentSeg
      ? Math.min(scene.shipY - 8 - currentSeg.topY, currentSeg.bottomY - (scene.shipY + 8))
      : 999;
    const nearWall = clearance < 18 && scene.gameState === 'RUNNING';

    if (scene.segments.length > 0) {
      const segs = scene.segments;
      const firstX = segs[0].x - scene.scrollX;
      const lastX = segs[segs.length - 1].x + SEGMENT_WIDTH - scene.scrollX;

      // Exact piecewise-constant top trench wall polygon (matches collision boundaries 1:1)
      ctx.beginPath();
      ctx.moveTo(firstX, 0);
      for (const seg of segs) {
        const leftEdge = seg.x - scene.scrollX;
        const rightEdge = leftEdge + SEGMENT_WIDTH;
        ctx.lineTo(leftEdge, seg.topY);
        ctx.lineTo(rightEdge, seg.topY);
      }
      ctx.lineTo(lastX, 0);
      ctx.closePath();
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        0,
        0,
        180,
        [
          [0, '#020617'],
          [1, '#1e293b'],
        ],
        '#1e293b',
      );
      ctx.fill();

      // Exact piecewise-constant bottom trench wall polygon (matches collision boundaries 1:1)
      ctx.beginPath();
      ctx.moveTo(firstX, VIEWPORT_HEIGHT);
      for (const seg of segs) {
        const leftEdge = seg.x - scene.scrollX;
        const rightEdge = leftEdge + SEGMENT_WIDTH;
        ctx.lineTo(leftEdge, seg.bottomY);
        ctx.lineTo(rightEdge, seg.bottomY);
      }
      ctx.lineTo(lastX, VIEWPORT_HEIGHT);
      ctx.closePath();
      ctx.fillStyle = safeLinearGradient(
        ctx,
        0,
        VIEWPORT_HEIGHT - 180,
        0,
        VIEWPORT_HEIGHT,
        [
          [0, '#1e293b'],
          [1, '#020617'],
        ],
        '#1e293b',
      );
      ctx.fill();

      // Glowing inner sonar barrier edge along exact collision boundaries
      const barrierColor = nearWall ? '#ef4444' : palette.accent;
      ctx.save();
      ctx.strokeStyle = barrierColor;
      ctx.lineWidth = nearWall ? 2.6 : 1.8;
      ctx.shadowColor = barrierColor;
      ctx.shadowBlur = nearWall ? 12 : 6;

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

      // Proximity danger radial glow near AUV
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
          56,
          [
            [0, 'rgba(239, 68, 68, 0.55)'],
            [1, 'rgba(239, 68, 68, 0)'],
          ],
          'rgba(239, 68, 68, 0.28)',
        );
        ctx.beginPath();
        ctx.arc(SHIP_X_OFFSET, warnY, 56, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // =========================================================================
    // Layer 3: Control Phenomena (Step Beacons, Dark Current Plumes, Delay Echo, NMP Alert)
    // =========================================================================
    const activeTier = scene.tierConfig;
    if (activeTier) {
      // Forward step beacons within 280m ahead
      for (const ev of activeTier.reference.events) {
        const ahead = ev.at - worldX;
        if (ahead < -20 || ahead > 280) continue;
        const bx = ev.at - scene.scrollX;
        const targetY = computeReferenceY(activeTier.reference, ev.at);
        const alpha = clamp(1 - Math.abs(ahead) / 300, 0.2, 0.9);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(bx, Math.max(24, targetY - 64));
        ctx.lineTo(bx, Math.min(VIEWPORT_HEIGHT - 24, targetY + 64));
        ctx.stroke();
        ctx.setLineDash([]);

        // Step direction beacon pill
        const signLabel = ev.amplitude >= 0 ? `▼ +${Math.round(ev.amplitude)}m` : `▲ ${Math.round(ev.amplitude)}m`;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.8)';
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.75)';
        drawRoundedRectPath(ctx, bx - 28, clamp(targetY - 12, 16, VIEWPORT_HEIGHT - 36), 56, 20, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        ctx.textAlign = 'center';
        ctx.fillText(signLabel, bx, clamp(targetY + 2, 30, VIEWPORT_HEIGHT - 22));
        ctx.restore();
      }

      // Dark-current disturbance plumes
      if (activeTier.disturbance.type === 'output-step') {
        for (const event of activeTier.disturbance.events) {
          const duration = event.duration ?? 160;
          const drawX = event.at - scene.scrollX;
          if (drawX > VIEWPORT_WIDTH + 60 || drawX + duration < -60) continue;

          const isUp = event.amplitude < 0;
          const coreColor = isUp ? 'rgba(56, 189, 248, 0.24)' : 'rgba(248, 113, 113, 0.24)';
          ctx.fillStyle = safeLinearGradient(
            ctx,
            drawX,
            0,
            drawX + duration,
            0,
            [
              [0, 'rgba(0,0,0,0)'],
              [0.25, coreColor],
              [0.75, coreColor],
              [1, 'rgba(0,0,0,0)'],
            ],
            coreColor,
          );
          ctx.fillRect(drawX, 0, duration, VIEWPORT_HEIGHT);

          ctx.strokeStyle = isUp ? 'rgba(125, 211, 252, 0.65)' : 'rgba(252, 165, 165, 0.65)';
          ctx.lineWidth = 1.4;
          for (let py = 65; py < VIEWPORT_HEIGHT - 40; py += 85) {
            const cx = drawX + duration * 0.5;
            const dir = isUp ? -1 : 1;
            ctx.beginPath();
            ctx.moveTo(cx, py - dir * 16);
            ctx.lineTo(cx, py + dir * 16);
            ctx.lineTo(cx - 6, py + dir * 9);
            ctx.moveTo(cx, py + dir * 16);
            ctx.lineTo(cx + 6, py + dir * 9);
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
        const radius = 16 + phase * (28 + plantDelay * 22);
        const alpha = (1 - phase) * 0.42;
        ctx.strokeStyle = `rgba(34, 211, 238, ${alpha.toFixed(2)})`;
        ctx.lineWidth = 1.3;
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
        ctx.fillStyle = 'rgba(251, 146, 60, 0.9)';
        ctx.strokeStyle = 'rgba(251, 146, 60, 0.65)';
        ctx.lineWidth = 1.5;
        const warnDir = imminent.amplitude > 0 ? -1 : 1;
        const ax = SHIP_X_OFFSET + 38;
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
    // Layer 4: Trajectories (Reference, Offset, Ghost Replay, Error Gradient Trail)
    // =========================================================================
    if (activeTier && scene.segments.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(248, 250, 252, 0.62)';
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
        ctx.strokeStyle = 'rgba(34, 211, 238, 0.72)';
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

    // Personal Best Ghost Replay Trail + Silhouette
    if (scene.ghostTrace && scene.ghostTrace.length > 1) {
      ctx.save();
      ctx.beginPath();
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([3, 4]);
      let started = false;
      let ghostYAtShip: number | null = null;
      let bestDistDiff = Infinity;

      for (const sample of scene.ghostTrace) {
        const sx = sample.distance - scene.scrollX;
        const diff = Math.abs(sample.distance - worldX);
        if (diff < bestDistDiff) {
          bestDistDiff = diff;
          ghostYAtShip = sample.y;
        }
        if (sx < -40 || sx > VIEWPORT_WIDTH + 40) continue;
        if (!started) {
          ctx.moveTo(sx, sample.y);
          started = true;
        } else {
          ctx.lineTo(sx, sample.y);
        }
      }
      if (started) ctx.stroke();

      if (ghostYAtShip !== null && bestDistDiff < 60) {
        ctx.setLineDash([]);
        ctx.fillStyle = 'rgba(192, 132, 252, 0.28)';
        ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(SHIP_X_OFFSET, ghostYAtShip, 18, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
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
            ? 'rgba(52, 211, 153, 0.85)'
            : err < 30
              ? 'rgba(251, 191, 36, 0.85)'
              : 'rgba(244, 63, 94, 0.88)';
        ctx.beginPath();
        ctx.moveTo(x1, prev.rawY ?? prev.y);
        ctx.lineTo(x2, curr.rawY ?? curr.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    // =========================================================================
    // Layer 5: Dynamic AUV Support (Wake, ±8px Shield Envelope, Cavitation Alert)
    // =========================================================================
    // ±8px collision boundary shield bracket
    ctx.save();
    ctx.strokeStyle = nearWall ? 'rgba(239, 68, 68, 0.75)' : 'rgba(56, 189, 248, 0.45)';
    ctx.lineWidth = 1.2;
    drawRoundedRectPath(ctx, SHIP_X_OFFSET - 24, scene.shipY - 8, 48, 16, 8);
    ctx.stroke();

    // Thrust wake stream proportional to |u|
    const thrustStrength = clamp(Math.abs(scene.shipU) / 2.5, 0.15, 1.3);
    const wakeLen = 20 + thrustStrength * 34;
    const wakeHeadColor = scene.actuatorSaturated ? 'rgba(251, 146, 60, 0.75)' : 'rgba(56, 189, 248, 0.6)';
    ctx.fillStyle = safeLinearGradient(
      ctx,
      SHIP_X_OFFSET - 22,
      scene.shipY,
      SHIP_X_OFFSET - 22 - wakeLen,
      scene.shipY,
      [
        [0, wakeHeadColor],
        [1, 'rgba(56, 189, 248, 0)'],
      ],
      wakeHeadColor,
    );
    ctx.beginPath();
    ctx.moveTo(SHIP_X_OFFSET - 22, scene.shipY - 4 * thrustStrength);
    ctx.lineTo(SHIP_X_OFFSET - 22 - wakeLen, scene.shipY);
    ctx.lineTo(SHIP_X_OFFSET - 22, scene.shipY + 4 * thrustStrength);
    ctx.closePath();
    ctx.fill();

    // Actuator cavitation warning aura
    if (scene.actuatorSaturated && scene.gameState === 'RUNNING') {
      ctx.strokeStyle = 'rgba(251, 146, 60, 0.85)';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(SHIP_X_OFFSET - 20, scene.shipY, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // =========================================================================
    // Layer 6: Deep-Sea Docking Stargate & Impact/Victory Particles
    // =========================================================================
    const finishDistance = activeTier?.distance ?? scene.maxDistance;
    const finishX = finishDistance - scene.scrollX;
    if (finishX > -80 && finishX < VIEWPORT_WIDTH + 120) {
      ctx.save();
      ctx.fillStyle = safeLinearGradient(
        ctx,
        finishX - 10,
        0,
        finishX + 18,
        0,
        [
          [0, 'rgba(16, 185, 129, 0)'],
          [0.5, 'rgba(52, 211, 153, 0.45)'],
          [1, 'rgba(16, 185, 129, 0)'],
        ],
        'rgba(52, 211, 153, 0.25)',
      );
      ctx.fillRect(finishX - 10, 0, 28, VIEWPORT_HEIGHT);

      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#34d399';
      ctx.shadowBlur = 14;
      ctx.beginPath();
      ctx.moveTo(finishX, 18);
      ctx.lineTo(finishX, VIEWPORT_HEIGHT - 18);
      ctx.stroke();

      const remainingM = Math.max(0, Math.round(finishDistance - worldX));
      if (remainingM <= 300) {
        ctx.shadowBlur = 0;
        ctx.fillStyle = 'rgba(6, 78, 59, 0.88)';
        ctx.strokeStyle = '#6ee7b7';
        ctx.lineWidth = 1;
        drawRoundedRectPath(ctx, finishX - 36, 16, 72, 22, 6);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ecfdf5';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`对接 ${remainingM}m`, finishX, 31);
      }
      ctx.restore();
    }

    // Impact sparks / victory confetti
    if (this.particles.length > 0) {
      ctx.save();
      for (const p of this.particles) {
        ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore();

    return {
      shipY: scene.shipY,
      pitchDeg: this.smoothedPitchDeg,
      scaleX: this.canvasLogicalWidth / VIEWPORT_WIDTH,
      scaleY: this.canvasLogicalHeight / VIEWPORT_HEIGHT,
      nearWall,
    };
  }
}
