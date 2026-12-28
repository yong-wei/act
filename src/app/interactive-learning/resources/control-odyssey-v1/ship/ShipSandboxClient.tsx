'use client';

import React, { useMemo, useState } from 'react';
import { AuvAvatar } from '@/features/control-odyssey/ui/public-api';
import {
  SUBMERSIBLE_EVOLUTIONS,
  resolveSubmersibleEvolution,
} from '@/features/control-odyssey/ui/odyssey-art-manifest';
import type {
  BaseControllerId,
  CompensatorKind,
  ControlHardwareLevels,
  HardwareDimension,
} from '@/lib/control-engine/odyssey-types';
import styles from './ShipSandbox.module.css';

const CONTROLLER_OPTIONS: BaseControllerId[] = ['P', 'PI', 'PD', 'PID'];
const COMPENSATOR_OPTIONS: { id: CompensatorKind; label: string }[] = [
  { id: 'none', label: '无校正' },
  { id: 'lead', label: '超前 Lead' },
  { id: 'lag', label: '滞后 Lag' },
  { id: 'lead_lag', label: '滞后-超前' },
];
const HARDWARE_DIMENSIONS: { id: HardwareDimension; label: string }[] = [
  { id: 'actuator', label: '推进执行器 (Actuator)' },
  { id: 'sensor', label: '姿态传感器 (Sensor)' },
  { id: 'avionics', label: '飞控航电核心 (Avionics)' },
];
const HARDWARE_LEVELS = [1, 2, 3, 4, 5] as const;

const EVO_PRESETS: { stage: 1 | 2 | 3 | 4 | 5; hw: ControlHardwareLevels }[] = [
  { stage: 1, hw: { actuator: 1, sensor: 1, avionics: 1 } },
  { stage: 2, hw: { actuator: 2, sensor: 2, avionics: 2 } },
  { stage: 3, hw: { actuator: 3, sensor: 3, avionics: 3 } },
  { stage: 4, hw: { actuator: 4, sensor: 4, avionics: 4 } },
  { stage: 5, hw: { actuator: 5, sensor: 5, avionics: 5 } },
];

