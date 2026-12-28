/** 对比页唯一的水面着色定义。两种 API、两种波场共用全部片元光学。 */
import { Color, DataTexture, DoubleSide, FrontSide, MeshBasicNodeMaterial, Vector2, Vector3, Vector4, Matrix4, type Texture, type Node } from 'three/webgpu';
import {
  Fn, If, Discard, float, vec2, vec3, vec4, uniform, texture, textureLevel, positionLocal, positionWorld,
  cameraPosition, varyingProperty, mix, smoothstep, max, abs, normalize,
  dot, cross, reflect, pow, exp, dFdx, dFdy, screenUV, pmremTexture,
} from 'three/tsl';
import type { ComparisonOceanPipeline } from './comparison-ocean-pipeline';
import { MICRO_NORMAL_OCTAVES_BY_TIER, MICRO_COMPENSATED_ROUGHNESS_CAP, LOW_TIER_ROUGHNESS_FLOOR } from './micro-optics';
import { NEAR_FIELD_VISIBLE_WAVES } from './gerstner-water';
import { NEAR_FIELD_FADE_BAND_METERS } from './ocean-bands';
import type { HullExclusionBox } from './hull-exclusion';
import type { MarineShoreSegment } from '../environment/scene-layouts';
import { getEnvironmentPreset, DEFAULT_ENVIRONMENT_PRESET_ID } from '../environment/environment-presets';
import { COMPARISON_OVERHEAD_WAVE_SHADE, COMPARISON_SUN_DIRECTION } from './shared-water-optics';
import { sampleBilinearHistory, sampleBilinearPeriodic, sampleLinearHistory, sampleLinearPeriodic } from './comparison-texture-sampling';
import { getCapillarySlopeTexture } from './capillary-slope';
import { MARINE_WATER_BASE_Y } from './water-datum';
import { getWaterTileNoiseTexture } from './procedural-foam-noise';
import { SURFACE_FOAM_DRIFT, SURFACE_FOAM_RESOLUTION } from './comparison-surface-history';
import { SHIP_WAVE_DOMAIN_METERS } from './ship-wave-config';
import { SHIP_SURFACE_CELL_METERS } from './marine-surface-geometry';

export interface MarineWaterLighting {
  environment: Texture;
  colors?: { waterColor: string; deepColor: string; horizonColor: string };
  fogColor?: string;
  sunDirection?: Vector3;
  sunColor?: string;
  sunIllumination?: number;
}

