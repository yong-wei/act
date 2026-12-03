import {describe, expect, it} from 'vitest';
import type {VesselSessionFrame, VesselSessionInput} from '@/lib/control-engine/vessel-session';
import type {FrozenVesselStudentModel} from '../experiments/student-analysis';
import {validateExperiment} from '../contracts/experiment-step';
import {CONTAINER_COURSE_STEPS, containerCourseConfiguration, containerCourseDefaultSettings, containerCourseInput,
  containerModelBank, validateContainerCourseSettings} from '../experiments/container-course';
import {lngCourseAdapter} from '../experiments/course-adapter';
import {validateContainerCourseEvidence} from '../experiments/container-evidence';
import type {VesselRunSummary} from '@/features/simulations/local-evidence-store';

const input: VesselSessionInput = {controlMode:'manual',pid:{kp:0,ki:0,kd:0},targetHeadingDeg:0,feedback:'measurement',
  actuators:{shafts:[{speed_reference_rad_s:8,motor_torque_override_nm:null,azimuth_rad:0,drive_cut:false,azimuth_jammed:false}],surfaces:[]}};
const frame = (timeS: number) => ({timeS}) as VesselSessionFrame;
const models = [.2,.6,.9].map((loading,index) => ({id:`model-${index}`,channel:'shaft-reference-to-speed',
  payload:{structure:{kind:'fopdt',k:.05,t_s:160,delay_s:2},operatingPoint:{loadingRatio:loading,speedMps:8,inputOrigin:55}}})) as FrozenVesselStudentModel[];

