import type { VesselTracePoint } from '@/features/simulations/run-evidence';
import { VESSEL_REPORT_SECTION_LABELS } from '@/features/ilab/course-artifact-contract';
import { DEFAULT_NOMOTO_PARAMS } from '../core/constants';
import {
  DESTROYER_EXPERIMENT_TITLE,
  signedHeading,
} from '../simulations/destroyer-experiment';
import type { VesselExperiment, VesselField, VesselSample } from '../simulations/vessel-experiment';
import { DESTROYER_COURSE_STEPS, destroyerCourseCommands } from './destroyer-course';
import { DESTROYER_STEP_SPECS } from './destroyer-step-specs';
import { VESSEL_COURSES } from './course-catalog';

function buildDestroyerCourseFields(sequence: number): VesselField[] {
  if (sequence === 20) {
    return Object.entries(VESSEL_REPORT_SECTION_LABELS).map(([key, label]) => ({
      key,
      label,
      kind: 'text',
    }));
  }
  if (sequence === 2) {
    return [
      { key: 'prediction', label: '运行前预测与理由', kind: 'text' },
      { key: 'actuatorTimeConstantS', label: '由量测估计的舵机时间常数', unit: 's', kind: 'number' },
      { key: 'estimatedRudderRateDegS', label: '由量测估计的舵机速率上限', unit: '°/s', kind: 'number' },
      { key: 'measurementWindowStartS', label: '选定量测窗口起点', unit: 's', kind: 'number' },
      { key: 'measurementWindowEndS', label: '选定量测窗口终点', unit: 's', kind: 'number' },
      { key: 'measurementPoint1', label: '选定量测点1及读数', kind: 'text' },
      { key: 'measurementPoint2', label: '选定量测点2及读数', kind: 'text' },
      { key: 'interpretation', label: '证据解释与适用边界', kind: 'text' },
    ];
  }
  if (sequence === 8) {
    return [
      { key: 'sketchImage', label: '本人模型的时域、频域或根轨迹特征图', kind: 'sketch' },
      { key: 'observation', label: '运行中观察与采集', kind: 'text' },
      { key: 'interpretation', label: '证据解释与适用边界', kind: 'text' },
    ];
  }
  return [
    { key: 'prediction', label: '运行前预测与理由', kind: 'text' },
    { key: 'observation', label: '运行中观察与采集', kind: 'text' },
    { key: 'interpretation', label: '证据解释与适用边界', kind: 'text' },
  ];
}

export const destroyerCourseExperiment: VesselExperiment = {
  key: 'destroyer-course',
  originPrefix: 'vdes_',
  vesselId: 'fleet-destroyer-055',
  title: VESSEL_COURSES.destroyer.title || DESTROYER_EXPERIMENT_TITLE,
  sceneLabel: DESTROYER_EXPERIMENT_TITLE,
  route: '/simulations/destroyer',
  courseId: VESSEL_COURSES.destroyer.experimentId,
  courseVersion: DESTROYER_COURSE_STEPS[0].experimentVersion,
  steps: DESTROYER_COURSE_STEPS.map((contract, index) => {
    const spec = DESTROYER_STEP_SPECS[contract.sequence];
    return {
      seq: contract.sequence,
      title: contract.title,
      goal: spec?.goal ?? contract.learningObjective,
      watch: spec?.watch ?? VESSEL_COURSES.destroyer.steps[index].interaction,
      suggestion: spec?.suggestion ?? VESSEL_COURSES.destroyer.steps[index].condition,
      actionSteps: spec?.actionSteps,
      conditionText: spec?.conditionText,
      predictionSpec: spec?.predictionSpec,
      observationSpec: spec?.observationSpec,
      interpretationSpec: spec?.interpretationSpec,
      sketchSpec: spec?.sketchSpec,
      scene: contract.stepKind === 'analysis' ? 'review' : 'straight',
      duration: contract.runDurationS ?? 0,
      minRunS: contract.runDurationS ?? 0,
      maxPoints: contract.points,
      expectTime: contract.runDurationS ?? 300,
      fields: buildDestroyerCourseFields(contract.sequence),
    };
  }),
  series: [
    { id: 'desiredHeading', label: '指令航向', unit: '°' },
    { id: 'actualHeading', label: '实际航向', unit: '°' },
    { id: 'yawRate', label: '转艏速率', unit: '°/s', digits: 2 },
    { id: 'rudder', label: '舵角', unit: '°' },
    { id: 'manualRudder', label: '手操舵角', unit: '°' },
    { id: 'speed', label: '航速', unit: 'm/s' },
    { id: 'crossTrackError', label: '航迹误差', unit: 'm' },
  ],
  command(step, time) {
    const contract = DESTROYER_COURSE_STEPS[step.seq - 1] ?? DESTROYER_COURSE_STEPS[0];
    const cmd = destroyerCourseCommands(contract, time);
    return {
      mode: contract.controlMode,
      targetHeading: cmd.headingDeg,
      manualRudder: cmd.rudderDeg,
      manualSpeed: contract.configuration.initialWaterSpeedMps ?? DEFAULT_NOMOTO_PARAMS.speedMps,
      targetX: 0,
      targetZ: 0,
      smith: false,
      fin: false,
      ice: false,
      iceThickness: 0,
      dredging: false,
      dp: false,
      decoupling: false,
      loadRatio: 0.7,
      windSpeed: 0,
      windDirection: 0,
      seaState: 0,
      startX: -1800,
      startZ: 0,
      startHeading: 0,
    };
  },
  score(step, _samples, readings) {
    const ok = Boolean(readings.interpretation?.trim() || readings.conclusion?.trim());
    return {
      ok,
      message: ok ? '本步记录已保存。' : '请补充证据解释与适用边界。',
      earnedPoints: ok ? step.maxPoints : 0,
      maxPoints: step.maxPoints,
      evaluation: ok ? '完整' : '待完善',
      remarks: '课程模式证据已由统一工作区接管。',
    };
  },
};

export const DESTROYER_COURSE_EXPERIMENT = destroyerCourseExperiment;

/**
 * 将 055 驱逐舰原生轨迹点转为统一图表采样（按量测包读取并保留仪器缺测语义）。
 */
export function destroyerCourseTraceSamples(trace: VesselTracePoint[]): VesselSample[] {
  return trace
    .filter((_, index) => index % 10 === 0 || index === trace.length - 1)
    .map((point) => {
      const measured = (key: string) =>
        point.measurements[key]?.quality === 'Good' ? (point.measurements[key].value ?? NaN) : NaN;
      const east = measured('East');
      return {
        time: point.timeS,
        values: {
          desiredHeading: signedHeading(point.command.headingDeg),
          actualHeading: signedHeading(measured('Heading')),
          yawRate: measured('YawRate'),
          rudder: measured('SurfaceEncoder0'),
          manualRudder: point.command.surfaceDeg[0] ?? NaN,
          speed: measured('SpeedLog'),
          crossTrackError: Number.isFinite(east) ? Math.abs(east) : NaN,
        },
      };
    });
}
