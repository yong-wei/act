'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';
import type {
  BaseControllerId,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
} from '@/lib/control-engine/odyssey-types';
import {
  SUBMERSIBLE_MODULE_SPRITES,
  getCompensatorCanardSprite,
  resolveNormalizedHardwareLevels,
  resolveSubmersibleEvolution,
} from './odyssey-art-manifest';

export interface AuvAvatarProps {
  controlMode: 'MANUAL' | 'AUTO';
  controllerId: BaseControllerId;
  compensatorKind?: CompensatorKind;
  enableFeedforward?: boolean;
  enableSpeedFeedback?: boolean;
  enableSmithPredictor?: boolean;
  enableTwoDof?: boolean;
  hardwareLevels?: Partial<ControlHardwareLevels>;
  /** Legacy compatibility prop used by older callers/sandbox. */
  controllerLevels?: Partial<Record<ControllerId, number>>;
  actuatorSaturated?: boolean;
  animate?: boolean;
  showHull?: boolean;
  showWings?: boolean;
  showPanels?: boolean;
  showEngines?: boolean;
  showThrusters?: boolean;
  showStageBadge?: boolean;
  className?: string;
}

export const AuvAvatar: React.FC<AuvAvatarProps> = ({
  controlMode,
  controllerId,
  compensatorKind = 'none',
  enableFeedforward = false,
  enableSpeedFeedback = false,
  enableSmithPredictor = false,
  enableTwoDof = false,
  hardwareLevels,
  controllerLevels,
  actuatorSaturated = false,
  animate = false,
  showHull = true,
  showWings = true,
  showPanels = true,
  showEngines = true,
  showThrusters = true,
  showStageBadge = false,
  className,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');

  const isAuto = controlMode === 'AUTO';
  const hasI = isAuto && (controllerId === 'PI' || controllerId === 'PID');
  const hasD = isAuto && (controllerId === 'PD' || controllerId === 'PID');
  const hasCompensator = isAuto && compensatorKind !== 'none';
  const hasFF = isAuto && enableFeedforward;
  const hasVFB = isAuto && enableSpeedFeedback;
  const hasSmith = isAuto && enableSmithPredictor;
  const hasTwoDof = isAuto && enableTwoDof;

  const hw = resolveNormalizedHardwareLevels(hardwareLevels, controllerLevels);
  const evolution = resolveSubmersibleEvolution(hw);
  const canardSprite = hasCompensator ? getCompensatorCanardSprite(compensatorKind) : null;

  const showUpgradedPumpjetOverlay = showEngines && hw.actuator >= 4 && evolution.stage <= 3;
  const showUpgradedArmOverlay = showPanels && hw.avionics >= 4 && evolution.stage <= 2;

  const wakeGradId = `${uid}-auv-wake`;
  const ffGradId = `${uid}-auv-ff`;
  const smithGradId = `${uid}-auv-smith`;
  const lampGradId = `${uid}-auv-lamp`;
  const glowFilterId = `${uid}-auv-glow`;

  const activeSlots = hw.avionics >= 4 ? 3 : hw.avionics >= 2 ? 2 : 1;

  return (
    <div
      data-evo-stage={evolution.stage}
      className={cn(
        'group/auv relative h-[62px] w-[120px] select-none pointer-events-none',
        className,
      )}
    >
      {/* Layer 1: Back dynamic hydrodynamic VFX (wake, searchlight, FF cone, Smith ring) */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 240 120"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={wakeGradId} x1="100%" y1="50%" x2="0%" y2="50%">
            <stop
              offset="0%"
              stopColor={actuatorSaturated ? '#fb923c' : hasI ? '#22d3ee' : '#38bdf8'}
              stopOpacity="0.92"
            />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={ffGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#c084fc" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={smithGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <linearGradient id={lampGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#fef08a" stopOpacity="0.34" />
            <stop offset="100%" stopColor="#7dd3fc" stopOpacity="0" />
          </linearGradient>
          <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Aft hydro-jet thruster wake & cavitation warning */}
        {showThrusters && (
          <g className={cn(animate ? 'opacity-95' : 'opacity-70 transition-opacity group-hover/auv:opacity-95')}>
            <path
              d={`M30 58 L${Math.max(-22, 12 - hw.actuator * 7)} 64 L30 70 Z`}
              fill={`url(#${wakeGradId})`}
              filter={`url(#${glowFilterId})`}
            >
              {animate && (
                <animate
                  attributeName="opacity"
                  values="0.58;0.96;0.58"
                  dur="0.85s"
                  repeatCount="indefinite"
                />
              )}
            </path>
            {animate && (
              <>
                <circle cx="14" cy="61" r="2.2" fill="#e0f2fe" opacity="0.72">
                  <animate attributeName="cx" values="24;-14" dur="0.75s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.75;0" dur="0.75s" repeatCount="indefinite" />
                </circle>
                <circle cx="8" cy="67" r="1.6" fill="#bae6fd" opacity="0.65">
                  <animate attributeName="cx" values="22;-18" dur="0.95s" repeatCount="indefinite" />
                  <animate attributeName="opacity" values="0.65;0" dur="0.95s" repeatCount="indefinite" />
                </circle>
              </>
            )}
            {actuatorSaturated && (
              <circle
                cx="26"
                cy="64"
                r="14"
                fill="none"
                stroke="#fb923c"
                strokeWidth="1.8"
                strokeDasharray="3 3"
              />
            )}
          </g>
        )}

        {/* Bow LED headlamp warm shimmer */}
        {showPanels && animate && (
          <path d="M214 54 L268 38 L268 82 L214 68 Z" fill={`url(#${lampGradId})`} opacity="0.65" />
        )}

        {/* Forward Feedforward (FF) sonar look-ahead arc */}
        {hasFF && (
          <g>
            <path d="M212 46 L262 28 L262 94 L212 76 Z" fill={`url(#${ffGradId})`} opacity="0.78" />
            <path
              d="M226 42 Q238 61 226 80"
              fill="none"
              stroke="#c084fc"
              strokeWidth="1.4"
              strokeDasharray="3 3"
              opacity="0.82"
            />
          </g>
        )}

        {/* SMITH bow holographic phase ring */}
        {hasSmith && (
          <g filter={`url(#${glowFilterId})`}>
            <ellipse
              cx="224"
              cy="61"
              rx="8"
              ry="23"
              fill="none"
              stroke={`url(#${smithGradId})`}
              strokeWidth="2"
              strokeDasharray="5 3"
            >
              {animate && (
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 224 61"
                  to="360 224 61"
                  dur="3.6s"
                  repeatCount="indefinite"
                />
              )}
            </ellipse>
            <circle cx="233" cy="61" r="2.6" fill="#34d399" />
          </g>
        )}
      </svg>

      {/* Layer 2: Layered Nano Banana Transparent WebP Submersible & Modular Upgrades */}
      <div className="pointer-events-none relative h-full w-full">
        {/* Upgraded high-tier vector pump-jet attachment for early hulls */}
        {showUpgradedPumpjetOverlay && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={SUBMERSIBLE_MODULE_SPRITES.modulePumpjet}
            alt=""
            draggable={false}
            className="absolute left-[1%] top-[43%] h-[28%] w-[20%] object-contain drop-shadow-[0_2px_6px_rgba(6,182,212,0.45)]"
          />
        )}

        {/* VFB Ventral Doppler Velocity Sonar Pod */}
        {hasVFB && showPanels && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={SUBMERSIBLE_MODULE_SPRITES.moduleVfb}
            alt=""
            draggable={false}
            className="absolute left-[38%] top-[73%] h-[20%] w-[24%] object-contain drop-shadow-[0_2px_6px_rgba(45,212,191,0.5)]"
          />
        )}

        {/* Main Chinese Submersible Hull Evolution (Evo 1..5) */}
        {showHull && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={evolution.hullSprite}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain drop-shadow-[0_6px_12px_rgba(2,6,23,0.58)]"
          />
        )}

        {/* Upgraded robotic manipulator arm attachment on early hulls when Avionics >= Lv4 */}
        {showUpgradedArmOverlay && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={SUBMERSIBLE_MODULE_SPRITES.moduleArm}
            alt=""
            draggable={false}
            className="absolute left-[72%] top-[69%] h-[26%] w-[25%] object-contain drop-shadow-[0_3px_6px_rgba(245,158,11,0.35)]"
          />
        )}

        {/* Lead / Lag / Lead-Lag Deployable Hydro-Canard Guide Fin */}
        {showWings && canardSprite && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={canardSprite}
            alt=""
            draggable={false}
            className={cn(
              'absolute left-[50%] top-[14%] h-[28%] w-[24%] object-contain drop-shadow-[0_2px_8px_rgba(34,211,238,0.45)] transition-transform duration-300',
              animate && 'animate-pulse',
            )}
          />
        )}
      </div>

      {/* Layer 3: Foreground Telemetry & Control-Structure Micro-VFX */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full overflow-visible"
        viewBox="0 0 240 120"
        aria-hidden="true"
      >
        {/* Integral flow ribbon along waterline */}
        {hasI && showPanels && (
          <path
            d="M58 62 L182 62"
            stroke="#22d3ee"
            strokeWidth="1.6"
            strokeDasharray="7 4"
            opacity="0.72"
          />
        )}

        {/* Dorsal avionics core slot status pips */}
        {showPanels && (
          <g>
            {Array.from({ length: activeSlots }).map((_, idx) => (
              <circle
                key={`slot-${idx}`}
                cx={112 + idx * 9}
                cy="33"
                r="2.1"
                fill={hw.avionics >= 4 ? '#fbbf24' : hw.avionics >= 2 ? '#34d399' : '#38bdf8'}
                opacity="0.92"
              />
            ))}
          </g>
        )}

        {/* VFB Doppler downward acoustic pulse rings */}
        {hasVFB && (
          <g opacity="0.78">
            <path d="M110 104 Q120 110 130 104" fill="none" stroke="#2dd4bf" strokeWidth="1.4" />
            <path d="M105 110 Q120 118 135 110" fill="none" stroke="#2dd4bf" strokeWidth="1.1" opacity="0.55" />
          </g>
        )}

        {/* D derivative vertical stabilization micro-thruster arcs */}
        {hasD && (
          <g filter={`url(#${glowFilterId})`}>
            <path
              d="M84 31 Q118 22 154 31"
              fill="none"
              stroke="#bef264"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M84 95 Q118 103 154 95"
              fill="none"
              stroke="#bef264"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>
        )}

        {/* 2-DOF setpoint stabilizer halo */}
        {hasTwoDof && (
          <ellipse
            cx="124"
            cy="61"
            rx="62"
            ry="32"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.25"
            strokeDasharray="4 4"
            opacity="0.72"
          />
        )}
      </svg>

      {showStageBadge && (
        <span
          className={cn(
            'absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[10px] font-bold backdrop-blur-sm',
            evolution.badgeClass,
          )}
        >
          {evolution.code} · {evolution.shortName}
        </span>
      )}
    </div>
  );
};
