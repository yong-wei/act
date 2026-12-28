'use client';

import React, { useId } from 'react';
import { cn } from '@/lib/utils';
import type {
  BaseControllerId,
  CompensatorKind,
  ControlHardwareLevels,
  ControllerId,
} from '@/lib/control-engine/odyssey-types';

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
  className?: string;
}

const clampHwLevel = (value: unknown) => {
  const n = typeof value === 'number' && Number.isFinite(value) ? Math.floor(value) : 1;
  return Math.min(5, Math.max(1, n));
};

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
  className,
}) => {
  const rawUid = useId();
  const uid = rawUid.replace(/:/g, '');

  const isAuto = controlMode === 'AUTO';
  const hasP = isAuto;
  const hasI = isAuto && (controllerId === 'PI' || controllerId === 'PID');
  const hasD = isAuto && (controllerId === 'PD' || controllerId === 'PID');
  const hasCompensator = isAuto && compensatorKind !== 'none';
  const hasFF = isAuto && enableFeedforward;
  const hasVFB = isAuto && enableSpeedFeedback;
  const hasSmith = isAuto && enableSmithPredictor;
  const hasTwoDof = isAuto && enableTwoDof;

  const actuatorLv = clampHwLevel(
    hardwareLevels?.actuator ?? (controllerLevels?.P ? Math.min(5, Math.ceil(controllerLevels.P / 2)) : 1),
  );
  const sensorLv = clampHwLevel(
    hardwareLevels?.sensor ?? (controllerLevels?.VFB ? Math.min(5, Math.ceil(controllerLevels.VFB / 2)) : 1),
  );
  const avionicsLv = clampHwLevel(
    hardwareLevels?.avionics ?? (controllerLevels?.PID ? Math.min(5, Math.ceil(controllerLevels.PID / 2)) : 1),
  );

  const hullGradId = `${uid}-auv-hull`;
  const finGradId = `${uid}-auv-fin`;
  const domeGradId = `${uid}-auv-dome`;
  const wakeGradId = `${uid}-auv-wake`;
  const ffGradId = `${uid}-auv-ff`;
  const smithGradId = `${uid}-auv-smith`;
  const glowFilterId = `${uid}-auv-glow`;

  const activeSlots = avionicsLv >= 4 ? 3 : avionicsLv >= 2 ? 2 : 1;

  return (
    <div
      className={cn(
        'group/auv relative h-[60px] w-[108px] select-none pointer-events-none',
        className,
      )}
    >
      <svg className="h-full w-full overflow-visible" viewBox="0 0 240 120" aria-hidden="true">
        <defs>
          <linearGradient id={hullGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="45%" stopColor="#1e3a5f" />
            <stop offset="100%" stopColor="#082f49" />
          </linearGradient>
          <linearGradient id={finGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id={domeGradId} cx="35%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#bae6fd" stopOpacity="0.95" />
            <stop offset="55%" stopColor="#0284c7" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#082f49" stopOpacity="0.9" />
          </radialGradient>
          <linearGradient id={wakeGradId} x1="100%" y1="50%" x2="0%" y2="50%">
            <stop offset="0%" stopColor={actuatorSaturated ? '#fb923c' : hasI ? '#22d3ee' : '#38bdf8'} stopOpacity="0.88" />
            <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={ffGradId} x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#c084fc" stopOpacity="0" />
          </linearGradient>
          <linearGradient id={smithGradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#22d3ee" />
            <stop offset="100%" stopColor="#34d399" />
          </linearGradient>
          <filter id={glowFilterId} x="-35%" y="-35%" width="170%" height="170%">
            <feGaussianBlur stdDeviation="2.6" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Aft hydro-jet wake (scales with actuator level & cavitation state) */}
        {showThrusters && (
          <g className={cn(animate ? 'opacity-95' : 'opacity-65 transition-opacity group-hover/auv:opacity-95')}>
            <path
              d={`M52 54 L${Math.max(4, 34 - actuatorLv * 6)} 60 L52 66 Z`}
              fill={`url(#${wakeGradId})`}
              filter={`url(#${glowFilterId})`}
            >
              {animate && (
                <animate
                  attributeName="opacity"
                  values="0.55;0.95;0.55"
                  dur="1.1s"
                  repeatCount="indefinite"
                />
              )}
            </path>
            {actuatorSaturated && (
              <circle
                cx="48"
                cy="60"
                r="13"
                fill="none"
                stroke="#fb923c"
                strokeWidth="1.6"
                strokeDasharray="3 3"
              />
            )}
          </g>
        )}

        {/* Forward Feedforward (FF) sonar cone */}
        {hasFF && (
          <path
            d="M194 52 L236 38 L236 82 L194 68 Z"
            fill={`url(#${ffGradId})`}
            opacity="0.72"
          />
        )}

        {/* SMITH bow holographic phase ring */}
        {hasSmith && (
          <g filter={`url(#${glowFilterId})`}>
            <ellipse
              cx="206"
              cy="60"
              rx="8"
              ry="20"
              fill="none"
              stroke={`url(#${smithGradId})`}
              strokeWidth="2"
              strokeDasharray="5 3"
            >
              {animate && (
                <animateTransform
                  attributeName="transform"
                  type="rotate"
                  from="0 206 60"
                  to="360 206 60"
                  dur="4s"
                  repeatCount="indefinite"
                />
              )}
            </ellipse>
            <circle cx="215" cy="60" r="2.6" fill="#34d399" />
          </g>
        )}

        {/* Dorsal & ventral hydrofoil stabilizer wings */}
        {showWings && (
          <g>
            {/* Aft tail fins */}
            <path
              d="M66 47 L52 30 L74 32 L84 46 Z"
              fill={`url(#${finGradId})`}
              stroke="#475569"
              strokeWidth="1.2"
            />
            <path
              d="M66 73 L52 90 L74 88 L84 74 Z"
              fill={`url(#${finGradId})`}
              stroke="#475569"
              strokeWidth="1.2"
            />
            {/* Dorsal sail / conning tower */}
            <path
              d="M104 42 L112 29 L136 29 L144 42 Z"
              fill={`url(#${finGradId})`}
              stroke={hasP ? '#38bdf8' : '#475569'}
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Lead / Lag / Lead-Lag deployable hydro-canard guide fins */}
        {showWings && hasCompensator && (
          <g filter={`url(#${glowFilterId})`}>
            <path
              d="M156 44 L148 25 L166 28 L170 44 Z"
              fill={compensatorKind === 'lead' ? '#06b6d4' : compensatorKind === 'lag' ? '#f59e0b' : '#2dd4bf'}
              fillOpacity="0.35"
              stroke={compensatorKind === 'lead' ? '#22d3ee' : compensatorKind === 'lag' ? '#fbbf24' : '#5eead4'}
              strokeWidth="1.5"
            />
            <path
              d="M156 76 L148 95 L166 92 L170 76 Z"
              fill={compensatorKind === 'lead' ? '#06b6d4' : compensatorKind === 'lag' ? '#f59e0b' : '#2dd4bf'}
              fillOpacity="0.35"
              stroke={compensatorKind === 'lead' ? '#22d3ee' : compensatorKind === 'lag' ? '#fbbf24' : '#5eead4'}
              strokeWidth="1.5"
            />
          </g>
        )}

        {/* Main hydrodynamic AUV pressure hull */}
        {showHull && (
          <g>
            <path
              d="M54 51 Q66 42 128 42 Q178 42 194 56 Q198 60 194 64 Q178 78 128 78 Q66 78 54 69 Z"
              fill={`url(#${hullGradId})`}
              stroke={hasP ? '#38bdf8' : '#64748b'}
              strokeWidth="1.6"
            />
            {/* Longitudinal structural rib */}
            <path
              d="M74 60 L176 60"
              stroke={hasI ? '#22d3ee' : '#334155'}
              strokeWidth={hasI ? '2' : '1.2'}
              strokeDasharray={hasI ? '8 4' : undefined}
            />
          </g>
        )}

        {/* Shrouded pump-jet actuator nozzle (evolves with actuator Lv1-5) */}
        {showEngines && (
          <g>
            <rect
              x="44"
              y="47"
              width="14"
              height="26"
              rx="4"
              fill="#0f172a"
              stroke={actuatorLv >= 4 ? '#38bdf8' : '#64748b'}
              strokeWidth="1.4"
            />
            {Array.from({ length: actuatorLv }).map((_, idx) => (
              <line
                key={`act-${idx}`}
                x1={47 + idx * 2}
                y1="49"
                x2={47 + idx * 2}
                y2="71"
                stroke={actuatorSaturated ? '#fb923c' : '#38bdf8'}
                strokeWidth="1"
                opacity="0.7"
              />
            ))}
          </g>
        )}

        {/* Forward optical/sonar sensor dome (evolves with sensor Lv1-5) */}
        {showPanels && (
          <g>
            <path
              d="M174 47 Q195 51 195 60 Q195 69 174 73 Q179 60 174 47 Z"
              fill={`url(#${domeGradId})`}
              stroke={sensorLv >= 3 ? '#7dd3fc' : '#38bdf8'}
              strokeWidth="1.2"
            />
            {sensorLv >= 2 && (
              <circle
                cx="185"
                cy="60"
                r={2 + sensorLv * 0.6}
                fill="none"
                stroke="#bae6fd"
                strokeWidth="1.1"
                opacity="0.85"
              />
            )}
          </g>
        )}

        {/* Dorsal avionics core & slot LEDs (evolves with avionics Lv1-5) */}
        {showPanels && (
          <g>
            <rect
              x="108"
              y="33"
              width="28"
              height="6"
              rx="2"
              fill="#020617"
              stroke="#334155"
              strokeWidth="1"
            />
            {Array.from({ length: activeSlots }).map((_, idx) => (
              <circle
                key={`slot-${idx}`}
                cx={114 + idx * 8}
                cy="36"
                r="1.9"
                fill={avionicsLv >= 3 ? '#34d399' : '#38bdf8'}
              />
            ))}
          </g>
        )}

        {/* VFB Doppler velocity plates */}
        {hasVFB && (
          <g filter={`url(#${glowFilterId})`}>
            <rect x="92" y="45" width="24" height="4" rx="1.5" fill="#2dd4bf" opacity="0.85" />
            <rect x="92" y="71" width="24" height="4" rx="1.5" fill="#2dd4bf" opacity="0.85" />
          </g>
        )}

        {/* D derivative lightning damping arcs */}
        {hasD && (
          <g filter={`url(#${glowFilterId})`}>
            <path
              d="M84 44 Q112 37 146 44"
              fill="none"
              stroke="#bef264"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M84 76 Q112 83 146 76"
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
            cx="126"
            cy="60"
            rx="42"
            ry="22"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.75"
          />
        )}
      </svg>
    </div>
  );
};
