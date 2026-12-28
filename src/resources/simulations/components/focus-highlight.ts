import * as THREE from 'three';

export const FOCUS_NODE_PATTERNS: Readonly<Record<string, RegExp>> = {
  stabilizers: /stabilizer|^fin_/i,
  'stabilizer-port': /fin_port/i,
  'stabilizer-starboard': /fin_starboard/i,
  pods: /propulsion|amc_out_pod|amc_out_prop|pod_p|pod_s|xl2_pod_|xl2_prop_/i,
  thrusters: /thruster/i,
  'thruster-2': /thruster_2/i,
  derrick: /derrick/i,
  rudders: /rudder|propulsion_rudders|act\.rudder|tj_rudder/i,
  propellers: /propulsion_props|prop_port|prop_starboard|act\.propeller|propulsion\.screw|tj_prop_/i,
  'weapon-gun': /main_gun/i,
  'weapon-vls': /vls_forward|vls_aft/i,
  'weapon-ciws': /ciws_1130|ciws_forward/i,
  'weapon-hq10': /hq10/i,
  'weapon-hangar': /hangar_door/i,
  'lng-tanks': /cargo\.tank\d|cargo_tank_\d_slosh/i,
  'lng-slosh': /slosh/i,
  'cargo-stacks': /^cargo\.instances/i,
  'ice-pods': /^pod_[ps]|^prop_[ps]|xl2_pod_|xl2_prop_/i,
  'ice-skegs': /xl2_ice_skeg/i,
  helicopter: /xl2_heli|heli_main_rotor/i,
  cutter: /tj_cutter|tj-dredge-00[234]/i,
  ladder: /tj_ladder|tj-dredge-001|tj-pipe-001/i,
  spuds: /tj_spud_|tj-spud-|tj_main_carriage|tj-pos-003/i,
  winches: /tj_winch_|tj-winch-/i,
  'winch-port': /tj_winch_port|tj-winch-port/i,
  'winch-starboard': /tj_winch_stbd|tj-winch-stbd/i,
};

const FAULT_GLOW_HEXES = new Set([0xff4d1a, 0xef4444, 0xff2a1a, 0xea580c, 0xff3b1f, 0xff5a1f]);

export const FOCUS_HIGHLIGHT_HEX = 0x22d3ee;

export function matchesFocusNode(obj: THREE.Object3D, focusKey?: string | null): boolean {
  if (!focusKey) return false;
  const pattern = FOCUS_NODE_PATTERNS[focusKey];
  if (!pattern) return false;
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (pattern.test(curr.name || '')) return true;
    curr = curr.parent;
  }
  return false;
}

export function isLikelyFaultGlow(color: THREE.Color, intensity = 1): boolean {
  if (FAULT_GLOW_HEXES.has(color.getHex())) {
    return true;
  }
  return intensity > 0.2 && color.r > 0.72 && color.g < 0.45 && color.b < 0.25;
}

export function extractThrusterId(obj: THREE.Object3D): number | null {
  let curr: THREE.Object3D | null = obj;
  while (curr) {
    const m = /Thruster_(\d+)/i.exec(curr.name || '');
    if (m) return Number(m[1]);
    curr = curr.parent;
  }
  return null;
}

export interface FocusHighlightTargetSlot {
  readonly mat: THREE.MeshStandardMaterial;
  readonly origHex: number;
  readonly origIntensity: number;
}

export interface FocusHighlightEntry {
  readonly mesh: THREE.Mesh;
  readonly origMaterialRef: THREE.Material | THREE.Material[];
  readonly assignedMaterial: THREE.Material | THREE.Material[];
  readonly targets: readonly FocusHighlightTargetSlot[];
  readonly thrusterId: number | null;
  yielded: boolean;
}

export interface FocusHighlightSession {
  readonly entries: readonly FocusHighlightEntry[];
  restoreBaseline: () => void;
  applyPulse: (elapsedSec: number, faultThrusterIds?: readonly number[]) => void;
  dispose: () => void;
}

export interface SavedMaterialVisualState {
  readonly transparent: boolean;
  readonly opacity: number;
  readonly depthWrite: boolean;
}

function collectUsedMaterialIndices(mesh: THREE.Mesh, matCount: number): number[] {
  const groups = mesh.geometry?.groups;
  if (Array.isArray(groups) && groups.length > 0) {
    const seen = new Set<number>();
    const indices: number[] = [];
    for (const group of groups) {
      const idx = group.materialIndex ?? 0;
      if (idx >= 0 && idx < matCount && !seen.has(idx)) {
        seen.add(idx);
        indices.push(idx);
      }
    }
    if (indices.length > 0) return indices;
  }
  return Array.from({ length: matCount }, (_, idx) => idx);
}

function restoreSlotBaseline(slot: FocusHighlightTargetSlot) {
  if (!isLikelyFaultGlow(slot.mat.emissive, slot.mat.emissiveIntensity)) {
    slot.mat.emissive.setHex(slot.origHex);
    slot.mat.emissiveIntensity = slot.origIntensity;
  }
}

/**
 * 为纯代码船模建立多材质安全的高亮会话：
 * - 支持 `THREE.Material[]` 网格按 `geometry.groups` 实际引用槽位全量着色；
 * - 若目标材质被非目标结构共享，则按槽位隔离克隆并在销毁时仅释放克隆体；
 * - 对被船壳 X-Ray 临时透明化的共享材质克隆体恢复不透明状态，并守护故障红橙高光与内部材质替换让渡。
 */