export function ShipSandboxClient() {
  const [controlMode, setControlMode] = useState<'MANUAL' | 'AUTO'>('AUTO');
  const [controllerId, setControllerId] = useState<BaseControllerId>('PID');
  const [compensatorKind, setCompensatorKind] = useState<CompensatorKind>('lead_lag');
  const [enableFeedforward, setEnableFeedforward] = useState(true);
  const [enableSpeedFeedback, setEnableSpeedFeedback] = useState(true);
  const [enableSmithPredictor, setEnableSmithPredictor] = useState(true);
  const [enableTwoDof, setEnableTwoDof] = useState(true);
  const [actuatorSaturated, setActuatorSaturated] = useState(false);
  const [animate, setAnimate] = useState(true);
  const [showHull, setShowHull] = useState(true);
  const [showWings, setShowWings] = useState(true);
  const [showPanels, setShowPanels] = useState(true);
  const [showEngines, setShowEngines] = useState(true);
  const [showThrusters, setShowThrusters] = useState(true);
  const [hardwareLevels, setHardwareLevels] = useState<ControlHardwareLevels>({
    actuator: 4,
    sensor: 4,
    avionics: 4,
  });

  const evolution = useMemo(() => resolveSubmersibleEvolution(hardwareLevels), [hardwareLevels]);

  const statusText = useMemo(() => {
    const modeLabel = controlMode === 'AUTO' ? '自动闭环' : '手动舵控';
    const compLabel = COMPENSATOR_OPTIONS.find((c) => c.id === compensatorKind)?.label ?? compensatorKind;
    const mods = [
      enableSpeedFeedback && 'VFB',
      enableFeedforward && 'FF',
      enableTwoDof && '2-DOF',
      enableSmithPredictor && 'SMITH',
    ].filter(Boolean);
    return `${evolution.code} ${evolution.name} · ${modeLabel} · ${controllerId} · ${compLabel}${mods.length ? ` · ${mods.join('+')}` : ''}`;
  }, [
    evolution,
    controlMode,
    controllerId,
    compensatorKind,
    enableFeedforward,
    enableSpeedFeedback,
    enableSmithPredictor,
    enableTwoDof,
  ]);

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <h1>控制奥德赛 · 中国载人深潜器 5 阶进化调试实验室</h1>
        <p className={styles.status}>{statusText}</p>
      </header>

      <section className={styles.preview}>
        <AuvAvatar
          controlMode={controlMode}
          controllerId={controllerId}
          compensatorKind={compensatorKind}
          enableFeedforward={enableFeedforward}
          enableSpeedFeedback={enableSpeedFeedback}
          enableSmithPredictor={enableSmithPredictor}
          enableTwoDof={enableTwoDof}
          hardwareLevels={hardwareLevels}
          actuatorSaturated={actuatorSaturated}
          animate={animate}
          showHull={showHull}
          showWings={showWings}
          showPanels={showPanels}
          showEngines={showEngines}
          showThrusters={showThrusters}
          showStageBadge={true}
          className={styles.shipPreview}
        />
      </section>

      <section className={styles.controls}>
        <div className={styles.group}>
          <span className={styles.groupLabel}>潜航器 5 阶进化一键预览（Evo 1 – Evo 5）</span>
          <div className={styles.buttonRow}>
            {EVO_PRESETS.map((preset) => {
              const meta = SUBMERSIBLE_EVOLUTIONS[preset.stage - 1];
              const active = evolution.stage === preset.stage;
              return (
                <button
                  key={preset.stage}
                  type="button"
                  className={active ? styles.buttonActive : styles.button}
                  onClick={() => setHardwareLevels({ ...preset.hw })}
                >
                  {meta.code} · {meta.shortName}
                </button>
              );
            })}
          </div>
          <p className={styles.levelHint}>
            {evolution.heritage} — {evolution.summary}
          </p>
        </div>

        <div className={styles.controlGrid}>
          <div className={styles.controlLeft}>
            <div className={styles.group}>
              <span className={styles.groupLabel}>控制模式与运动状态</span>
              <div className={styles.buttonRow}>
                <button
                  type="button"
                  className={controlMode === 'AUTO' ? styles.buttonActive : styles.button}
                  onClick={() => setControlMode('AUTO')}
                >
                  自动闭环
                </button>
                <button
                  type="button"
                  className={controlMode === 'MANUAL' ? styles.buttonActive : styles.button}
                  onClick={() => setControlMode('MANUAL')}
                >
                  手动舵控
                </button>
                <button
                  type="button"
                  className={animate ? styles.buttonActive : styles.button}
                  onClick={() => setAnimate((prev) => !prev)}
                >
                  {animate ? '巡航动效开' : '静帧预览'}
                </button>
                <button
                  type="button"
                  className={actuatorSaturated ? styles.buttonActive : styles.button}
                  onClick={() => setActuatorSaturated((prev) => !prev)}
                >
                  推力空化饱和
                </button>
              </div>
            </div>

            <div className={styles.inlineGroups}>
              <div className={styles.group}>
                <span className={styles.groupLabel}>主控制器结构</span>
                <div className={styles.buttonRow}>
                  {CONTROLLER_OPTIONS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      className={controllerId === id ? styles.buttonActive : styles.button}
                      onClick={() => setControllerId(id)}
                    >
                      {id}
                    </button>
                  ))}
                </div>
              </div>

              <div className={styles.group}>
                <span className={styles.groupLabel}>串联校正导流鳍</span>
                <div className={styles.buttonRow}>
                  {COMPENSATOR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      className={compensatorKind === opt.id ? styles.buttonActive : styles.button}
                      onClick={() => setCompensatorKind(opt.id)}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.groupLabel}>复合辅助模块</span>
              <div className={styles.buttonRow}>
                <button
                  type="button"
                  className={enableSpeedFeedback ? styles.buttonActive : styles.button}
                  onClick={() => setEnableSpeedFeedback((prev) => !prev)}
                >
                  测速反馈 VFB
                </button>
                <button
                  type="button"
                  className={enableFeedforward ? styles.buttonActive : styles.button}
                  onClick={() => setEnableFeedforward((prev) => !prev)}
                >
                  前馈 FF
                </button>
                <button
                  type="button"
                  className={enableTwoDof ? styles.buttonActive : styles.button}
                  onClick={() => setEnableTwoDof((prev) => !prev)}
                >
                  2-DOF 滤波
                </button>
                <button
                  type="button"
                  className={enableSmithPredictor ? styles.buttonActive : styles.button}
                  onClick={() => setEnableSmithPredictor((prev) => !prev)}
                >
                  SMITH 全息相位环
                </button>
              </div>
            </div>

            <div className={styles.group}>
              <span className={styles.groupLabel}>艇体分层图层</span>
              <div className={styles.buttonRow}>
                <button
                  type="button"
                  className={showHull ? styles.buttonActive : styles.button}
                  onClick={() => setShowHull((prev) => !prev)}
                >
                  耐压壳体
                </button>
                <button
                  type="button"
                  className={showWings ? styles.buttonActive : styles.button}
                  onClick={() => setShowWings((prev) => !prev)}
                >
                  水翼/校正鳍
                </button>
                <button
                  type="button"
                  className={showEngines ? styles.buttonActive : styles.button}
                  onClick={() => setShowEngines((prev) => !prev)}
                >
                  泵喷推进器
                </button>
                <button
                  type="button"
                  className={showPanels ? styles.buttonActive : styles.button}
                  onClick={() => setShowPanels((prev) => !prev)}
                >
                  声呐罩/航电与机械臂
                </button>
                <button
                  type="button"
                  className={showThrusters ? styles.buttonActive : styles.button}
                  onClick={() => setShowThrusters((prev) => !prev)}
                >
                  尾流羽流
                </button>
              </div>
            </div>
          </div>

          <div className={styles.controlRight}>
            <div className={styles.group}>
              <span className={styles.groupLabel}>深海硬件外观进化（Lv1–5）</span>
              <p className={styles.levelHint}>
                调节推进执行器、姿态传感器与飞控航电核心等级，观察潜航器从素壳原型进化至奋斗者荣耀旗舰。
              </p>
              <div className={styles.levelGrid}>
                {HARDWARE_DIMENSIONS.map((dim) => (
                  <div key={dim.id} className={styles.levelRow}>
                    <span className={styles.levelLabel}>{dim.label}</span>
                    <div className={styles.levelButtons}>
                      {HARDWARE_LEVELS.map((lv) => (
                        <button
                          key={`${dim.id}-${lv}`}
                          type="button"
                          className={hardwareLevels[dim.id] === lv ? styles.buttonActive : styles.button}
                          onClick={() =>
                            setHardwareLevels((prev) => ({
                              ...prev,
                              [dim.id]: lv,
                            }))
                          }
                        >
                          Lv {lv}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
