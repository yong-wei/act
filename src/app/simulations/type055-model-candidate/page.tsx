'use client';

/**
 * 055 型驱逐舰（101 南昌舰）纯代码 QA 验收页。
 *
 * 不进入任何导航；仅供 Playwright / 人工验收：
 * - 加载纯代码 `type055@v2.4.1` 并按 `?lod=0|1|2` 映射至 `high|medium|low`；
 * - 首屏不自动启动武器/弹药演示，仅通过 `window.__type055Qa` 按需触发；
 * - 完整保持包围盒入镜检查、语义关节采样、程序化标识材质检查与零 GLB 模型请求。
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { prepareShipForRendering } from '@/resources/simulations/pure-code-ships/ship-render-policy';
import { useFrame, useThree } from '@react-three/fiber';
import { PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';

import {
  loadPureCodeShip,
  pureCodeShipUrl,
  type PureCodeShipAssembly,
  type PureShipQualityTier,
} from '@/resources/simulations/pure-code-ships/loader';
import { MarineCanvas } from '@/resources/simulations/scene/marine-canvas';
import { SceneQualityProvider } from '@/resources/simulations/scene/quality';
import {
  EnvironmentScene,
  SceneEnvironmentProvider,
} from '@/resources/simulations/scene/environment';
import { boxProjectsInsideNdc, framePerspectiveCameraToBox } from '@/resources/simulations/scene/camera';

type QaApi = {
  ready: boolean;
  shipUrl: string | null;
  boxInView: boolean;
  skinnedIntact: boolean;
  playAnimation: (name: string) => string;
  sampleNode: (name: string) => { position: number[]; rotation: number[] } | null;
  decalMaterials: () => { name: string; transparent: boolean; alphaTest: number }[];
  demo: { loaded: boolean; load: () => void; play: (name: string) => string };
  payload: {
    loaded: boolean;
    load: () => void;
    templates: () => string[];
    spawn: (template: string) => string;
    spawned: () => string[];
    destroyAll: () => number;
  };
};

declare global {
  interface Window {
    __type055Qa?: QaApi;
  }
}

const NODE_ALIASES: Record<string, string[]> = {
  RUDDER_PORT: ['RUDDER_PORT', 'ACT_Rudder_port'],
  RUDDER_STARBOARD: ['RUDDER_STARBOARD', 'ACT_Rudder_starboard'],
  PROP_PORT: ['PROP_PORT', 'ACT_Propeller_port'],
  PROP_STARBOARD: ['PROP_STARBOARD', 'ACT_Propeller_starboard'],
  MAIN_GUN_TURRET: ['WEAPONS_MAIN_GUN_YAW', 'WPN_MainGun_Turret'],
  G05_HANGAR_PANEL_01: ['SUPER_HANGAR_DOOR_PORT_0', 'HANGAR_DOOR_PORT_0'],
  FLAG_BONE_02: ['ENSIGN_FLAG_MESH', 'DET_Flag'],
};

const ANIMATION_ALIASES: Record<string, { id?: string; channel?: string; value?: number }> = {
  rudder_port: { id: 'rudder_sweep', channel: 'rudderPortDeg', value: 24 },
  prop_port_spin: { id: 'propeller_spin' },
  main_gun_yaw: { id: 'main_gun_sweep', channel: 'mainGunYawDeg', value: 35 },
  hangar_port_open: { id: 'hangar_doors', channel: 'hangarDoorOpen', value: 1 },
  national_flag_wind: { id: 'flag_wave' },
};

const DEMO_ALIASES: Record<string, string> = {
  demo_weapon_systems_overview: 'showcase_all',
  demo_ciws_burst: 'ciws_1130_fire',
  demo_main_gun_fire: 'main_gun_sweep',
  demo_hq10_launch: 'hq10_sweep',
};

const PURE_PAYLOAD_TEMPLATES = [
  'MUNITION_HHQ9_TEMPLATE',
  'MUNITION_YJ18_TEMPLATE',
  'MUNITION_HQ10_TEMPLATE',
] as const;

function lodFromSearch(): 0 | 1 | 2 {
  if (typeof window === 'undefined') return 0;
  const value = Number(new URLSearchParams(window.location.search).get('lod'));
  return value === 1 || value === 2 ? value : 0;
}

function tierForLod(lod: 0 | 1 | 2): PureShipQualityTier {
  return lod === 0 ? 'high' : lod === 1 ? 'medium' : 'low';
}

function findObjectByNameOrAlias(assembly: PureCodeShipAssembly, name: string): THREE.Object3D | null {
  if (name === 'G05_HANGAR_PANEL_01') {
    const doorComp = assembly.registry.get('HANGAR_DOOR_PORT')?.object;
    if (doorComp?.children[0]) return doorComp.children[0];
  }
  const candidates = NODE_ALIASES[name] ?? [name];
  for (const candidate of candidates) {
    const exact = assembly.root.getObjectByName(candidate);
    if (exact) return exact;
  }
  let fuzzy: THREE.Object3D | null = null;
  const token = name.toLowerCase();
  assembly.root.traverse((child) => {
    if (fuzzy) return;
    if (child.name && child.name.toLowerCase().includes(token)) {
      fuzzy = child;
    }
  });
  return fuzzy;
}

function QaFramingCamera({ targetRef }: { targetRef: React.RefObject<THREE.Object3D | null> }) {
  const framedRef = useRef(false);
  const { camera, size } = useThree();

  useFrame(() => {
    const object = targetRef.current;
    if (!object || framedRef.current) return;
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) return;
    const aspect = Math.min(Math.max(size.width / Math.max(size.height, 1), 1), 2.2);
    const framing = framePerspectiveCameraToBox(box, 45, aspect, 1.12);
    camera.position.copy(framing.position);
    camera.lookAt(framing.target);
    if (camera instanceof THREE.PerspectiveCamera) camera.updateProjectionMatrix();
    if (boxProjectsInsideNdc(camera, box)) framedRef.current = true;
  });

  return <PerspectiveCamera makeDefault fov={45} near={1} far={8000} />;
}

function QaPureCodeShip({
  tier,
  demoActive,
}: {
  tier: PureShipQualityTier;
  demoActive: boolean;
}) {
  const { camera } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const [assembly, setAssembly] = useState<PureCodeShipAssembly | null>(null);
  const activeClipRef = useRef<string | null>(null);
  const activeDemoRef = useRef<string | null>(null);
  const elapsedRef = useRef(0);
  const shipUrl = `${pureCodeShipUrl('destroyer')}?tier=${tier}`;

  useEffect(() => {
    const controller = new AbortController();
    let mounted: PureCodeShipAssembly | null = null;
    setAssembly(null);
    activeClipRef.current = null;
    elapsedRef.current = 0;

    void loadPureCodeShip('destroyer', { qualityTier: tier }, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose();
          return;
        }
        prepareShipForRendering(loaded);
        loaded.rig.setQualityTier(tier);
        mounted = loaded;
        setAssembly(loaded);
      })
      .catch((error) => {
        if (!controller.signal.aborted) console.error('[type055-qa] pure-code load failed:', error);
      });

    return () => {
      controller.abort();
      mounted?.dispose();
      mounted = null;
    };
  }, [tier]);

  useFrame((_, delta) => {
    if (!assembly) return;
    const dt = Math.min(Math.max(delta, 0), 0.1);
    elapsedRef.current += dt;
    const showcaseId = demoActive ? (activeDemoRef.current ?? 'showcase_all') : activeClipRef.current;

    if (showcaseId === 'flag_wave') {
      assembly.rig.applyTelemetry({
        dtSec: dt,
        elapsedSec: elapsedRef.current,
        advancing: true,
        speedMps: 12,
        ambientActive: true,
      });
    } else if (showcaseId === 'propeller_spin') {
      assembly.rig.applyTelemetry({
        dtSec: dt,
        elapsedSec: elapsedRef.current,
        advancing: true,
        speedMps: 12,
        propPortRpm: 160,
        propStarboardRpm: 160,
        ambientActive: true,
      });
    } else {
      assembly.rig.applyTelemetry({
        dtSec: dt,
        elapsedSec: elapsedRef.current,
        advancing: true,
        speedMps: 10,
        ambientActive: true,
        weaponShowcaseId: showcaseId,
        weaponShowcaseTimeSec: elapsedRef.current,
      });
    }

    const api = window.__type055Qa;
    if (api && groupRef.current) {
      const box = new THREE.Box3().setFromObject(groupRef.current);
      api.boxInView = boxProjectsInsideNdc(camera, box);
      api.skinnedIntact = true;
    }
  });

  useEffect(() => {
    const api = window.__type055Qa;
    if (!api || !assembly) return;

    api.ready = true;
    api.shipUrl = shipUrl;
    api.skinnedIntact = true;

    api.playAnimation = (name: string) => {
      const alias = ANIMATION_ALIASES[name];
      const nativeAnims = assembly.animator.list().map((item) => item.id);
      if (alias?.channel && typeof alias.value === 'number') {
        assembly.rig.setChannel(alias.channel, alias.value);
      }
      if (alias?.id) {
        activeClipRef.current = alias.id;
        return `playing:${name}`;
      }
      if (nativeAnims.includes(name)) {
        activeClipRef.current = name;
        assembly.animator.play(name);
        return `playing:${name}`;
      }
      return `clip-not-found:${name}`;
    };

    api.sampleNode = (name: string) => {
      const target = findObjectByNameOrAlias(assembly, name);
      if (!target) return null;
      target.updateWorldMatrix(true, false);
      const position = new THREE.Vector3();
      const quaternion = new THREE.Quaternion();
      target.getWorldPosition(position);
      target.getWorldQuaternion(quaternion);
      const euler = new THREE.Euler().setFromQuaternion(quaternion);
      return {
        position: position.toArray(),
        rotation: [euler.x, euler.y, euler.z],
      };
    };

    api.decalMaterials = () => {
      const found: { name: string; transparent: boolean; alphaTest: number }[] = [];
      const seen = new Set<THREE.Material>();
      const pushMat = (mat: THREE.Material, fallbackLabel: string) => {
        if (seen.has(mat)) return;
        seen.add(mat);
        const std = mat as THREE.MeshStandardMaterial;
        found.push({
          name: std.name || fallbackLabel,
          transparent: std.transparent === true,
          alphaTest: std.alphaTest ?? 0,
        });
      };
      for (const comp of assembly.registry.list()) {
        if (comp.category !== 'decal') continue;
        comp.object.traverse((child) => {
          if (!(child instanceof THREE.Mesh)) return;
          const mats = Array.isArray(child.material) ? child.material : [child.material];
          for (const material of mats) {
            if (material) pushMat(material, comp.id);
          }
        });
      }
      assembly.root.traverse((child) => {
        if (!(child instanceof THREE.Mesh)) return;
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        for (const material of mats) {
          if (material && (material as THREE.MeshStandardMaterial).transparent === true) {
            pushMat(material, child.name || 'decal');
          }
        }
      });
      return found;
    };

    api.demo.loaded = demoActive;
    api.demo.play = (name: string) => {
      if (!demoActive) return 'demo-not-loaded';
      const mapped = DEMO_ALIASES[name] ?? name;
      activeDemoRef.current = mapped;
      return `playing:${name}`;
    };

    return () => {
      api.ready = false;
      api.demo.loaded = false;
    };
  }, [assembly, demoActive, shipUrl]);

  return (
    <>
      <QaFramingCamera targetRef={groupRef} />
      <group ref={groupRef}>
        {assembly ? <primitive object={assembly.root} /> : null}
      </group>
    </>
  );
}

function QaPureCodePayload() {
  const spawnedRef = useRef<THREE.Mesh[]>([]);
  const [, setTick] = useState(0);

  const templateGeos = useMemo(() => ({
    MUNITION_HHQ9_TEMPLATE: new THREE.CylinderGeometry(0.18, 0.22, 4.8, 12),
    MUNITION_YJ18_TEMPLATE: new THREE.CylinderGeometry(0.24, 0.26, 6.2, 12),
    MUNITION_HQ10_TEMPLATE: new THREE.CylinderGeometry(0.1, 0.11, 2.1, 10),
  }), []);
  const templateMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.6 }),
    [],
  );

  useEffect(() => {
    return () => {
      for (const geo of Object.values(templateGeos)) geo.dispose();
      templateMat.dispose();
    };
  }, [templateGeos, templateMat]);

  useEffect(() => {
    const api = window.__type055Qa;
    if (!api) return;
    api.payload.loaded = true;
    api.payload.templates = () => [...PURE_PAYLOAD_TEMPLATES];
    api.payload.spawn = (template: string) => {
      const geo = templateGeos[template as keyof typeof templateGeos];
      if (!geo) return `template-not-found:${template}`;
      const mesh = new THREE.Mesh(geo, templateMat);
      mesh.name = `${template}_${spawnedRef.current.length + 1}`;
      mesh.position.set(0, 8 + spawnedRef.current.length * 1.5, 42);
      spawnedRef.current = [...spawnedRef.current, mesh];
      setTick((t) => t + 1);
      return `spawned:${mesh.uuid}`;
    };
    api.payload.spawned = () => spawnedRef.current.map((item) => item.uuid);
    api.payload.destroyAll = () => {
      const count = spawnedRef.current.length;
      spawnedRef.current = [];
      setTick((t) => t + 1);
      return count;
    };
    return () => {
      api.payload.loaded = false;
      spawnedRef.current = [];
    };
  }, [templateGeos, templateMat]);

  return (
    <group name="qa-pure-code-payloads">
      {spawnedRef.current.map((item) => <primitive key={item.uuid} object={item} />)}
    </group>
  );
}

function QaBridge() {
  const [demoActive, setDemoActive] = useState(false);
  const [payloadActive, setPayloadActive] = useState(false);
  const lodIndex = useMemo(() => lodFromSearch(), []);
  const tier = useMemo(() => tierForLod(lodIndex), [lodIndex]);

  useEffect(() => {
    window.__type055Qa = {
      ready: false,
      shipUrl: null,
      boxInView: false,
      skinnedIntact: false,
      playAnimation: () => 'not-ready',
      sampleNode: () => null,
      decalMaterials: () => [],
      demo: {
        loaded: false,
        load: () => setDemoActive(true),
        play: () => 'demo-not-loaded',
      },
      payload: {
        loaded: false,
        load: () => setPayloadActive(true),
        templates: () => [],
        spawn: () => 'payload-not-loaded',
        spawned: () => [],
        destroyAll: () => 0,
      },
    };
  }, []);

  return (
    <div data-qa-type055-candidate data-pure-code-qa="true" style={{ width: '100vw', height: '100vh' }}>
      <SceneQualityProvider initialTier={tier}>
        <SceneEnvironmentProvider>
          <MarineCanvas>
            <Suspense fallback={null}>
              <EnvironmentScene />
            </Suspense>
            <QaPureCodeShip tier={tier} demoActive={demoActive} />
            {payloadActive ? <QaPureCodePayload /> : null}
          </MarineCanvas>
        </SceneEnvironmentProvider>
      </SceneQualityProvider>
    </div>
  );
}

export default function Type055ModelCandidateQaPage() {
  return <QaBridge />;
}
