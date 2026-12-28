'use client'

import { useEffect, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import type { PureCodeShipManifest } from './pure-code-ships/loader'
import { getEnvironmentPreset } from './scene/environment/environment-presets'
import {
  getCachedProceduralSkyTexture,
  releaseProceduralSkyTextureCache,
  retainProceduralSkyTextureCache,
} from './scene/environment/sky-textures'
import { getCapillarySlopeTexture } from './scene/water/capillary-slope'

const light = getEnvironmentPreset('open-sea')
export const PREVIEW_DISTANCE = 2.6
export const PREVIEW_POLAR_ANGLE = Math.PI * 0.35
export const PREVIEW_FOV = 35

/** 转一整圈时都要留住船艏、艉部和井架。用水面以上的包络推算尺寸，按当前视口横纵比留边。 */
export function fitPreviewToWaterline(manifest: PureCodeShipManifest, aspect: number) {
  const { min, max, size } = manifest.bounds
  const radius = Math.hypot(size[0], size[2]) / 2
  const halfHeight = max[1] / 2
  const height = Math.tan(THREE.MathUtils.degToRad(PREVIEW_FOV / 2))
  const ty = height * 0.83, tx = height * Math.max(0.1, aspect) * 0.84
  const sin = Math.cos(PREVIEW_POLAR_ANGLE), cos = Math.sin(PREVIEW_POLAR_ANGLE)
  const scale = PREVIEW_DISTANCE / Math.max(
    Math.hypot(1 / tx, cos) * radius + halfHeight * sin,
    (cos / ty + sin) * halfHeight + Math.abs(sin / ty - cos) * radius,
    (cos / ty - sin) * halfHeight + (sin / ty + cos) * radius,
  )
  const offset: [number, number, number] = [
    -(min[0] + max[0]) * scale / 2, -halfHeight * scale, -(min[2] + max[2]) * scale / 2,
  ]
  return { offset, scale }
}

function createSeaNormal() {
  const source = getCapillarySlopeTexture().image
  const packed = source.data as Uint8Array
  const rgba = new Uint8ClampedArray(packed.length)
  for (let i = 0; i < packed.length; i += 4) {
    rgba[i] = packed[i] + (packed[i + 2] - 127.5) * 0.85
    rgba[i + 1] = packed[i + 1] + (packed[i + 3] - 127.5) * 0.85
    rgba[i + 2] = rgba[i + 3] = 255
  }
  const texture = new THREE.DataTexture(new Uint8Array(rgba.buffer), source.width, source.height)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.repeat.set(60, 60)
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

// 首页没有课堂波场。顶点透明度只用于窄幅接触阴影，半潜平台的两个浮筒分别处理。
function createContactShade(beam: number, length: number, twin: boolean) {
  const geometry = new THREE.PlaneGeometry(beam * 1.9, length * 1.24, 24, 52)
  geometry.rotateX(-Math.PI / 2)
  const position = geometry.getAttribute('position')
  const colors = new Uint8ClampedArray(position.count * 4)
  for (let i = 0; i < position.count; i++) {
    const u = Math.abs(position.getX(i) / beam)
    const v = position.getZ(i) / length
    const width = 0.46 - 0.41 * THREE.MathUtils.smoothstep(v, 0.2, 0.52)
    const x = twin ? Math.abs(u - 0.33) - 0.085 : u - width
    const shade = (1 - THREE.MathUtils.smoothstep(x, 0, 0.29))
      * (1 - THREE.MathUtils.smoothstep(Math.abs(v), 0.43, 0.56))
    colors.set([255, 255, 255, 255 * shade], i * 4)
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(colors.buffer), 4, true))
  return geometry
}

export function PreviewWater({ manifest, scale, offset }: ReturnType<typeof fitPreviewToWaterline> & {
  manifest: PureCodeShipManifest
}) {
  const scene = useThree(state => state.scene)
  const normal = useMemo(() => createSeaNormal(), [])
  const contact = useMemo(() => createContactShade(manifest.metadata.beamM, manifest.metadata.loaM,
    manifest.shipId === 'hysy981-blender'), [manifest])
  useEffect(() => () => contact.dispose(), [contact])
  useEffect(() => () => normal.dispose(), [normal])
  useEffect(() => {
    retainProceduralSkyTextureCache()
    const sky = getCachedProceduralSkyTexture(light)
    const prior = scene.environment, intensity = scene.environmentIntensity
    scene.environment = sky
    scene.environmentIntensity = 0.82
    return () => {
      scene.environment = prior
      scene.environmentIntensity = intensity
      releaseProceduralSkyTextureCache()
    }
  }, [scene])
  useFrame((_, delta) => {
    normal.offset.x = (normal.offset.x + Math.min(0.1, delta) * 0.013) % 1
  })
  return (
    <>
      <hemisphereLight args={[light.hemisphere.skyColor, light.hemisphere.groundColor, 0.96]} />
      <directionalLight position={[...light.sun.position]} color={light.sun.color} intensity={2.55} />
      <directionalLight position={[-3, 1.5, -2]} color={light.fill.color} intensity={0.63} />
      <mesh position={[0,offset[1],0]} rotation={[-Math.PI/2,0,0]}>
        <planeGeometry args={[40,40]} />
        <meshStandardMaterial color={light.water.waterColor} roughness={0.255} normalMap={normal} normalScale={[0.25,0.25]} />
      </mesh>
      <mesh position={offset} scale={scale} geometry={contact}>
        <meshBasicMaterial color="#021d2c" vertexColors transparent opacity={0.58} depthWrite={false}
          polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
    </>
  )
}