export function createComparisonWaterMaterial(options: MarineWaterLighting & {
  pipeline: ComparisonOceanPipeline | null;
  domain: number;
  wakeResolution: number;
  foamResolution?: number;
  linearHistory?: boolean;
  neutral: boolean;
  tier: 'low' | 'medium' | 'high';
  foamNoise?: Texture;
  amplitudeScale: number;
  shore?: MarineShoreSegment;
  shores?: readonly MarineShoreSegment[];
  shoreFadeBandMeters?: number;
  worldSpace?: boolean;
  hullExclusions?: readonly HullExclusionBox[];
  sedimentPlume?: { x: number; z: number; radiusMeters: number; opacity: number } | null;
  windDirectionRad?: number;
}) {
  const { pipeline, domain, wakeResolution, neutral, tier } = options;
  const foamResolution = options.foamResolution ?? SURFACE_FOAM_RESOLUTION;
  const linearHistory = options.linearHistory !== false;
  const packedSurfaceTex = (pipeline as { packedSurfaceTexture?: Texture } | null)?.packedSurfaceTexture;
  const packedNormalTex = (pipeline as { packedNormalTexture?: Texture } | null)?.packedNormalTexture;
  const tileNoise = texture(getWaterTileNoiseTexture());
  const calm = Boolean(options.worldSpace && pipeline?.isZeroSpectrum);
  const time = uniform(0);
  const opticalOctaves = uniform(MICRO_NORMAL_OCTAVES_BY_TIER[tier].length);
  const rippleBands = uniform(tier === 'high' ? 3 : tier === 'medium' ? 2 : 1);
  const shipPose = uniform(new Vector3());
  const shipDynamics = uniform(new Vector4(0, 180, 20, 1));
  const initialPlume = options.sedimentPlume;
  const plumeParams = uniform(
    new Vector4(
      initialPlume?.x ?? 0,
      initialPlume?.z ?? 0,
      initialPlume?.radiusMeters ?? 0,
      initialPlume?.opacity ?? 0,
    ),
  );
  const origin = uniform(new Vector2());
  const foamOrigin = uniform(new Vector2());
  const wakeOrigin = uniform(new Vector2());
  const washOrigin = uniform(new Vector2());
  const cutawayStrength = uniform(0);
  const cutawayCenter = uniform(new Vector2());
  const cutawayRadius = uniform(120);
  const cutawayMinAlpha = uniform(0.2);
  const shores = options.shores ?? (options.shore ? [options.shore] : []);
  const shoreDepth = Math.min(30, ...shores.map(shore => shore.shoreDepthMeters));
  const shallowEnabled = uniform(0);
  const planarStrength = uniform(0);
  const planarMatrix = uniform(new Matrix4());
  const placeholder = new DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  placeholder.needsUpdate = true;
  const shallowTexture = texture(placeholder);
  const planarTexture = texture(placeholder);
  const zeroTexture = new DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1);
  zeroTexture.needsUpdate = true;
  const wakeTexture = texture(zeroTexture);
  const historyTexture = texture(zeroTexture);
  const washTexture = texture(zeroTexture);
  const historyEnabled = uniform(0);
  const foamDrift = uniform(new Vector2(...SURFACE_FOAM_DRIFT));
  const n = varyingProperty('vec3', 'oceanNormal');
  const height = varyingProperty('float', 'oceanHeight');
  const horizontal = varyingProperty('vec2', 'oceanHorizontal');
  const shoreDistance = (p: Node<'vec2'>) => {
    let distance: Node<'float'> = float(1e6);
    for (const shore of shores) {
      const start = vec2(...shore.from);
      const dx = shore.to[0] - shore.from[0];
      const dz = shore.to[1] - shore.from[1];
      const ab = vec2(dx, dz);
      const along = dot(p.sub(start), ab).div(Math.max(dx * dx + dz * dz, 1e-8)).clamp();
      distance = distance.min(p.sub(start.add(ab.mul(along))).length());
    }
    return distance;
  };
  const baseDisplace = Fn(([p]: [Node<'vec2'>]) => {
    if (calm) return vec3(p.x, 0, p.y);
    if (pipeline) {
      const at = p.div(domain).add(0.5 / pipeline.resolution).fract();
      if (packedSurfaceTex) {
        const packed = sampleLinearPeriodic(texture(packedSurfaceTex), at);
        return vec3(p.x.add(packed.x), packed.y, p.y.add(packed.z));
      }
      const packedXZ = (pipeline as { displacementXZTexture?: typeof pipeline.displacementXTexture }).displacementXZTexture;
      if (packedXZ && pipeline.displacementXTexture === packedXZ && pipeline.displacementZTexture === packedXZ) {
        const disp = sampleBilinearPeriodic(texture(packedXZ), at, pipeline.resolution);
        return vec3(p.x.add(disp.x),
          sampleBilinearPeriodic(texture(pipeline.heightTexture), at, pipeline.resolution).r,
          p.y.add(disp.z));
      }
      return vec3(p.x.add(sampleBilinearPeriodic(texture(pipeline.displacementXTexture), at, pipeline.resolution).r),
        sampleBilinearPeriodic(texture(pipeline.heightTexture), at, pipeline.resolution).r,
        p.y.add(sampleBilinearPeriodic(texture(pipeline.displacementZTexture), at, pipeline.resolution).r));
    }
    const displacement = vec3(0).toVar();
    const envelope = float(1).sub(smoothstep(domain / 2 - NEAR_FIELD_FADE_BAND_METERS, domain / 2, max(abs(p.x), abs(p.y))));
    const shoreT = shoreDistance(p).div(400).clamp();
    const shore = neutral ? float(1)
      : float(0.15).add(shoreT.mul(shoreT).mul(float(3).sub(shoreT.mul(2))).mul(0.85));
    for (const wave of NEAR_FIELD_VISIBLE_WAVES) {
      const direction = new Vector2(...wave.direction).normalize();
      const k = 2 * Math.PI / wave.wavelength;
      const angle = dot(p, vec2(direction.x, direction.y)).mul(k)
        .sub(time.mul(wave.speed * Math.sqrt(9.8 / k) * k));
      const amplitude = wave.amplitude * options.amplitudeScale;
      displacement.addAssign(vec3(
        angle.cos().mul(wave.steepness * amplitude * direction.x),
        angle.sin().mul(amplitude),
        angle.cos().mul(wave.steepness * amplitude * direction.y),
      ));
    }
    return vec3(p.x, 0, p.y).add(displacement.mul(envelope).mul(shore));
  });
  const wakeUv = (p: Node<'vec2'>) => p.sub(wakeOrigin).div(SHIP_WAVE_DOMAIN_METERS).add(0.5 + 0.5 / wakeResolution);
  const wakeHeight = Fn(([p]: [Node<'vec2'>]) =>
    linearHistory ? sampleLinearHistory(wakeTexture, wakeUv(p)).r : sampleBilinearHistory(wakeTexture, wakeUv(p), wakeResolution).r,
  );
  const bowWaveElevation = Fn(([p]: [Node<'vec2'>]) => {
    const rel = p.sub(shipPose.xy);
    const fwd = vec2(shipPose.z.sin(), shipPose.z.cos());
    const side = vec2(fwd.y.negate(), fwd.x);
    const along = dot(rel, fwd);
    const across = dot(rel, side).abs();
    const speedMag = shipDynamics.x.abs();
    const speedMask = smoothstep(0.35, 4.5, shipDynamics.x).mul(shipDynamics.w);
    const L = shipDynamics.y.max(40);
    const B = shipDynamics.z.max(8);
    const bowX = L.mul(0.46);
    const out = float(0).toVar();
    const inBowEnvelope = speedMask.greaterThan(0.001)
      .and(along.greaterThan(bowX.sub(L.mul(0.65))))
      .and(along.lessThan(bowX.add(L.mul(0.25))))
      .and(across.lessThan(B.mul(1.8).add(L.mul(0.35))));
    If(inBowEnvelope, () => {
      const aftFromBow = bowX.sub(along).max(0);
      const armLat = B.mul(0.14).add(aftFromBow.mul(0.36));
      const aheadDecay = exp(along.sub(bowX).max(0).div(L.mul(0.055)).pow(2).negate());
      const aftDecay = exp(aftFromBow.div(L.mul(0.22)).pow(2).negate());
      const latDist = across.sub(armLat).div(B.mul(0.24).add(aftFromBow.mul(0.08)));
      const crestH = float(0.42).add(speedMag.min(12).mul(0.075));
      const crestProfile = exp(latDist.mul(latDist).mul(-0.5)).sub(exp(latDist.sub(1.35).abs().pow(2).mul(-0.5)).mul(0.35));
      out.assign(speedMask.mul(aheadDecay).mul(aftDecay).mul(crestProfile).mul(crestH));
    });
    return out;
  });
  const attenuate = (p: Node<'vec2'>, value: Node<'vec3'>) => {
    if (!options.worldSpace || neutral || !shores.length) return value;
    const t = shoreDistance(p).div(options.shoreFadeBandMeters ?? 400).clamp();
    const attenuation = float(0.15).add(t.mul(t).mul(float(3).sub(t.mul(2))).mul(0.85));
    return vec3(p.x, 0, p.y).add(value.sub(vec3(p.x, 0, p.y)).mul(attenuation));
  };
  const backgroundDisplace = Fn(([p]: [Node<'vec2'>]) => attenuate(p, baseDisplace(p)));
  const displace = Fn(([p]: [Node<'vec2'>]) => {
    const base = baseDisplace(p);
    // 船行波采样在世界空间，跟随船的只有压力源；并叠加船艏破浪隆起参与中心差分法线。
    const wake = wakeHeight(p);
    const bowWave = neutral ? float(0) : bowWaveElevation(p);
    const combined = base.add(vec3(0, wake.add(bowWave), 0));
    return attenuate(p, combined);
  });
  const material = new MeshBasicNodeMaterial();
  material.positionNode = Fn(() => {
    const p = positionLocal.xz.add(origin);
    const cell = pipeline ? mix(float(SHIP_SURFACE_CELL_METERS), float(domain / pipeline.resolution),
      smoothstep(384, 512, max(abs(p.x.sub(wakeOrigin.x)), abs(p.y.sub(wakeOrigin.y))))) : float(0.5);
    if (pipeline && packedSurfaceTex && packedNormalTex) {
      const at = p.div(domain).add(0.5 / pipeline.resolution).fract();
      const base = baseDisplace(p);
      const bgNormal = calm ? vec3(0, 1, 0) : sampleLinearPeriodic(texture(packedNormalTex), at).xyz;
      const localElev = (q: Node<'vec2'>) => wakeHeight(q).add(neutral ? float(0) : bowWaveElevation(q));
      const wakeRelMax = max(abs(p.x.sub(wakeOrigin.x)), abs(p.y.sub(wakeOrigin.y)));
      const inWakeWindow = wakeRelMax.lessThan(SHIP_WAVE_DOMAIN_METERS * 0.5 + 8);
      const wakeC = float(0).toVar();
      const wakeSlope = vec2(0).toVar();
      If(inWakeWindow.and(historyEnabled.greaterThan(0.5).or(shipDynamics.x.abs().greaterThan(0.35))), () => {
        wakeC.assign(localElev(p));
        const eR = localElev(p.add(vec2(cell, 0)));
        const eL = localElev(p.sub(vec2(cell, 0)));
        const eF = localElev(p.add(vec2(0, cell)));
        const eB = localElev(p.sub(vec2(0, cell)));
        wakeSlope.assign(vec2(eR.sub(eL), eF.sub(eB)).div(cell.mul(2)));
      });
      const rawAtten = options.worldSpace && !neutral && shores.length
        ? (() => {
            const t = shoreDistance(p).div(options.shoreFadeBandMeters ?? 400).clamp();
            return float(0.15).add(t.mul(t).mul(float(3).sub(t.mul(2))).mul(0.85));
          })()
        : float(1);
      const edgeFade = options.worldSpace
        ? (() => {
            const local = p.sub(origin);
            return float(1).sub(smoothstep(domain / 2 - 100, domain / 2, max(abs(local.x), abs(local.y))));
          })()
        : float(1);
      const totalAtten = rawAtten.mul(edgeFade);
      const combinedWorld = base.add(vec3(0, wakeC, 0));
      const center = vec3(p.x, 0, p.y).add(combinedWorld.sub(vec3(p.x, 0, p.y)).mul(totalAtten));
      const slopedNormal = normalize(vec3(
        bgNormal.x.sub(wakeSlope.x.mul(bgNormal.y)),
        bgNormal.y,
        bgNormal.z.sub(wakeSlope.y.mul(bgNormal.y)),
      ));
      const finalNormal = normalize(mix(vec3(0, 1, 0), slopedNormal, totalAtten));
      n.assign(finalNormal.y.lessThan(0).select(finalNormal.negate(), finalNormal));
      height.assign(center.y);
      horizontal.assign(center.xz.sub(p));
      return center.sub(vec3(origin.x, 0, origin.y));
    }
    const visibleDisplace = (at: Node<'vec2'>) => {
      const value = displace(at);
      if (!options.worldSpace) return value;
      const local = at.sub(origin);
      const fade = float(1).sub(smoothstep(domain / 2 - 100, domain / 2, max(abs(local.x), abs(local.y))));
      return vec3(at.x, 0, at.y).add(value.sub(vec3(at.x, 0, at.y)).mul(fade));
    };
    const center = visibleDisplace(p).toVar();
    const right = visibleDisplace(p.add(vec2(cell, 0))).toVar();
    const front = visibleDisplace(p.add(vec2(0, cell))).toVar();
    const left = visibleDisplace(p.sub(vec2(cell, 0))).toVar();
    const back = visibleDisplace(p.sub(vec2(0, cell))).toVar();
    // 中心差分与当前顶点对齐，避免单边差分把反光偏移半个网格。
    const normal = normalize(cross(front.sub(back), right.sub(left)));
    n.assign(normal.y.lessThan(0).select(normal.negate(), normal));
    height.assign(center.y);
    horizontal.assign(center.xz.sub(p));
    return center.sub(vec3(origin.x, 0, origin.y));
  })();
  const colorNode = (value: string) => {
    const color = new Color(value);
    return vec3(color.r, color.g, color.b);
  };
  const waterColor = uniform(new Vector3());
  const deepColor = uniform(new Vector3());
  const horizonColor = uniform(new Vector3());
  const fogTarget = uniform(new Vector3());
  const sun = uniform(new Vector3());
  const illumination = uniform(1);
  const sunTint = uniform(new Vector3());
  const scratch = new Color();
  let environment = options.environment;
  // TSL 在真正编译片元时才会运行 Fn，同一材质可能用于主视图、反射和探针。
  const reflections = new Set<ReturnType<typeof pmremTexture>>();
  const reflectSky = (direction: Node<'vec3'>, roughness: Node<'float'>) => {
    const node = pmremTexture(environment, direction, roughness);
    reflections.add(node);
    return node.rgb;
  };
  const setLighting = (light: MarineWaterLighting) => {
    const colors = light.colors ?? getEnvironmentPreset(DEFAULT_ENVIRONMENT_PRESET_ID).water;
    const linear = (target: Vector3, css: string) => {
      scratch.set(css);
      target.set(scratch.r, scratch.g, scratch.b);
    };
    linear(waterColor.value, colors.waterColor);
    linear(deepColor.value, colors.deepColor);
    linear(horizonColor.value, colors.horizonColor);
    linear(fogTarget.value, light.fogColor ?? colors.horizonColor);
    linear(sunTint.value, light.sunColor ?? '#ffffff');
    sun.value.copy(light.sunDirection ?? COMPARISON_SUN_DIRECTION);
    illumination.value = light.sunIllumination ?? 1;
    if (light.environment !== environment) {
      environment = light.environment;
      for (const node of reflections) node.value = environment;
    }
  };
  setLighting(options);
  // 无背景波谱时仍有短风纹。使用真实屏幕偏导选择 mip，斜率不写入顶点、探针或物理状态。
  const rippleField = texture(getCapillarySlopeTexture());
  const heading = options.windDirectionRad ?? 0;
  const alongWind = vec2(Math.cos(heading), Math.sin(heading));
  const acrossWind = vec2(-Math.sin(heading), Math.cos(heading));
  const surfaceRipples = Fn(() => {
    const point = vec2(dot(positionWorld.xz, alongWind), dot(positionWorld.xz, acrossWind));
    const long = rippleField.sample(point.sub(vec2(time.mul(1.32), time.mul(0.12))).div(151));
    const slope = long.rg.sub(0.5).mul(0.13).add(long.ba.sub(0.5).mul(0.16)).toVar();
    If(rippleBands.greaterThan(1), () => {
      const skew = vec2(point.x.mul(0.91).add(point.y.mul(0.41)), point.y.mul(0.91).sub(point.x.mul(0.41)));
      const band = rippleField.sample(skew.sub(vec2(time.mul(0.83), time.mul(0.19))).div(79));
      slope.addAssign(band.rg.sub(0.5).mul(0.135).add(band.ba.sub(0.5).mul(0.137)));
      If(rippleBands.greaterThan(2), () => {
        const fine = rippleField.sample(point.sub(vec2(time.mul(0.44), time.mul(-0.07))).div(38));
        slope.addAssign(fine.ba.sub(0.5).mul(0.134));
      });
    });
    return alongWind.mul(slope.x).add(acrossWind.mul(slope.y));
  });
  const reflectedWater = (base: Node<'vec3'>, incident: Node<'vec3'>, fresnel: Node<'float'>, glint: Node<'float'>) => {
    const grazing = mix(incident, horizonColor, smoothstep(0.64, 1, fresnel).mul(0.19));
    const transmission = mix(base, grazing, fresnel.mul(0.92).add(0.04).clamp(0, 1));
    return transmission.add(sunTint.mul(glint.min(8)).mul(illumination));
  };
  const waterColorNode = Fn(() => {
    const relative = positionWorld.xz.sub(shipPose.xy);
    const forward = vec2(shipPose.z.sin(), shipPose.z.cos());
    const local = vec2(dot(relative, forward), dot(relative, vec2(forward.y.negate(), forward.x)));
    for (const box of options.hullExclusions ?? []) {
      If(abs(local.x.sub(box.centerX)).lessThan(box.halfX).and(abs(local.y.sub(box.centerZ)).lessThan(box.halfZ)), () => { Discard(); });
    }
    if (neutral) {
      const ndl = dot(normalize(n), normalize(vec3(0.35, 1, 0.25))).clamp(0.4, 1);
      const shade = height.mul(0.09).add(0.58).clamp(0.32, 0.95);
      const color = mix(vec3(0.05, 0.20, 0.32), vec3(0.18, 0.48, 0.62), shade).mul(ndl);
      const fog = positionWorld.xz.sub(cameraPosition.xz).length().div(9000).clamp().mul(0.6);
      return vec4(mix(color, vec3(0.58, 0.66, 0.72), fog), 1);
    }
    const view = normalize(cameraPosition.sub(positionWorld));
    const normal = normalize(n).toVar();
    const stepX = dFdx(positionWorld.xz);
    const stepY = dFdy(positionWorld.xz);
    const slopes = (calm ? surfaceRipples() : vec2(0)).toVar();
    const retained = float(0).toVar();
    let energy = 0;
    const octaves = calm ? [] : MICRO_NORMAL_OCTAVES_BY_TIER.high;
    for (const [index, octave] of octaves.entries()) {
      const direction = vec2(...octave.direction);
      const across = vec2(-octave.direction[1], octave.direction[0]);
      const wavelength = 2 * Math.PI / octave.waveNumber;
      const footprint = max(
        max(abs(dot(stepX, direction)), abs(dot(stepY, direction))),
        max(abs(dot(stepX, across)), abs(dot(stepY, across))).mul(0.65),
      ).max(1e-4);
      const weight = smoothstep(1.15, 2.6, float(wavelength).div(footprint)).mul(opticalOctaves.greaterThan(index).select(1, 0));
      const variance = (octave.slopeAmplitude * octave.waveNumber) ** 2;
      energy += variance;
      retained.addAssign(weight.mul(weight).mul(variance));
      // 有限组正弦波仍会形成整齐的交叉条纹；用连续噪声生成不规则的小波纹。
      // 世界坐标输运保持暂停/重放确定性，横向足迹也参与过滤。
      If(weight.greaterThan(0), () => {
        const at = vec2(
          dot(positionWorld.xz, direction).sub(time.mul(octave.speedScale * 1.2)),
          dot(positionWorld.xz, across).mul(0.65),
        ).div(wavelength).add(vec2(octave.phaseOffset, octave.phaseOffset * 1.618));
        const spectrumNoise = tileNoise.sample(at.mul(0.157));
        const noiseSample = spectrumNoise.r.mul(1.6).add(spectrumNoise.g.mul(0.7)).sub(1.15);
        slopes.addAssign(direction.mul(noiseSample).mul(weight).mul(octave.slopeAmplitude * octave.waveNumber * 0.8));
      });
    }
    normal.assign(normalize(normal.add(vec3(slopes.x, 0, slopes.y))));
    const lost = energy > 0 ? float(1).sub(retained.div(energy)).clamp() : float(0);
    const light = dot(normal, sun).max(0);
    const shallowMix = float(0).toVar();
    const absorption = float(1).toVar();
    const offset = vec2(0).toVar();
    If(shallowEnabled.greaterThan(0.5), () => {
      const t = shoreDistance(positionWorld.xz).div(pipeline ? 500 : 400).clamp();
      shallowMix.assign(float(1).sub(smoothstep(0, 1, t))
        .mul(Math.min(1, Math.max(0.05, (20 - shoreDepth) / 16))));
      absorption.assign(exp(mix(shoreDepth * 0.15, shoreDepth, t).max(0.2).mul(-0.55)));
      offset.assign(view.xz.mul(float(1).sub(absorption)).mul(0.35).mul(shallowMix));
    });
    const coverage = float(0).toVar();
    const bowFoamHighlight = float(0).toVar();
    If(historyEnabled.greaterThan(0.5), () => {
      // 新生白沫较密，残留泡沫逐渐破碎为斑驳薄层；船艏 V 型花冠 + 水线切水白沫 + 凯尔文波峰细丝。
      const historyAt = positionWorld.xz.sub(foamOrigin).div(domain).add(0.5);
      const history = linearHistory
        ? sampleLinearHistory(historyTexture, historyAt)
        : sampleBilinearHistory(historyTexture, historyAt, foamResolution);
      const washAt = positionWorld.xz.sub(washOrigin).div(SHIP_WAVE_DOMAIN_METERS).add(0.5);
      const wash = linearHistory
        ? sampleLinearHistory(washTexture, washAt)
        : sampleBilinearHistory(washTexture, washAt, wakeResolution);
      const nearWakeAbs = wakeHeight(positionWorld.xz).abs();
      const shipLen = shipDynamics.y.max(40);
      const shipBeam = shipDynamics.z.max(8);
      const bowTipX = shipLen.mul(0.47);
      const speedFoam = smoothstep(0.35, 3.8, shipDynamics.x).mul(shipDynamics.w);
      const bowFoam = float(0).toVar();
      If(speedFoam.greaterThan(0.001).and(abs(local.x).lessThan(shipLen.mul(0.75))).and(abs(local.y).lessThan(shipBeam.mul(2.0).add(shipLen.mul(0.35)))), () => {
        const aftDist = bowTipX.sub(local.x).max(0);
        const armCenter = shipBeam.mul(0.10).add(aftDist.mul(0.34));
        const armSigma = shipBeam.mul(0.18).add(aftDist.mul(0.075));
        const bowSprayMask = exp(aftDist.div(shipLen.mul(0.28)).pow(2).negate())
          .mul(exp(local.x.sub(bowTipX).max(0).div(shipLen.mul(0.04)).pow(2).negate()))
          .mul(exp(local.y.abs().sub(armCenter).div(armSigma).abs().pow(2).negate()));
        const hullSkirtMask = smoothstep(shipLen.mul(-0.35), shipLen.mul(0.45), local.x)
          .mul(float(1).sub(smoothstep(bowTipX.add(3), bowTipX.add(10), local.x)))
          .mul(exp(local.y.abs().sub(shipBeam.mul(0.50)).div(shipBeam.mul(0.09)).abs().pow(2).negate()));
        const bowFlow = tileNoise.sample(vec2(local.x.add(time.mul(shipDynamics.x)), local.y).div(46));
        const bowFlowNoise = bowFlow.g.mul(0.58).add(bowFlow.b.mul(0.42));
        bowFoam.assign(bowSprayMask.mul(0.88).add(hullSkirtMask.mul(0.52))
          .mul(smoothstep(0.24, 0.71, bowFlowNoise))
          .mul(speedFoam));
        bowFoamHighlight.assign(bowSprayMask.mul(speedFoam));
      });
      const patches = float(0).toVar();
      const webOut = float(0).toVar();
      const foamSignal = history.r.add(wash.r).add(wash.b).add(nearWakeAbs);
      If(foamSignal.greaterThan(0.002), () => {
        const carried = positionWorld.xz.add(offset).sub(foamDrift.mul(time)).sub(horizontal);
        const macroUv = carried.div(pipeline ? 42 : 128);
        const warpSample = tileNoise.sample(macroUv);
        const warp = warpSample.rg.sub(0.5).mul(pipeline ? 0.08 : 0.05);
        const detailSample = tileNoise.sample(macroUv.mul(2.1).add(warp));
        const fineSample = detailSample.a;
        const midSample = detailSample.g;
        const broadSample = warpSample.r;
        const web = detailSample.b;
        const detail = fineSample.mul(0.34).add(midSample.mul(0.30)).add(broadSample.mul(0.18)).add(web.mul(0.18));
        patches.assign(smoothstep(0.22, 0.70, detail));
        webOut.assign(web);
      });
      const nearWakeCrest = smoothstep(0.08, 0.45, nearWakeAbs).mul(webOut).mul(0.26);
      coverage.assign(history.r.mul(patches).add(history.g.mul(0.25))
        .add(wash.r.mul(patches).mul(0.65)).add(wash.g.mul(0.28))
        .add(wash.b.mul(patches).mul(0.75)).add(wash.a.mul(0.28))
        .add(nearWakeCrest)
        .add(bowFoam).clamp());
    });
    const nv = dot(normal, view).max(1e-4);
    const nl = dot(normal, sun).max(0);
    const half = normalize(sun.add(view));
    const nh = dot(normal, half).max(0);
    const baseRoughness = max(
      max(opticalOctaves.equal(0).select(LOW_TIER_ROUGHNESS_FLOOR, 0.06), mix(0.06, 0.6, coverage)),
      mix(0.06, MICRO_COMPENSATED_ROUGHNESS_CAP, lost));
    // 像素内法线变化扩大高光瓣，避免低粗糙度把细节放大为鱼鳞状闪点。
    const normalDx = dFdx(normal), normalDy = dFdy(normal);
    const normalVariance = dot(normalDx, normalDx).add(dot(normalDy, normalDy)).mul(0.15);
    const roughness = pow(pow(baseRoughness, 4).add(normalVariance.mul(2).min(0.2)).min(1), 0.25);
    const a = roughness.mul(roughness).max(1e-4);
    const a2 = a.mul(a);
    const denominator = nh.mul(nh).mul(a2.sub(1)).add(1);
    const distribution = a2.div(denominator.mul(denominator).mul(Math.PI));
    const fresnel = float(0.02).add(pow(float(1).sub(dot(view, half).max(0)), 5).mul(0.98));
    const k = a.div(2);
    const gV = nv.div(nv.mul(float(1).sub(k)).add(k));
    const gL = nl.max(1e-4).div(nl.max(1e-4).mul(float(1).sub(k)).add(k));
    const specular = distribution.mul(fresnel).mul(gV).mul(gL).div(nv.mul(nl.max(1e-4)).mul(4).max(1e-4)).mul(nl);
    const viewFresnel = float(0.02).add(pow(float(1).sub(nv), 5).mul(0.98));
    const color = mix(deepColor, waterColor, light.mul(0.65).add(0.35)).toVar();
    If(shallowEnabled.greaterThan(0.5), () => {
      const shift = offset.div(40).clamp(-0.02, 0.02);
      const center = shallowTexture.sample(screenUV);
      const shifted = shallowTexture.sample(screenUV.add(shift));
      const picked = abs(shifted.a.sub(center.a)).greaterThan(0.2).select(center, shifted);
      const tint = picked.rgb.div(max(picked.r, max(picked.g, picked.b)).max(1e-3));
      const transmission = exp(picked.a.mul(30).max(0.2).mul(-0.55));
      const shallowColor = mix(mix(vec3(0.28, 0.52, 0.5), color, absorption), color.mul(tint), transmission);
      color.assign(mix(color, shallowColor, shallowMix));
    });
    const reflected = normalize(mix(reflect(view.negate(), normal), normal, pow(roughness, 4)));
    const reflection = reflectSky(reflected, roughness).toVar();
    If(planarStrength.greaterThan(0.001), () => {
      const mirrored = vec3(positionWorld.x, float(2 * MARINE_WATER_BASE_Y).sub(positionWorld.y), positionWorld.z);
      const projected = planarMatrix.mul(vec4(mirrored, 1));
      const distFade = float(1).sub(smoothstep(120, 900, positionWorld.xz.sub(cameraPosition.xz).length()));
      If(distFade.greaterThan(0.001).and(projected.w.greaterThan(0.01)), () => {
        // 动态波浪倒影：用宏观波浪/破浪法线 normal.xz + 预烘焙周期噪声纹理扰动投影 UV，白沫覆盖处压制倒影。
        const rippleN = calm ? slopes : tileNoise.sample(positionWorld.xz.div(63)
          .add(vec2(time.mul(0.015), time.mul(-0.009)))).rg.sub(0.5).mul(0.24);
        const distortScale = float(0.129).mul(float(0.35).add(distFade.mul(0.65)));
        const rawUv = projected.xy.div(projected.w.max(1e-4));
        const distortedUv = rawUv.add(normal.xz.mul(distortScale)).add(rippleN.mul(0.058));
        const inBounds = distortedUv.x.greaterThan(0.002).and(distortedUv.x.lessThan(0.998))
          .and(distortedUv.y.greaterThan(0.002)).and(distortedUv.y.lessThan(0.998));
        const clampedUv = vec2(distortedUv.x.clamp(0.002, 0.998), float(1).sub(distortedUv.y.clamp(0.002, 0.998)));
        const planarColor = textureLevel(planarTexture, clampedUv, float(0)).rgb;
        const foamSuppress = float(1).sub(coverage.mul(0.85)).clamp(0.15, 1);
        const border = max(abs(distortedUv.x.sub(0.5)), abs(distortedUv.y.sub(0.5)));
        const edge = float(1).sub(smoothstep(0.43, 0.498, border));
        // 平面反射和天光是同一反射项的两个来源，只在最后合成一次菲涅耳。
        const reflWeight = planarStrength.mul(distFade).mul(edge).mul(foamSuppress).mul(inBounds.select(1, 0));
        reflection.assign(mix(reflection, planarColor, reflWeight.clamp(0, 0.92)));
      });
    });
    color.assign(reflectedWater(color, reflection, viewFresnel, specular));
    if (options.worldSpace && !options.hullExclusions?.length) {
      // 单体船近水线的环境遮蔽，艏部收尖、艉部渐收。宽平台保留浮筒与月池之间的水。
      const along = local.x.div(shipDynamics.y.max(1)).mul(2);
      const reach = smoothstep(0.48, 1.04, along).mul(0.93).add(smoothstep(0.73, 1.08, along.negate()).mul(0.38));
      const gap = local.y.abs().sub(shipDynamics.z.mul(0.485).mul(reach.oneMinus()));
      const breadth = shipDynamics.z.mul(0.25).clamp(3.5, 11);
      const contact = smoothstep(0, breadth, gap).oneMinus()
        .mul(smoothstep(0.96, 1.04, along.abs()).oneMinus())
        .mul(shipDynamics.y.greaterThan(shipDynamics.z.mul(2)).select(1, 0));
      color.mulAssign(float(1).sub(contact.mul(0.38)));
    }
    // 浪峰及船艏破浪次表面透射光：逆光浪脊微弱翡翠青绿透光感。
    const backLight = pow(dot(view, sun.negate()).max(0.0), 3.0);
    const crestFactor = smoothstep(0.32, 1.85, height).max(bowFoamHighlight.mul(0.65));
    const sss = vec3(0.04, 0.30, 0.34)
      .mul(crestFactor)
      .mul(float(0.28).add(backLight.mul(0.72)))
      .mul(float(1.1).sub(nv.mul(0.5)))
      .mul(illumination);
    color.addAssign(sss);

    If(plumeParams.z.greaterThan(0.5).and(plumeParams.w.greaterThan(0.001)), () => {
      const distRatio = positionWorld.xz.add(offset).sub(plumeParams.xy).length().div(plumeParams.z.max(1)).clamp();
      const swirl = tileNoise.sample(
        positionWorld.xz.div(plumeParams.z.mul(1.12).max(80)).sub(vec2(time.mul(0.0125), time.mul(0.0075))),
      ).r.mul(0.55).add(0.6);
      const plumeCoverage = float(1).sub(smoothstep(0, 1, distRatio)).mul(swirl).mul(plumeParams.w).clamp();
      color.assign(mix(color, vec3(0.31, 0.25, 0.14).mul(light.mul(0.65).add(0.35)), plumeCoverage));
    });
    const foamLit = colorNode('#d7e4ea').mul(light.mul(0.65).add(0.35)).mul(illumination);
    color.assign(mix(color, foamLit, coverage.mul(0.85)));
    const overhead = smoothstep(0.04, 0.42, view.y.max(0));
    const shaded = color.mul(float(1).add(overhead.mul(height.mul(COMPARISON_OVERHEAD_WAVE_SHADE).clamp(-0.42, 0.42))));
    const horizonDist = positionWorld.xz.sub(cameraPosition.xz).length();
    const farFog = smoothstep(3200, 22000, horizonDist).mul(0.92);
    const baseSurface = mix(shaded, fogTarget, farFog).toVar();
    // 潜望镜水下仰视质感：水下视角时叠加折射青蓝高光与焦散波纹，保持水面作为可辨识水下天花板。
    const underwaterMask = smoothstep(MARINE_WATER_BASE_Y - 0.35, MARINE_WATER_BASE_Y + 0.05, cameraPosition.y).oneMinus();
    If(underwaterMask.greaterThan(0.001), () => {
      const caustics = tileNoise.sample(positionWorld.xz.div(94).add(vec2(time.mul(0.025), time.mul(-0.019))))
        .b.pow(3).mul(0.32);
      const underwaterTint = vec3(0.08, 0.42, 0.56).add(vec3(0.14, 0.34, 0.42).mul(caustics));
      baseSurface.assign(mix(baseSurface, underwaterTint, underwaterMask.mul(0.55)));
    });
    // 局部教学透视窗：聚焦点半径内平滑过渡为半透明玻璃窗，边界叠加淡青水线剖面光环。
    const windowRatio = positionWorld.xz.sub(cutawayCenter).length().div(cutawayRadius.max(10));
    const windowMask = float(1).sub(smoothstep(0.45, 1.0, windowRatio)).mul(cutawayStrength.clamp(0, 1));
    const rimBand = smoothstep(0.75, 0.83, windowRatio)
      .mul(float(1).sub(smoothstep(0.83, 0.93, windowRatio)))
      .mul(cutawayStrength.clamp(0, 1));
    const surfaceWithRim = baseSurface.add(vec3(0.14, 0.55, 0.68).mul(rimBand.mul(0.09)));
    const alpha = mix(float(1), cutawayMinAlpha.clamp(0.08, 1), windowMask);
    return vec4(surfaceWithRim, alpha);
  })();
  // 已在上面计算完整光学，不能再走 BasicMaterial 的环境乘色。
  // 初始保持不透明+写入深度；由 SharedOceanSurface 仅在透视窗打开或相机入水时按边沿切为双面透明。
  material.transparent = false;
  material.depthWrite = true;
  material.side = FrontSide;
  material.fragmentNode = neutral ? vec4(waterColorNode.xyz, 1) : waterColorNode;
  return {
    material, time, linearHistory, setLighting, get environment() { return environment; }, opticalOctaves, rippleBands, origin, foamOrigin, wakeOrigin, washOrigin, shipPose, shipDynamics, plumeParams, displace, backgroundDisplace, wakeHeight,
    cutawayStrength, cutawayCenter, cutawayRadius, cutawayMinAlpha,
    wakeTexture, historyTexture, washTexture, historyEnabled, shallowEnabled, shallowTexture, planarTexture, planarStrength, planarMatrix,
    emptyTexture: placeholder,
    createFarMaterial() {
      const far = material.clone();
      far.transparent = false;
      far.depthWrite = true;
      far.side = FrontSide;
      const farColorNode = Fn(() => {
        const rippleN = calm ? surfaceRipples() : vec2(0);
        const farNormal = normalize(vec3(rippleN.x, 1, rippleN.y));
        const view = normalize(cameraPosition.sub(positionWorld));
        const nv = dot(farNormal, view).max(1e-4);
        const nl = dot(farNormal, sun).max(0);
        const half = normalize(sun.add(view));
        const nh = dot(farNormal, half).max(0);
        const roughness = opticalOctaves.equal(0).select(LOW_TIER_ROUGHNESS_FLOOR, MICRO_COMPENSATED_ROUGHNESS_CAP);
        const a = roughness.mul(roughness).max(1e-4);
        const a2 = a.mul(a);
        const denom = nh.mul(nh).mul(a2.sub(1)).add(1);
        const distribution = a2.div(denom.mul(denom).mul(Math.PI));
        const fresnel = float(0.02).add(pow(float(1).sub(dot(view, half).max(0)), 5).mul(0.98));
        const k = a.div(2);
        const gV = nv.div(nv.mul(float(1).sub(k)).add(k));
        const gL = nl.max(1e-4).div(nl.max(1e-4).mul(float(1).sub(k)).add(k));
        const specular = distribution.mul(fresnel).mul(gV).mul(gL).div(nv.mul(nl.max(1e-4)).mul(4).max(1e-4)).mul(nl);
        const viewFresnel = float(0.02).add(pow(float(1).sub(nv), 5).mul(0.98));
        const baseColor = mix(deepColor, waterColor, nl.mul(0.65).add(0.35));
        const reflected = normalize(mix(reflect(view.negate(), farNormal), farNormal, pow(roughness, 4)));
        const reflection = reflectSky(reflected, roughness);
        const litColor = reflectedWater(baseColor, reflection, viewFresnel, specular);
        const horizonDist = positionWorld.xz.sub(cameraPosition.xz).length();
        const farFog = smoothstep(3200, 22000, horizonDist).mul(0.92);
        return vec4(mix(litColor, fogTarget, farFog), 1);
      })();
      far.fragmentNode = farColorNode;
      far.positionNode = positionLocal;
      return far;
    },
    createSurfaceProbeMaterial() {
      const probe = material.clone();
      probe.transparent = false;
      probe.depthWrite = true;
      probe.side = FrontSide;
      probe.fragmentNode = vec4(positionWorld.y, n.x.negate().div(n.y.max(1e-4)), n.z.negate().div(n.y.max(1e-4)), 1);
      probe.toneMapped = false;
      return probe;
    },
    dispose() { reflections.clear(); material.dispose(); placeholder.dispose(); zeroTexture.dispose(); },
  };
}