export function createFocusHighlightSession(
  root: THREE.Object3D,
  focusHighlightKey: string | null | undefined,
  savedXRayStates?: WeakMap<THREE.Material, SavedMaterialVisualState>,
): FocusHighlightSession {
  if (!focusHighlightKey) {
    return {
      entries: [],
      restoreBaseline: () => {},
      applyPulse: () => {},
      dispose: () => {},
    };
  }

  // 大面积箱体和罐体的发光直接叠加在线性色彩上。保留脉冲节奏与小型执行器的对比，
  // 同时给有色涂层、舱口和箱号留出亮度空间。
  const focusScale = focusHighlightKey === 'cargo-stacks' ? 0.065
    : focusHighlightKey === 'lng-tanks' ? 0.115
    : ['helicopter', 'derrick', 'ladder', 'weapon-gun'].includes(focusHighlightKey) ? 0.27 : 1;
  const nonTargetMatUsers = new Map<THREE.Material, number>();
  const matchedMeshes: THREE.Mesh[] = [];
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;
    if (matchesFocusNode(obj, focusHighlightKey)) {
      matchedMeshes.push(obj);
    } else {
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for (const m of mats) {
        if (m) nonTargetMatUsers.set(m, (nonTargetMatUsers.get(m) ?? 0) + 1);
      }
    }
  });

  const entries: FocusHighlightEntry[] = [];
  const clonedToDispose: THREE.Material[] = [];
  const clonedMatSet = new Set<THREE.Material>();

  for (const mesh of matchedMeshes) {
    const origMaterialRef = mesh.material;
    const isArrayMat = Array.isArray(origMaterialRef);
    const matList = isArrayMat ? origMaterialRef : [origMaterialRef];
    const activeIndices = collectUsedMaterialIndices(mesh, matList.length);

    const eligibleIndices: number[] = [];
    for (const idx of activeIndices) {
      const m = matList[idx];
      if (!m || !('emissive' in m)) continue;
      const stdMat = m as THREE.MeshStandardMaterial;
      if (isLikelyFaultGlow(stdMat.emissive, stdMat.emissiveIntensity)) continue;
      eligibleIndices.push(idx);
    }
    if (eligibleIndices.length === 0) continue;

    let assignedMaterial: THREE.Material | THREE.Material[] = origMaterialRef;
    const clonedArray = isArrayMat ? origMaterialRef.slice() : null;
    const targets: FocusHighlightTargetSlot[] = [];

    for (const idx of eligibleIndices) {
      const origMat = matList[idx] as THREE.MeshStandardMaterial;
      const isShared = (nonTargetMatUsers.get(origMat) ?? 0) > 0;
      let targetMat = origMat;
      if (isShared) {
        targetMat = origMat.clone();
        const savedXRay = savedXRayStates?.get(origMat);
        if (savedXRay) {
          targetMat.transparent = savedXRay.transparent;
          targetMat.opacity = savedXRay.opacity;
          targetMat.depthWrite = savedXRay.depthWrite;
          targetMat.needsUpdate = true;
        }
        clonedToDispose.push(targetMat);
        clonedMatSet.add(targetMat);
        if (clonedArray) {
          clonedArray[idx] = targetMat;
        } else {
          assignedMaterial = targetMat;
        }
      }
      targets.push({
        mat: targetMat,
        origHex: origMat.emissive.getHex(),
        origIntensity: origMat.emissiveIntensity,
      });
    }

    if (clonedArray && clonedArray.some((m, idx) => m !== matList[idx])) {
      assignedMaterial = clonedArray;
      mesh.material = clonedArray;
    } else if (!isArrayMat && assignedMaterial !== origMaterialRef) {
      mesh.material = assignedMaterial;
    }

    entries.push({
      mesh,
      origMaterialRef,
      assignedMaterial,
      targets,
      thrusterId: extractThrusterId(mesh),
      yielded: false,
    });
  }

  return {
    entries,
    restoreBaseline() {
      for (const entry of entries) {
        if (entry.yielded) continue;
        for (const slot of entry.targets) {
          restoreSlotBaseline(slot);
        }
      }
    },
    applyPulse(elapsedSec: number, faultThrusterIds?: readonly number[]) {
      if (entries.length === 0) return;
      const faultThrusters = faultThrusterIds && faultThrusterIds.length > 0 ? new Set(faultThrusterIds) : null;
      const pulse = focusScale * (0.72 + 0.58 * (0.5 + 0.5 * Math.sin(elapsedSec * 5.2)));
      for (const entry of entries) {
        if (entry.yielded) continue;
        if (entry.mesh.material !== entry.assignedMaterial) {
          entry.yielded = true;
          continue;
        }
        if (entry.thrusterId !== null && faultThrusters?.has(entry.thrusterId)) {
          continue;
        }
        for (const slot of entry.targets) {
          if (isLikelyFaultGlow(slot.mat.emissive, slot.mat.emissiveIntensity)) {
            continue;
          }
          slot.mat.emissive.setHex(FOCUS_HIGHLIGHT_HEX);
          slot.mat.emissiveIntensity = pulse;
        }
      }
    },
    dispose() {
      for (const entry of entries) {
        if (entry.yielded) continue;
        if (entry.assignedMaterial !== entry.origMaterialRef) {
          if (entry.mesh.material === entry.assignedMaterial) {
            entry.mesh.material = entry.origMaterialRef;
          }
        }
        for (const slot of entry.targets) {
          if (!clonedMatSet.has(slot.mat)) {
            restoreSlotBaseline(slot);
          }
        }
      }
      for (const clonedMat of clonedToDispose) {
        clonedMat.dispose();
      }
    },
  };
}
