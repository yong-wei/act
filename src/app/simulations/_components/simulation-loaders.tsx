'use client';

import dynamic from 'next/dynamic';
import { useEffect, type ComponentType } from 'react';
import type { SimulationModelId } from '@/lib/browser-delivery/types';
import type { BrowserVesselPackQuery } from '@/lib/control-engine/vessel-pack-browser';
import { preloadPureCodeShipModule } from '@/resources/simulations/pure-code-ships/preload';
import { ClassroomEntry } from './classroom-entry';

interface VesselPreloadSpec {
  readonly loadModule: () => Promise<unknown>;
  readonly logicalModelId: SimulationModelId;
  readonly packConfig: BrowserVesselPackQuery;
  readonly preloadDrillingWaves?: boolean;
}

function createVesselPreloader(spec: VesselPreloadSpec) {
  return () => {
    void spec.loadModule().catch(() => {});
    void preloadPureCodeShipModule(spec.logicalModelId).catch(() => {});
    void import('@/lib/control-engine/wasm-browser')
      .then((wasm) => {
        void wasm.preloadBrowserControlEngine().catch(() => {});
        if (spec.preloadDrillingWaves) {
          void wasm.loadVesselWaveAssets({
            ...spec.packConfig,
            secondOrderEnabled: true,
            waveTableProfile: 'teaching-v1',
          }).catch(() => {});
        }
      })
      .catch(() => {});
    void import('@/lib/control-engine/vessel-pack-browser')
      .then((pack) => pack.preloadBrowserVesselPackBundle(spec.packConfig))
      .catch(() => {});
  };
}

function withClassroomEntry<Props extends { ticket?: string }>(
  Simulation: ComponentType<Props>,
  preloadAll: () => void,
) {
  return function GatedSimulation(props: Props & { classroomEntry?: boolean }) {
    useEffect(() => {
      if (!props.classroomEntry) {
        preloadAll();
      }
    }, [props.classroomEntry]);

    if (!props.classroomEntry) return <Simulation {...props} />;
    return (
      <ClassroomEntry ticket={props.ticket} onAdmitted={preloadAll}>
        {(useGrant) => (
          <Simulation {...props} ticket={useGrant ? undefined : props.ticket} />
        )}
      </ClassroomEntry>
    );
  };
}

function SimulationBootScreen({ title, detail }: { title: string; detail: string }) {
  return (
    <div
      className="sim-boot-screen relative flex h-[560px] w-full items-center justify-center overflow-hidden rounded-lg lg:h-[calc(100vh-10rem)]"
      role="status"
      aria-live="polite"
      data-simulation-boot-screen
    >
      <div className="sim-boot-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative flex flex-col items-center px-6 text-center">
        <div className="relative h-36 w-36" aria-hidden="true">
          <span className="sim-boot-ring absolute inset-0 rounded-full" />
          <span className="sim-boot-ring absolute inset-0 rounded-full [animation-delay:0.9s]" />
          <span className="sim-boot-ring absolute inset-0 rounded-full [animation-delay:1.8s]" />
          <span className="absolute inset-[38%] rounded-full bg-platform-action-primary shadow-[0_0_40px_hsl(var(--platform-action-primary))]" />
        </div>
        <p className="mt-6 text-[11px] font-semibold tracking-[0.4em] text-platform-action-primary">虚拟仿真实验</p>
        <p className="mt-2 text-2xl font-bold tracking-wide">正在加载{title}...</p>
        <p className="mt-2 text-sm opacity-70">{detail}</p>
        <div className="mt-6 h-px w-64 overflow-hidden bg-platform-action-primary/20">
          <div className="sim-boot-bar h-full w-full" />
        </div>
      </div>
    </div>
  );
}

const loadContainer = () => import('@/resources/simulations/simulations/container-simulation');
const preloadContainer = createVesselPreloader({
  loadModule: loadContainer,
  logicalModelId: 'container',
  packConfig: { vessel: 'container-msc', parameterVersion: 'research-nominal-v3' },
});
export const ContainerSimulation = withClassroomEntry(
  dynamic(loadContainer, {
    ssr: false,
    loading: () => <SimulationBootScreen title=" MSC 集装箱船航速与准点" detail="正在准备航线、海况与推进系统" />,
  }),
  preloadContainer,
);