describe('集装箱船原页面课程合同', () => {
  it('保持20步100分及真实装载、初速与航次条件', () => {
    expect(CONTAINER_COURSE_STEPS).toHaveLength(20);
    expect(validateExperiment(CONTAINER_COURSE_STEPS)).toEqual([]);
    expect(CONTAINER_COURSE_STEPS.reduce((sum,step) => sum+step.points,0)).toBe(100);
    expect(CONTAINER_COURSE_STEPS[1].runDurationS).toBe(20);
    expect(containerCourseConfiguration(2)).toMatchObject({initialWaterSpeedMps:0,loadingRatio:.2});
    expect(containerCourseConfiguration(11).containerVoyage?.segmentSpeedsMps).toEqual([8,8,8,8]);
    expect(containerCourseConfiguration(19,{...containerCourseDefaultSettings(19),validationSeed:29})).toMatchObject({seed:29,loadingRatio:.8});
    expect(() => containerCourseConfiguration(5,{...containerCourseDefaultSettings(5),loadingRatio:.6})).toThrow('分别比较');
  });

  it('30秒激励只改变轴速命令，10m/s可以选用负阶跃', () => {
    const settings=containerCourseDefaultSettings(3);
    const saved=structuredClone(input);
    expect(containerCourseInput(3,settings,input,frame(29),[]).actuators.shafts[0].speed_reference_rad_s).toBe(8);
    expect(containerCourseInput(3,settings,input,frame(30),[]).actuators.shafts[0].speed_reference_rad_s).toBe(8.4);
    expect(containerCourseInput(4,settings,input,frame(30),[]).actuators.shafts[0].speed_reference_rad_s).toBe(7.68);
    expect(containerCourseInput(6,containerCourseDefaultSettings(6),input,frame(30),[]).actuators.shafts[0].speed_reference_rad_s).toBe(7.6);
    expect(input).toEqual(saved);
  });

  it('控制方案引用三个本人模型，固定与调度、积分跟踪及速度计划可区分', () => {
    const settings={...containerCourseDefaultSettings(10),modelIds:models.map((model) => model.id) as [string,string,string]};
    expect(containerModelBank(settings,models).map((model) => model.loadingRatio)).toEqual([.2,.6,.9]);
    expect(containerCourseInput(8,settings,input,frame(40),models).containerSpeed).toMatchObject({schedulingEnabled:false,referenceMps:9});
    expect(containerCourseInput(10,settings,input,frame(100),models).containerSpeed).toMatchObject({schedulingEnabled:true,bumpless:true,referenceMps:10});
    expect(containerCourseInput(10,{...settings,bumpless:false},input,frame(500),models).containerSpeed).toMatchObject({bumpless:false,referenceMps:8});
    expect(() => containerModelBank({...settings,modelIds:['model-0','model-0','model-1']},models)).toThrow('三个不同');
    expect(validateContainerCourseSettings({...settings,segmentSpeedsMps:[8,8,13,8]})).toBeTruthy();
  });

  it('固定与调度使用同一个可达航速阶跃，既有记录仍保留 8→9', () => {
    for (const sequence of [8, 9]) {
      const settings = { ...containerCourseDefaultSettings(sequence), modelIds: ['model-0', 'model-1', 'model-2'] as [string, string, string] };
      expect(containerCourseConfiguration(sequence, settings).initialWaterSpeedMps).toBe(7);
      expect(containerCourseInput(sequence, settings, input, frame(29), models).containerSpeed?.referenceMps).toBe(7);
      expect(containerCourseInput(sequence, settings, input, frame(30), models).containerSpeed?.referenceMps).toBe(7.4);
      const legacy = { ...settings, loadComparisonTargetMps: undefined };
      expect(containerCourseConfiguration(sequence, legacy).initialWaterSpeedMps).toBe(8);
      expect(containerCourseInput(sequence, legacy, input, frame(30), models).containerSpeed?.referenceMps).toBe(9);
    }
  });

  it('历史负增益不会再进入闭环，同方案正增益的两种装载可重新验收', () => {
    const settings = { ...containerCourseDefaultSettings(14), modelIds: ['model-0', 'model-1', 'model-2'] as [string, string, string] };
    const negative = models.map((model) => structuredClone(model));
    const heavy = negative[2].payload.structure;
    if (heavy.kind !== 'fopdt') throw new Error('test fixture');
    heavy.k = -0.0495;
    expect(() => containerCourseInput(14, settings, input, frame(0), negative)).toThrow('非正增益');

    const run = (loadingRatio: .2 | .9, historic = false) => {
      const runSettings = { ...settings, loadingRatio };
      const initialInput = structuredClone(containerCourseInput(14, runSettings, input, frame(0), models));
      if (historic) initialInput.containerSpeed!.models[2].operatingModel.structure.k = heavy.k;
      return { id: `run-${loadingRatio}-${historic}`, stepSequence: 14, stoppedAtMs: 2,
        stopReason: historic ? 'time_limit' : 'arrival', lastTimeS: historic ? 1200 : 800, createdAtMs: 1,
        configuration: containerCourseConfiguration(14, runSettings), initialInput } as VesselRunSummary;
    };
    const light = run(.2);
    const archived = run(.9, true);
    const current = run(.9);
    const evidence = { runs: [light, archived], models: models.map((model) => ({ ...model, createdAtMs: 0 })),
      comparisons: [], answers: { prediction: '轻载风面积更大', observation: '比较两组', interpretation: '侧向阻尼不同' } };
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[13]!, evidence)).toContain('非正增益');
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[13]!, { ...evidence, runs: [...evidence.runs, current] })).toBeNull();
  });

  it('旧LNG草稿与冻结的第7/8步计划仍按原设置恢复', () => {
    const settings=lngCourseAdapter.defaultSettings(7);
    expect(lngCourseAdapter.restoreSettings(settings,8)).toEqual(settings);
    expect(lngCourseAdapter.nativeSequence?.(7)).toBe(8);
    expect(lngCourseAdapter.previousPlanSequence?.(8)).toBe(7);
  });

  it('第15步切换真实教学平均附加阻力，旧设置仍可恢复且要求同条件两次航次', () => {
    const settings = {...containerCourseDefaultSettings(15), modelIds: ['model-0','model-1','model-2'] as [string,string,string]};
    expect(containerCourseConfiguration(15, settings).meanWaveResistanceModel).toBe('container_reflection_teaching_v1');
    const old = {...settings}; delete old.meanWaveResistanceEnabled;
    expect(validateContainerCourseSettings(old)).toBeNull();
    expect(containerCourseConfiguration(15, old)).not.toHaveProperty('meanWaveResistanceModel');
    const run = (enabled: boolean) => ({id: enabled ? 'on' : 'off', stepSequence:15, stoppedAtMs:1,
      stopReason:'arrival', lastTimeS:800, configuration:containerCourseConfiguration(15,{...settings,meanWaveResistanceEnabled:enabled}),
      createdAtMs: 1, initialInput:containerCourseInput(15,settings,input,frame(0),models)}) as VesselRunSummary;
    const evidence = {runs:[run(false),run(true)],models:models.map((model) => ({...model,createdAtMs:0})),
      comparisons:[],answers:{prediction:'增阻会提高油耗',observation:'读数',interpretation:'边界'}};
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],evidence)).toBeNull();
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],{...evidence,answers:{observation:'读数',interpretation:'边界'}})).toContain('预测');
    const reordered = evidence.models.map((model) => ({...model,payload:{...model.payload,
      structure:{delay_s:2,t_s:160,k:.05,kind:'fopdt' as const}}}));
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],{...evidence,models:reordered})).toBeNull();
    const different = reordered.map((model) => ({...model,payload:{...model.payload,
      structure:{...model.payload.structure,k:.06}}}));
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],{...evidence,models:different})).toContain('已冻结');
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],{...evidence,runs:[run(true),run(true)]})).toContain('分别关闭与开启');
    const changed = run(true); changed.configuration.seed = 29;
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[14],{...evidence,runs:[run(false),changed]})).toContain('同一波场');
  });

  it('第2步支持20秒平衡运行时长且兼容历史1秒已保存运行', () => {
    const mkStep2Run = (loadingRatio: .2 | .6 | .9, lastTimeS: number) => ({
      id: `step2-${loadingRatio}-${lastTimeS}`,
      stepSequence: 2,
      stoppedAtMs: 100,
      stopReason: 'duration',
      lastTimeS,
      configuration: containerCourseConfiguration(2, { ...containerCourseDefaultSettings(2), loadingRatio }),
      createdAtMs: 10,
      initialInput: containerCourseInput(2, { ...containerCourseDefaultSettings(2), loadingRatio }, input, frame(0), []),
    }) as VesselRunSummary;

    const answers = { prediction: '0.2 < 0.6 < 0.9', observation: '六项读数已采集', interpretation: '装载同时改变惯量与受风面积' };
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[1], {
      runs: [mkStep2Run(.2, 20), mkStep2Run(.6, 20), mkStep2Run(.9, 20)],
      models: [], comparisons: [], answers,
    })).toBeNull();
    expect(validateContainerCourseEvidence(CONTAINER_COURSE_STEPS[1], {
      runs: [mkStep2Run(.2, 1), mkStep2Run(.6, 1), mkStep2Run(.9, 1)],
      models: [], comparisons: [], answers,
    })).toBeNull();
  });
});
