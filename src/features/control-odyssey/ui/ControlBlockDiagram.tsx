'use client';

import React, { useId } from 'react';
import type { BaseControllerId, CompensatorKind } from '@/lib/control-engine/odyssey-types';
import { cn } from '@/lib/utils';

interface ControlBlockDiagramProps {
  controlMode: 'MANUAL' | 'AUTO';
  controllerId: BaseControllerId;
  compensatorKind: CompensatorKind;
  enableSpeedFeedback: boolean;
  enableFeedforward: boolean;
  enableSmithPredictor: boolean;
  enableTwoDof: boolean;
  hasDisturbance: boolean;
  hasDelay?: boolean;
}

const SLIM_ARROW_PATH = 'M1 1.35 C4.75 2.7 9.65 4.25 16.2 6 C9.65 7.75 4.75 9.3 1 10.65 Z';
const ARROW_MARKER_WIDTH = 9.14;
const ARROW_MARKER_HEIGHT = Number((ARROW_MARKER_WIDTH * (12 / 17)).toFixed(2));

export const ControlBlockDiagram: React.FC<ControlBlockDiagramProps> = ({
  controlMode,
  controllerId,
  compensatorKind,
  enableSpeedFeedback,
  enableFeedforward,
  enableSmithPredictor,
  enableTwoDof,
  hasDisturbance,
  hasDelay = false,
}) => {
  const uid = useId().replace(/:/g, '');
  const activeMarkerId = `${uid}-odyssey-active-arrow`;
  const mutedMarkerId = `${uid}-odyssey-muted-arrow`;

  const isAuto = controlMode === 'AUTO';
  const hasI = isAuto && (controllerId === 'PI' || controllerId === 'PID');
  const hasD = isAuto && (controllerId === 'PD' || controllerId === 'PID');
  const compActive = isAuto && compensatorKind !== 'none';
  const ffActive = isAuto && enableFeedforward;
  const vfbActive = isAuto && enableSpeedFeedback;
  const smithActive = isAuto && enableSmithPredictor;
  const twoDofActive = isAuto && enableTwoDof;

  const markerActive = `url(#${activeMarkerId})`;
  const markerMuted = `url(#${mutedMarkerId})`;

  const lineActive = 'stroke-cyan-500 dark:stroke-cyan-300';
  const lineMuted = 'stroke-border';
  const blockActive = 'fill-primary/10 stroke-primary';
  const blockAuxActive = 'fill-amber-500/15 stroke-amber-500 dark:stroke-amber-300';
  const blockMuted = 'fill-muted/50 stroke-border';
  const textActive = 'fill-foreground font-medium';
  const textAuxActive = 'fill-amber-700 dark:fill-amber-200 font-medium';
  const textMuted = 'fill-muted-foreground';

  const compLabel =
    compensatorKind === 'lead'
      ? '超前 Lead'
      : compensatorKind === 'lag'
        ? '滞后 Lag'
        : compensatorKind === 'lead_lag'
          ? '滞后-超前'
          : '串联校正';

  return (
    <div className="rounded-xl border border-border bg-card/60 p-2">
      <svg viewBox="0 -26 920 278" className="w-full h-[230px] sm:h-[250px]" role="img" aria-label="深海潜航器闭环控制系统方框图">
        <defs>
          <marker
            id={activeMarkerId}
            markerUnits="userSpaceOnUse"
            orient="auto"
            viewBox="0 0 17 12"
            refX={1}
            refY={6}
            markerWidth={ARROW_MARKER_WIDTH}
            markerHeight={ARROW_MARKER_HEIGHT}
          >
            <path d={SLIM_ARROW_PATH} fill="#06b6d4" />
          </marker>
          <marker
            id={mutedMarkerId}
            markerUnits="userSpaceOnUse"
            orient="auto"
            viewBox="0 0 17 12"
            refX={1}
            refY={6}
            markerWidth={ARROW_MARKER_WIDTH}
            markerHeight={ARROW_MARKER_HEIGHT}
          >
            <path d={SLIM_ARROW_PATH} fill="#64748b" />
          </marker>
        </defs>

        <rect x="6" y="-22" width="908" height="270" rx="12" className="fill-background/80 stroke-border" />

        {/* Terminal signals */}
        <text x="16" y="106" className="fill-foreground text-[13px] font-mono">R(t)</text>
        <text x="876" y="106" className="fill-foreground text-[13px] font-mono">Y(t)</text>
        <text
          x="742"
          y="12"
          textAnchor="middle"
          className={cn('text-[12px] font-mono', hasDisturbance ? textAuxActive : textMuted)}
        >
          D(t) 暗流
        </text>

        {/* 2-DOF Pre-filter */}
        <rect
          x="58"
          y="85"
          width="84"
          height="32"
          rx="7"
          className={cn('stroke-[1.6]', twoDofActive ? blockAuxActive : blockMuted)}
        />
        <text x="100" y="105" textAnchor="middle" className={cn('text-[11px]', twoDofActive ? textAuxActive : textMuted)}>
          2-DOF 滤波
        </text>

        {/* Error summing junction */}
        <circle cx="174" cy="101" r="14" className="fill-card stroke-primary stroke-[1.6]" />
        <text x="174" y="105" textAnchor="middle" className="fill-foreground text-[13px]">Σ</text>
        <text x="160" y="124" className="fill-muted-foreground text-[12px]">-</text>

        {/* PID Parallel Block (BEFORE series compensator — matches Rust pid_out -> compensator.apply) */}
        <rect
          x="204"
          y="36"
          width="110"
          height="104"
          rx="10"
          className={cn('stroke-[1.6]', isAuto ? blockActive : blockMuted)}
        />
        <text x="259" y="29" textAnchor="middle" className="fill-muted-foreground text-[11px]">主控制器</text>
        <rect x="216" y="45" width="86" height="24" rx="6" className={cn('stroke-[1.4]', isAuto ? blockAuxActive : blockMuted)} />
        <text x="259" y="61" textAnchor="middle" className={cn('text-[12px]', isAuto ? textAuxActive : textMuted)}>P</text>
        <rect x="216" y="74" width="86" height="24" rx="6" className={cn('stroke-[1.4]', hasI ? blockAuxActive : blockMuted)} />
        <text x="259" y="90" textAnchor="middle" className={cn('text-[12px]', hasI ? textAuxActive : textMuted)}>I</text>
        <rect x="216" y="103" width="86" height="24" rx="6" className={cn('stroke-[1.4]', hasD ? blockAuxActive : blockMuted)} />
        <text x="259" y="119" textAnchor="middle" className={cn('text-[12px]', hasD ? textAuxActive : textMuted)}>D</text>

        {/* Series Compensator (Lead/Lag/Lead-Lag) AFTER PID */}
        <rect
          x="334"
          y="85"
          width="96"
          height="32"
          rx="7"
          className={cn('stroke-[1.6]', compActive ? blockAuxActive : blockMuted)}
        />
        <text x="382" y="105" textAnchor="middle" className={cn('text-[11px]', compActive ? textAuxActive : textMuted)}>
          {compLabel}
        </text>

        {/* Manual Branch */}
        <rect
          x="322"
          y="148"
          width="100"
          height="24"
          rx="6"
          className={cn('stroke-[1.6]', !isAuto ? blockAuxActive : blockMuted)}
        />
        <text x="372" y="164" textAnchor="middle" className={cn('text-[11px]', !isAuto ? textAuxActive : textMuted)}>
          手动舵控
        </text>

        {/* Feedforward F(s) */}
        <rect
          x="314"
          y="-14"
          width="116"
          height="26"
          rx="7"
          className={cn('stroke-[1.6]', ffActive ? blockAuxActive : blockMuted)}
        />
        <text x="372" y="3" textAnchor="middle" className={cn('text-[11px]', ffActive ? textAuxActive : textMuted)}>
          前馈补偿 F(s)
        </text>

        {/* Control Summing Junction Σ_u */}
        <circle cx="468" cy="101" r="14" className="fill-card stroke-primary stroke-[1.6]" />
        <text x="468" y="105" textAnchor="middle" className="fill-foreground text-[13px]">Σ</text>
        <text x="478" y="122" className="fill-muted-foreground text-[12px]">-</text>

        {/* Actuator Limiter */}
        <rect x="498" y="83" width="54" height="36" rx="7" className={cn('stroke-[1.6]', blockActive)} />
        <text x="525" y="105" textAnchor="middle" className={cn('text-[11px]', textActive)}>执行器</text>

        {/* Pure Delay e^(-Ls) after Actuator */}
        <rect
          x="568"
          y="85"
          width="52"
          height="32"
          rx="7"
          className={cn('stroke-[1.5]', hasDelay ? blockAuxActive : blockMuted)}
        />
        <text x="594" y="105" textAnchor="middle" className={cn('text-[10px] font-mono', hasDelay ? textAuxActive : textMuted)}>
          e^(-Ls)
        </text>

        {/* Plant G(s) */}
        <rect x="634" y="75" width="76" height="52" rx="9" className={cn('stroke-[1.8]', blockActive)} />
        <text x="672" y="105" textAnchor="middle" className={cn('text-[12px]', textActive)}>对象 G(s)</text>

        {/* Smith Predictor Branch */}
        <rect
          x="576"
          y="15"
          width="108"
          height="26"
          rx="7"
          className={cn('stroke-[1.6]', smithActive ? blockAuxActive : blockMuted)}
        />
        <text x="630" y="32" textAnchor="middle" className={cn('text-[11px]', smithActive ? textAuxActive : textMuted)}>
          Smith 预估器
        </text>

        {/* Disturbance Filter & Summing Junction (after G(s)) */}
        <rect
          x="704"
          y="22"
          width="82"
          height="24"
          rx="6"
          className={cn('stroke-[1.4]', hasDisturbance ? blockAuxActive : blockMuted)}
        />
        <text x="745" y="38" textAnchor="middle" className={cn('text-[10px]', hasDisturbance ? textAuxActive : textMuted)}>
          1/(Ts+1)
        </text>
        <circle cx="745" cy="101" r="13" className="fill-card stroke-primary stroke-[1.6]" />
        <text x="745" y="105" textAnchor="middle" className="fill-foreground text-[13px]">Σ</text>

        {/* Sensor Observation Block */}
        <rect x="780" y="83" width="66" height="36" rx="7" className={cn('stroke-[1.6]', blockActive)} />
        <text x="813" y="105" textAnchor="middle" className={cn('text-[11px]', textActive)}>传感器</text>

        {/* Speed Feedback (tapped BEFORE D(t) at x=720, returning to control summing Σ_u at x=468!) */}
        <rect
          x="554"
          y="184"
          width="126"
          height="26"
          rx="7"
          className={cn('stroke-[1.6]', vfbActive ? blockAuxActive : blockMuted)}
        />
        <text x="617" y="201" textAnchor="middle" className={cn('text-[11px]', vfbActive ? textAuxActive : textMuted)}>
          测速反馈 Kvfb/(τs+1)
        </text>

        {/* Main forward lines: Σ_e -> PID -> Compensator -> Σ_u -> Actuator -> e^(-Ls) -> G(s) -> Σ_d -> Sensor */}
        <line x1="42" y1="101" x2="58" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="142" y1="101" x2="160" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="188" y1="101" x2="204" y2="101" className={isAuto ? lineActive : lineMuted} markerEnd={isAuto ? markerActive : markerMuted} />
        <line x1="314" y1="101" x2="334" y2="101" className={isAuto ? lineActive : lineMuted} markerEnd={isAuto ? markerActive : markerMuted} />
        <line x1="430" y1="101" x2="454" y2="101" className={isAuto ? lineActive : lineMuted} markerEnd={isAuto ? markerActive : markerMuted} />
        <line x1="482" y1="101" x2="498" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="552" y1="101" x2="568" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="620" y1="101" x2="634" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="710" y1="101" x2="732" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="758" y1="101" x2="780" y2="101" className={lineActive} markerEnd={markerActive} />
        <line x1="846" y1="101" x2="870" y2="101" className={lineActive} markerEnd={markerActive} />

        {/* Feedforward from raw R(t) before 2-DOF directly into Σ_u */}
        <path
          d="M 48 101 L 48 -1 L 314 -1"
          fill="none"
          className={ffActive ? lineActive : lineMuted}
          markerEnd={ffActive ? markerActive : markerMuted}
        />
        <path
          d="M 430 -1 L 468 -1 L 468 87"
          fill="none"
          className={ffActive ? lineActive : lineMuted}
          markerEnd={ffActive ? markerActive : markerMuted}
        />

        {/* Manual bypass path into Σ_u */}
        <path
          d="M 294 160 L 322 160"
          fill="none"
          className={!isAuto ? lineActive : lineMuted}
          markerEnd={!isAuto ? markerActive : markerMuted}
        />
        <path
          d="M 422 160 L 468 160 L 468 115"
          fill="none"
          className={!isAuto ? lineActive : lineMuted}
          markerEnd={!isAuto ? markerActive : markerMuted}
        />

        {/* Smith Predictor inner loop: tapped from u after actuator (x=560), fed back to error Σ (x=174) */}
        <path
          d="M 560 101 L 560 28 L 576 28"
          fill="none"
          className={smithActive ? lineActive : lineMuted}
          markerEnd={smithActive ? markerActive : markerMuted}
        />
        <path
          d="M 576 28 L 174 28 L 174 87"
          fill="none"
          className={smithActive ? lineActive : lineMuted}
          markerEnd={smithActive ? markerActive : markerMuted}
        />

        {/* Disturbance path */}
        <path
          d="M 745 15 L 745 22"
          fill="none"
          className={hasDisturbance ? lineActive : lineMuted}
          markerEnd={hasDisturbance ? markerActive : markerMuted}
        />
        <path
          d="M 745 46 L 745 88"
          fill="none"
          className={hasDisturbance ? lineActive : lineMuted}
          markerEnd={hasDisturbance ? markerActive : markerMuted}
        />

        {/* Speed feedback path: tapped BEFORE D(t) at x=720, goes into control summing Σ_u at x=468 */}
        <path
          d="M 720 101 L 720 197 L 680 197"
          fill="none"
          className={vfbActive ? lineActive : lineMuted}
          markerEnd={vfbActive ? markerActive : markerMuted}
        />
        <path
          d="M 554 197 L 468 197 L 468 115"
          fill="none"
          className={vfbActive ? lineActive : lineMuted}
          markerEnd={vfbActive ? markerActive : markerMuted}
        />

        {/* Outer unity sensor feedback to error summing Σ */}
        <path
          d="M 858 101 L 858 232 L 174 232 L 174 115"
          fill="none"
          className={isAuto ? lineActive : lineMuted}
          markerEnd={isAuto ? markerActive : markerMuted}
        />
      </svg>
    </div>
  );
};
