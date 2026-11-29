import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import path from 'node:path';

import {
  CONTAINER_DIRECTOR_SCRIPTS,
  CRUISE_DIRECTOR_SCRIPTS,
  DESTROYER_DIRECTOR_SCRIPTS,
  DREDGER_DIRECTOR_SCRIPTS,
  DRILLING_DIRECTOR_SCRIPTS,
  ICEBREAKER_DIRECTOR_SCRIPTS,
  LNG_DIRECTOR_SCRIPTS,
  evaluateDirectorTimeline,
  getStepDirectorScript,
  resolveDirectorShotFrame,
  resolveShipLocalWorldPoint,
  type DirectorKeyframe,
} from '../scene/camera/step-director';
import {
  DEFAULT_CAMERA_HULL_MARGIN_M,
  evaluateHullSdf,
  getVesselHullCollider,
  resolveLocalHullClearance,
  resolveWorldHullClearance,
  sampleSafeLocalTrajectory,
  worldToShipLocalOffset,
} from '../scene/camera/hull-collision-bounds';
import { SCENE_CAMERA_SHOTS } from '../scene/camera/camera-shots';
import { VESSEL_COURSES, type VesselCourseKey } from '../experiments/course-catalog';
import { platformHeadingToSceneRad } from '../scene/heading';
import { shouldShowOnboardingTour } from '../components/simulation-onboarding-tour';
import { CURATED_STEP_HINTS } from '../components/simulation-step-hint-catalog';
import { buildStepTaskHintSummary } from '../components/simulation-step-hint-context';
import {
  createFocusHighlightSession,
  FOCUS_HIGHLIGHT_HEX,
} from '../components/focus-highlight';
import { resolvePureCodeShipId } from '../pure-code-ships/loader';
import { createPureShipById } from '../pure-code-ships/v2.1.0/runtime/index.mjs';

const ROOT = process.cwd();