const loadCruise = () => import('@/resources/simulations/simulations/cruise-simulation');
const preloadCruise = createVesselPreloader({
  loadModule: loadCruise,
  logicalModelId: 'luxury-liner',
  packConfig: { vessel: 'cruise-adora', parameterVersion: 'research-nominal-v3' },
});
export const CruiseSimulation = withClassroomEntry(
  dynamic(loadCruise, {
    ssr: false,
    loading: () => <SimulationBootScreen title="爱达·魔都号邮轮横摇控制" detail="正在准备波浪谱与减摇鳍" />,
  }),
  preloadCruise,
);

const loadDestroyer = () => import('@/resources/simulations/simulations/destroyer-simulation');
const preloadDestroyer = createVesselPreloader({
  loadModule: loadDestroyer,
  logicalModelId: 'destroyer',
  packConfig: { vessel: 'destroyer-055', parameterVersion: 'research-nominal-v6' },
});
export const DestroyerSimulation = withClassroomEntry(
  dynamic(loadDestroyer, {
    ssr: false,
    loading: () => <SimulationBootScreen title=" 055 型驱逐舰航向控制" detail="正在准备舰体模型与航向控制器" />,
  }),
  preloadDestroyer,
);

const loadDrilling = () => import('@/resources/simulations/simulations/drilling-simulation');
const preloadDrilling = createVesselPreloader({
  loadModule: loadDrilling,
  logicalModelId: 'drilling-rig',
  packConfig: { vessel: 'semisub-981', parameterVersion: 'research-nominal-v5' },
  preloadDrillingWaves: true,
});
export const DrillingSimulation = withClassroomEntry(
  dynamic(loadDrilling, {
    ssr: false,
    loading: () => <SimulationBootScreen title="海洋石油981动力定位" detail="正在准备推进器布置与环境载荷" />,
  }),
  preloadDrilling,
);

const loadLng = () => import('@/resources/simulations/simulations/lng-simulation');
const preloadLng = createVesselPreloader({
  loadModule: loadLng,
  logicalModelId: 'lng-carrier',
  packConfig: { vessel: 'lng-changheng', parameterVersion: 'research-nominal-v3' },
});
export const LNGSimulation = withClassroomEntry(
  dynamic(loadLng, {
    ssr: false,
    loading: () => <SimulationBootScreen title="长恒号 LNG 大惯性操纵" detail="正在准备大惯性船体与液货舱" />,
  }),
  preloadLng,
);

const loadDredger = () =>
  import('@/resources/simulations/simulations/dredger-simulation').then((module) => module.DredgerSimulation);
const preloadDredger = createVesselPreloader({
  loadModule: loadDredger,
  logicalModelId: 'dredger',
  packConfig: { vessel: 'dredger-tianjing', parameterVersion: 'research-nominal-v3' },
});
export const DredgerSimulation = withClassroomEntry(
  dynamic(loadDredger, {
    ssr: false,
    loading: () => <SimulationBootScreen title="天鲸号工况切换与作业定位" detail="正在准备钢桩、锚缆与切削机构" />,
  }),
  preloadDredger,
);

const loadIcebreaker = () => import('@/resources/simulations/simulations/icebreaker-simulation');
const preloadIcebreaker = createVesselPreloader({
  loadModule: loadIcebreaker,
  logicalModelId: 'icebreaker',
  packConfig: { vessel: 'icebreaker-xuelong2', parameterVersion: 'research-nominal-v3' },
});
export const IcebreakerSimulation = withClassroomEntry(
  dynamic(loadIcebreaker, {
    ssr: false,
    loading: () => <SimulationBootScreen title="雪龙2号吊舱与冰区控制" detail="吊舱推进与冰阻力模型初始化中" />,
  }),
  preloadIcebreaker,
);

const PRELOADERS_BY_SIMULATION_ID: Record<string, () => void> = {
  destroyer: preloadDestroyer,
  lng: preloadLng,
  container: preloadContainer,
  cruise: preloadCruise,
  drilling: preloadDrilling,
  icebreaker: preloadIcebreaker,
  dredger: preloadDredger,
};

export function preloadSimulationById(id: string): void {
  PRELOADERS_BY_SIMULATION_ID[id]?.();
}