describe('step director engine and 2-vessel 20-step choreography', () => {
  it('provides distinct cinematic hero intros and complete 20-step scripts for cruise and drilling', () => {
    expect(CRUISE_DIRECTOR_SCRIPTS).toHaveLength(20);
    expect(DRILLING_DIRECTOR_SCRIPTS).toHaveLength(20);

    const cruiseHero = getStepDirectorScript('cruise', 1)!.heroIntroShots;
    const drillingHero = getStepDirectorScript('drilling', 1)!.heroIntroShots;
    expect(cruiseHero.length).toBeGreaterThanOrEqual(3);
    expect(drillingHero.length).toBeGreaterThanOrEqual(3);
    // 每船电影级开场首帧构图、视场角与水下透视策略显著不同
    expect(cruiseHero[0].camera.alongM).not.toBe(drillingHero[0].camera.alongM);
    expect(cruiseHero[0].fovDeg).not.toBe(drillingHero[0].fovDeg);
    expect(cruiseHero[0].waterCutaway).not.toBe(drillingHero[0].waterCutaway);

    for (let seq = 1; seq <= 20; seq += 1) {
      const cruiseScript = getStepDirectorScript('cruise', seq);
      const drillingScript = getStepDirectorScript('drilling', seq);
      expect(cruiseScript?.stepSeq).toBe(seq);
      expect(cruiseScript?.runShots.length).toBeGreaterThanOrEqual(1);
      expect(cruiseScript?.closeupShot.focusHighlightKey).toBeTruthy();
      expect(drillingScript?.stepSeq).toBe(seq);
      expect(drillingScript?.runShots.length).toBeGreaterThanOrEqual(1);
      expect(drillingScript?.closeupShot.focusHighlightKey).toBeTruthy();
    }

    expect(getStepDirectorScript('cruise', 19)?.eventBeats?.['fin-fault']?.length).toBeGreaterThanOrEqual(2);
    expect(getStepDirectorScript('drilling', 15)?.eventBeats?.['t2-fault']?.length).toBeGreaterThanOrEqual(2);
    expect(getStepDirectorScript('drilling', 19)?.eventBeats?.['eds-active']?.length).toBeGreaterThanOrEqual(1);
  });

  it('transforms ship-local offsets consistently with platform NED heading', () => {
    const northSceneRad = platformHeadingToSceneRad(0);
    const bowNorth = resolveShipLocalWorldPoint({ x: 100, z: -50 }, northSceneRad, {
      alongM: 40,
      acrossM: 0,
      heightM: 5,
    });
    expect(bowNorth.x).toBeCloseTo(140, 5);
    expect(bowNorth.y).toBeCloseTo(5, 5);
    expect(bowNorth.z).toBeCloseTo(-50, 5);

    const starboardEast = resolveShipLocalWorldPoint({ x: 100, z: -50 }, northSceneRad, {
      alongM: 0,
      acrossM: 20,
      heightM: -7,
    });
    expect(starboardEast.x).toBeCloseTo(100, 5);
    expect(starboardEast.y).toBeCloseTo(-7, 5);
    expect(starboardEast.z).toBeCloseTo(-30, 5);

    const frame = resolveDirectorShotFrame(getStepDirectorScript('cruise', 1)!.closeupShot, { x: 0, z: 0 }, northSceneRad);
    expect(Number.isFinite(frame.position.x)).toBe(true);
    expect(Number.isFinite(frame.target.z)).toBe(true);
  });

  it('evaluates smooth FOV, focus highlight, underwater cutaway transitions and completion', () => {
    const script = getStepDirectorScript('cruise', 1)!;
    const startFrame = {
      position: new THREE.Vector3(-400, 200, 400),
      target: new THREE.Vector3(0, 0, 0),
    };
    const mid = evaluateDirectorTimeline({
      keyframes: script.runShots,
      elapsedSec: 1.8,
      startFrame,
      startFovDeg: 60,
      shipPos: { x: 0, z: 0 },
      headingSceneRad: platformHeadingToSceneRad(0),
    });
    expect(mid.completed).toBe(false);
    expect(mid.visual.active).toBe(true);
    expect(mid.visual.waterCutaway).toBe(true);
    expect(mid.visual.focusHighlightKey).toBe('stabilizers');
    expect(mid.visual.fovDeg).toBeCloseTo(42, 1);

    const end = evaluateDirectorTimeline({
      keyframes: script.runShots,
      elapsedSec: 99,
      startFrame,
      shipPos: { x: 0, z: 0 },
      headingSceneRad: platformHeadingToSceneRad(0),
    });
    expect(end.completed).toBe(true);
    expect(end.visual.active).toBe(false);
  });

  it('gates first-visit onboarding spotlight cleanly and supports replay and query opt-out', () => {
    expect(shouldShowOnboardingTour({ storageValue: null, search: '' })).toBe(true);
    expect(shouldShowOnboardingTour({ storageValue: '1', search: '' })).toBe(false);
    expect(shouldShowOnboardingTour({ storageValue: null, search: '?onboarding=0' })).toBe(false);
    expect(shouldShowOnboardingTour({ storageValue: '1', search: '?onboarding=1' })).toBe(true);
    expect(shouldShowOnboardingTour({ storageValue: '1', search: '?onboarding=0', forceReplay: true })).toBe(true);
  });

  it('wires teaching menu switches, focus highlights, closeup view, and user-interrupt hooks safely', () => {
    const controller = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/camera/stay-put-camera-controller.tsx'),
      'utf8',
    );
    expect(controller).toContain("dState.phase = 'interrupted'");
    expect(controller).toContain("dState.phase = 'holding_run'");
    expect(controller).toContain("dState.phase = 'returning'");
    expect(controller).toContain('if (!directorIsRunning) {\n        sequence.push(RETURN_TO_STANDARD_SHOT);');
    expect(controller).toContain('handlePointerDown');
    expect(controller).toContain('handleWheel');
    expect(controller).toContain("view === 'closeup'");

    const annotations = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/annotations/annotations-state.tsx'),
      'utf8',
    );
    expect(annotations).toContain('data-water-cutaway-toggle');
    expect(annotations).toContain('data-hull-xray-toggle');
    expect(annotations).toContain('data-force-vectors-toggle');
    expect(annotations).toContain('data-director-camera-toggle');
    expect(annotations).toContain('data-onboarding-replay');

    const waterMat = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/water/comparison-water-material.ts'),
      'utf8',
    );
    expect(waterMat).not.toMatch(/\b(rk4|runge|euler|tustin|stepper)\b|integrate\(/i);
    expect(waterMat).not.toContain('ShaderMaterial');

    const focusSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/components/focus-highlight.ts'),
      'utf8',
    );
    expect(focusSrc).toContain('0xff3b1f');
    expect(focusSrc).toContain('0xff5a1f');
    expect(focusSrc).toContain('nonTargetMatUsers');
    expect(focusSrc).toContain('entry.yielded = true');

    const sceneSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/components/pure-code-ship-scene.tsx'),
      'utf8',
    );
    expect(sceneSrc).toContain('createFocusHighlightSession');
    expect(sceneSrc).not.toContain('ShaderMaterial');

    const cruiseSimSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/simulations/cruise-simulation.tsx'),
      'utf8',
    );
    expect(cruiseSimSrc).toContain('minDistance={10}');
    expect(cruiseSimSrc).not.toMatch(/\b(rk4|runge|euler|tustin|stepper)\b|integrate\(/i);

    const drillingSimSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/simulations/drilling-simulation.tsx'),
      'utf8',
    );
    expect(drillingSimSrc).toContain('minDistance={10}');

    expect(controller).toContain("if (dState.phase === 'hero')");
    const oceanSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/water/shared-ocean-surface.tsx'),
      'utf8',
    );
    expect(oceanSrc).toContain('lastSeeThroughRef.current = null');

    const onboardingSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/components/simulation-onboarding-tour.tsx'),
      'utf8',
    );
    expect(onboardingSrc).not.toContain("'[data-simulation-mission-tracker]', '[data-simulation-local-panel=\"left\"]'");
  });

  it('highlights all geometry-group materials on multi-material stabilizer fins without bleeding onto hull', () => {
    const amc = createPureShipById('adora-magic-city');
    try {
      const hullMesh = amc.root.getObjectByName('Hull') as THREE.Mesh | undefined;
      const finPortFoil = amc.root.getObjectByName('FIN_PORT_FOIL') as THREE.Mesh;
      const finStbdFoil = amc.root.getObjectByName('FIN_STARBOARD_FOIL') as THREE.Mesh;
      expect(finPortFoil).toBeDefined();
      expect(finStbdFoil).toBeDefined();
      expect(Array.isArray(finPortFoil.material)).toBe(true);

      const session = createFocusHighlightSession(amc.root, 'stabilizers');
      expect(session.entries.length).toBeGreaterThanOrEqual(2);
      session.applyPulse(0.4);

      const portMats = finPortFoil.material as THREE.MeshStandardMaterial[];
      const stbdMats = finStbdFoil.material as THREE.MeshStandardMaterial[];
      const usedIndices = Array.from(
        new Set(finPortFoil.geometry.groups.map((g) => g.materialIndex ?? 0)),
      );
      expect(usedIndices.length).toBeGreaterThanOrEqual(2);
      expect(portMats.length).toBe(usedIndices.length);
      for (const idx of usedIndices) {
        expect(portMats[idx].emissive.getHex()).toBe(FOCUS_HIGHLIGHT_HEX);
        expect(portMats[idx].emissiveIntensity).toBeGreaterThanOrEqual(0.72);
        expect(stbdMats[idx].emissive.getHex()).toBe(FOCUS_HIGHLIGHT_HEX);
      }
      if (hullMesh) {
        const hullMats = Array.isArray(hullMesh.material) ? hullMesh.material : [hullMesh.material];
        for (const m of hullMats) {
          if (m && 'emissive' in m) {
            expect((m as THREE.MeshStandardMaterial).emissive.getHex()).toBe(0x000000);
          }
        }
      }

      session.restoreBaseline();
      for (const idx of usedIndices) {
        expect(portMats[idx].emissive.getHex()).toBe(0x000000);
        expect(portMats[idx].emissiveIntensity).toBe(1);
      }

      session.dispose();
      expect(Array.isArray(finPortFoil.material)).toBe(true);
    } finally {
      amc.dispose();
    }
  });

  it('highlights Thruster_2 selectively on hysy981 and yields when thruster fault is active', () => {
    const hysy = createPureShipById('hysy981-blender');
    try {
      const session = createFocusHighlightSession(hysy.root, 'thruster-2');
      expect(session.entries.length).toBeGreaterThan(0);
      expect(session.entries.every((e) => e.thrusterId === 2)).toBe(true);

      session.applyPulse(0.5);
      for (const entry of session.entries) {
        for (const slot of entry.targets) {
          expect(slot.mat.emissive.getHex()).toBe(FOCUS_HIGHLIGHT_HEX);
          expect(slot.mat.emissiveIntensity).toBeGreaterThanOrEqual(0.72);
        }
      }

      session.restoreBaseline();
      session.applyPulse(0.5, [2]);
      for (const entry of session.entries) {
        for (const slot of entry.targets) {
          expect(slot.mat.emissive.getHex()).toBe(slot.origHex);
          expect(slot.mat.emissiveIntensity).toBe(slot.origIntensity);
        }
      }
      session.dispose();
    } finally {
      hysy.dispose();
    }
  });

  it('aligns cruise steps 2/5/6 to bow horizon and steps 3/7/8/19 and drilling t2-fault to calibrated closeups', () => {
    for (const seq of [2, 5, 6]) {
      const s = getStepDirectorScript('cruise', seq)!;
      expect(s.runShots[0].camera.alongM).toBeGreaterThan(200);
      expect(s.runShots[0].waterCutaway).toBe(false);
    }
    for (const seq of [1, 3, 4, 7, 8, 9, 10, 14, 19]) {
      const s = getStepDirectorScript('cruise', seq)!;
      const shot = s.runShots[0];
      const dist = Math.hypot(
        shot.camera.alongM - (-15.25),
        shot.camera.acrossM - 20.19,
        shot.camera.heightM - (-5.6),
      );
      expect(dist).toBeLessThan(18);
    }
    const faultBeats = getStepDirectorScript('cruise', 19)!.eventBeats!['fin-fault'];
    expect(faultBeats[0].target.acrossM).toBeCloseTo(-20.2, 1);
    expect(faultBeats[1].target.acrossM).toBeCloseTo(20.2, 1);

    const t2Beat = getStepDirectorScript('drilling', 15)!.eventBeats!['t2-fault'][0];
    expect(t2Beat.target.alongM).toBeCloseTo(46.4, 1);
    expect(t2Beat.target.acrossM).toBeCloseTo(34.8, 1);
    expect(t2Beat.target.heightM).toBeCloseTo(-21.48, 2);
  });

  it('guarantees bidirectional local/world transforms, hull clearance push-out, hollow-gap preservation, and zero-clipping 20-step trajectories', () => {
    const shipPos = { x: 142.5, z: -87.3 };
    for (const deg of [0, 37, 145, -62]) {
      const hRad = platformHeadingToSceneRad(deg);
      const local = { alongM: -18.4, acrossM: 29.7, heightM: -6.2 };
      const world = resolveShipLocalWorldPoint(shipPos, hRad, local);
      const back = worldToShipLocalOffset(world, shipPos, hRad);
      expect(back.alongM).toBeCloseTo(local.alongM, 5);
      expect(back.acrossM).toBeCloseTo(local.acrossM, 5);
      expect(back.heightM).toBeCloseTo(local.heightM, 5);
    }

    // 7 艘船碰撞包络全部可用且结构完整
    for (const courseKey of Object.keys(VESSEL_COURSES) as VesselCourseKey[]) {
      const col = getVesselHullCollider(courseKey);
      expect(col.primitives.length).toBeGreaterThanOrEqual(1);
      expect(col.overallMaxAlongM).toBeGreaterThan(col.overallMinAlongM);
    }

    const cruiseCol = getVesselHullCollider('cruise');
    const drillingCol = getVesselHullCollider('drilling');

    // 内部点被严格外推出至 marginM 以上
    for (const p of [
      { alongM: 0, acrossM: 0, heightM: 0 },
      { alongM: 0, acrossM: 0, heightM: 35 },
    ]) {
      const res = resolveLocalHullClearance(cruiseCol, p);
      expect(res.adjusted).toBe(true);
      expect(evaluateHullSdf(cruiseCol, res.point).distance).toBeGreaterThanOrEqual(
        DEFAULT_CAMERA_HULL_MARGIN_M - 0.05,
      );
    }
    for (const p of [
      { alongM: 0, acrossM: 28, heightM: -14 },
      { alongM: 0, acrossM: 0, heightM: 18 },
    ]) {
      const res = resolveLocalHullClearance(drillingCol, p);
      expect(res.adjusted).toBe(true);
      expect(evaluateHullSdf(drillingCol, res.point).distance).toBeGreaterThanOrEqual(
        DEFAULT_CAMERA_HULL_MARGIN_M - 0.05,
      );
    }
    // 981 立柱间海面中空区不应被误判为碰撞体内部
    const airGap = resolveLocalHullClearance(drillingCol, { alongM: 0, acrossM: 0, heightM: 0 });
    expect(airGap.adjusted).toBe(false);

    // 邮轮第 19 步左鳍 (-29.5) -> 右鳍 (+29.5) 水下跨舷应平滑经由船底龙骨下方潜越而不穿船壳
    const midKeel = sampleSafeLocalTrajectory(
      { alongM: -4.5, acrossM: -29.5, heightM: -6.4 },
      { alongM: -4.5, acrossM: 29.5, heightM: -6.4 },
      0.5,
      cruiseCol,
    );
    expect(midKeel.heightM).toBeLessThan(-12);
    expect(evaluateHullSdf(cruiseCol, midKeel).distance).toBeGreaterThanOrEqual(
      DEFAULT_CAMERA_HULL_MARGIN_M - 0.05,
    );

    // 全时序离散扫描 cruise & drilling 全部 20 步开场、runShots、closeupShot 与 eventBeats
    const heading0 = platformHeadingToSceneRad(0);
    const origin = { x: 0, z: 0 };
    const sampleSeqZeroClip = (
      courseKey: 'cruise' | 'drilling',
      keyframes: readonly DirectorKeyframe[],
      startFrame: { position: THREE.Vector3; target: THREE.Vector3 },
      collider: ReturnType<typeof getVesselHullCollider>,
    ) => {
      const totalSec = keyframes.reduce(
        (sum, kf) => sum + Math.max(0.2, kf.durationSec) + Math.max(0, kf.holdSec ?? 0),
        0,
      );
      const standard = SCENE_CAMERA_SHOTS.chase.frame({
        shipX: origin.x,
        shipZ: origin.z,
        headingRad: heading0,
        shipLength: courseKey === 'cruise' ? 323.6 : 114.07,
      });
      for (let t = 0; t <= totalSec + 0.01; t += 0.05) {
        const res = evaluateDirectorTimeline({
          keyframes,
          elapsedSec: Math.min(t, totalSec),
          startFrame,
          shipPos: origin,
          headingSceneRad: heading0,
          resolveStandardFrame: () => standard,
          hullCollider: collider,
        });
        if (!res.visual.allowInterior) {
          const loc = worldToShipLocalOffset(res.frame.position, origin, heading0);
          expect(
            evaluateHullSdf(collider, loc).distance,
            `${courseKey} trajectory clipped hull at t=${t.toFixed(2)}`,
          ).toBeGreaterThanOrEqual(DEFAULT_CAMERA_HULL_MARGIN_M - 0.05);
        }
      }
    };

    const allCourseKeys = Object.keys(VESSEL_COURSES) as VesselCourseKey[];
    expect(DESTROYER_DIRECTOR_SCRIPTS).toHaveLength(20);
    expect(LNG_DIRECTOR_SCRIPTS).toHaveLength(20);
    expect(CONTAINER_DIRECTOR_SCRIPTS).toHaveLength(20);
    expect(ICEBREAKER_DIRECTOR_SCRIPTS).toHaveLength(20);
    expect(DREDGER_DIRECTOR_SCRIPTS).toHaveLength(20);

    const shipLoa: Record<VesselCourseKey, number> = {
      destroyer: 180,
      lng: 299,
      container: 399.9,
      cruise: 323.6,
      drilling: 114.07,
      icebreaker: 122.5,
      dredger: 120,
    };

    for (const courseKey of allCourseKeys) {
      const collider = getVesselHullCollider(courseKey);
      const shipLen = shipLoa[courseKey];
      const chaseStart = SCENE_CAMERA_SHOTS.chase.frame({
        shipX: 0,
        shipZ: 0,
        headingRad: heading0,
        shipLength: shipLen,
      });
      const firstScript = getStepDirectorScript(courseKey, 1)!;
      expect(firstScript.heroIntroShots.length).toBeGreaterThanOrEqual(3);
      const heroStart = resolveDirectorShotFrame(firstScript.heroIntroShots[0], origin, heading0);
      sampleSeqZeroClip(courseKey, firstScript.heroIntroShots.slice(1), heroStart, collider);

      for (let seq = 1; seq <= 20; seq += 1) {
        const s = getStepDirectorScript(courseKey, seq)!;
        expect(s.stepSeq).toBe(seq);
        expect(s.runShots.length).toBeGreaterThanOrEqual(1);
        expect(s.closeupShot.focusHighlightKey).toBeTruthy();

        const closeLoc = worldToShipLocalOffset(
          resolveDirectorShotFrame(s.closeupShot, origin, heading0).position,
          origin,
          heading0,
        );
        if (!s.closeupShot.allowInterior) {
          expect(evaluateHullSdf(collider, closeLoc).distance).toBeGreaterThanOrEqual(
            DEFAULT_CAMERA_HULL_MARGIN_M - 0.05,
          );
        }
        sampleSeqZeroClip(courseKey, s.runShots, chaseStart, collider);
        if (s.eventBeats) {
          const eventStart = resolveDirectorShotFrame(s.runShots[0], origin, heading0);
          for (const beat of Object.values(s.eventBeats)) {
            sampleSeqZeroClip(courseKey, beat, eventStart, collider);
          }
        }
      }
    }

    // 全部 7 艘真船模都能命中各自 20 步与事件分镜声明的每个 focusHighlightKey
    for (const courseKey of allCourseKeys) {
      const pureId = resolvePureCodeShipId(VESSEL_COURSES[courseKey].logicalModelId);
      const ship = createPureShipById(pureId);
      try {
        const keys = new Set<string>();
        for (let seq = 1; seq <= 20; seq += 1) {
          const s = getStepDirectorScript(courseKey, seq)!;
          for (const kf of [...s.heroIntroShots, ...s.runShots, s.closeupShot]) {
            if (kf.focusHighlightKey) keys.add(kf.focusHighlightKey);
          }
          if (s.eventBeats) {
            for (const beat of Object.values(s.eventBeats)) {
              for (const kf of beat) {
                if (kf.focusHighlightKey) keys.add(kf.focusHighlightKey);
              }
            }
          }
        }
        expect(keys.size, `${courseKey} has highlight keys`).toBeGreaterThan(0);
        for (const focusKey of keys) {
          const session = createFocusHighlightSession(ship.root, focusKey);
          expect(
            session.entries.length,
            `${courseKey} (${pureId}) focusHighlightKey "${focusKey}" matched 0 meshes`,
          ).toBeGreaterThan(0);
          session.dispose();
        }
      } finally {
        ship.dispose();
      }
    }

    // 显式 allowInterior: true 分镜可合法进入内部不被强行弹出
    const interiorEval = evaluateDirectorTimeline({
      keyframes: [
        {
          durationSec: 1.0,
          camera: { alongM: 0, acrossM: 0, heightM: 0 },
          target: { alongM: 10, acrossM: 0, heightM: 0 },
          allowInterior: true,
        },
      ],
      elapsedSec: 1.0,
      startFrame: { position: new THREE.Vector3(0, 0, 50), target: new THREE.Vector3(0, 0, 0) },
      shipPos: origin,
      headingSceneRad: heading0,
      hullCollider: cruiseCol,
    });
    expect(interiorEval.visual.allowInterior).toBe(true);
    expect(interiorEval.frame.position.distanceTo(new THREE.Vector3(0, 0, 0))).toBeLessThan(1e-3);

    // 世界坐标防护接口与源码边界守卫
    const worldAdjusted = resolveWorldHullClearance(
      cruiseCol,
      new THREE.Vector3(0, 0, 0),
      origin,
      heading0,
    );
    expect(worldAdjusted.adjusted).toBe(true);

    const hullSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/camera/hull-collision-bounds.ts'),
      'utf8',
    );
    expect(hullSrc).not.toMatch(/\b(rk4|runge|euler|tustin|stepper)\b|integrate\(/i);
    expect(hullSrc).not.toContain('ShaderMaterial');

    const ctrlSrc = readFileSync(
      path.join(ROOT, 'src/resources/simulations/scene/camera/stay-put-camera-controller.tsx'),
      'utf8',
    );
    expect(ctrlSrc).toContain('resolveWorldHullClearance');
    expect(ctrlSrc).toContain('if (!isPresetView)');
  });

  it('wires all 7 vessel hosts to director choreography, underwater cutaway/atmosphere, closeup shot, onboarding bridge, and step-hint strip', () => {
    for (const file of [
      'destroyer-simulation.tsx',
      'lng-simulation.tsx',
      'container-simulation.tsx',
      'cruise-simulation.tsx',
      'drilling-simulation.tsx',
      'icebreaker-simulation.tsx',
      'dredger-simulation.tsx',
    ]) {
      const src = readFileSync(path.join(ROOT, 'src/resources/simulations/simulations', file), 'utf8');
      expect(src, file).toContain('getStepDirectorScript');
      expect(src, file).toContain('getVesselHullCollider');
      expect(src, file).toContain('UnderwaterAtmosphere');
      expect(src, file).toContain('waterCutawaySampler');
      expect(src, file).toContain('minDistance={10}');
      expect(src, file).toContain("id: 'closeup'");
      expect(src, file).toMatch(/SimulationOnboardingBridge|SimulationOnboardingTour/);
    }
  });

  it('formats concise, non-routine curated task hints across all 7x20 steps without UI truncation or bottom padding', () => {
    for (const courseKey of Object.keys(VESSEL_COURSES) as VesselCourseKey[]) {
      for (let seq = 1; seq <= 20; seq += 1) {
        const curated = CURATED_STEP_HINTS[courseKey]?.[seq];
        expect(curated, `${courseKey}:${seq}`).toBeDefined();
        expect(curated.summary.length, `${courseKey}:${seq} summary=${curated.summary}`).toBeLessThanOrEqual(66);
        expect(curated.tip.length, `${courseKey}:${seq} tip=${curated.tip}`).toBeLessThanOrEqual(36);
        for (const boilerplate of ['运行前在预测区', '在预测区', '操作要点：', '点击「开始」']) {
          expect(curated.summary, `${courseKey}:${seq}`).not.toContain(boilerplate);
        }
        const summary = buildStepTaskHintSummary({
          courseKey,
          seq,
          total: 20,
          title: `步骤${seq}`,
          goal: '占位目标',
        });
        expect(summary.stepKey).toBe(`${courseKey}:${seq}`);
        expect(summary.taskSummary).toBe(curated.summary);
        expect(summary.foolproofTip).toBe(curated.tip);
      }
    }

    expect(CURATED_STEP_HINTS.container[5].summary).toContain('0.2/0.9');
    expect(CURATED_STEP_HINTS.container[5].summary).toContain('评估标签');
    expect(CURATED_STEP_HINTS.container[5].summary).toContain('冻结');
    expect(CURATED_STEP_HINTS.destroyer[4].summary).toContain('无需新运行');
    expect(CURATED_STEP_HINTS.destroyer[4].summary).toContain('评估标签');
    expect(CURATED_STEP_HINTS.destroyer[4].summary).toContain('20s');
    expect(CURATED_STEP_HINTS.destroyer[4].summary).toContain('实际舵角');
    expect(CURATED_STEP_HINTS.icebreaker[11].summary).toContain('180–360s');
    expect(CURATED_STEP_HINTS.icebreaker[11].summary).toContain('360–580s');
    expect(CURATED_STEP_HINTS.dredger[5].summary).toContain('10–295s');
    expect(CURATED_STEP_HINTS.dredger[5].summary).toContain('双模型');
    expect(CURATED_STEP_HINTS.cruise[3].summary).toContain('第 2 步自由衰减');

    const localToolsSrc = readFileSync(
      path.join(ROOT, 'src/app/simulations/_components/simulation-local-tools.tsx'),
      'utf8',
    );
    expect(localToolsSrc).not.toContain('line-clamp-1');
    expect(localToolsSrc).not.toContain('line-clamp-2');

    const cruisePageSrc = readFileSync(path.join(ROOT, 'src/app/simulations/cruise/page.tsx'), 'utf8');
    expect(cruisePageSrc).not.toContain('支持与证据状态');
    expect(cruisePageSrc).not.toContain('contextStrip=');
    expect(cruisePageSrc).not.toContain('commandBar=');
    expect(cruisePageSrc).not.toContain('supportDrawer=');

    const shellSrc = readFileSync(path.join(ROOT, 'src/app/simulations/_components/simulation-shell.tsx'), 'utf8');
    expect(shellSrc).toContain('fillViewport={!hasBelowFoldContent}');
    expect(shellSrc).toContain('actions={guideAction}');

    const globalsSrc = readFileSync(path.join(ROOT, 'src/app/globals.css'), 'utf8');
    expect(globalsSrc).toMatch(/\[data-task-workspace-archetype=['"]immersive-scene['"]\]\s*\{[\s\S]*padding-bottom:\s*0;/);
  });
});
