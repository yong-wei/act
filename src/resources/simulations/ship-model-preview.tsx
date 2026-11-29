'use client'

import {
  Component,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from 'react'
import Image from 'next/image'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { SimulationModelId } from '@/lib/browser-delivery/types'
import { shouldForceStaticByConnection, type ConnectionHint } from '@/lib/model-render-policy'
import {
  loadPureCodeShip,
  preloadPureCodeShipModule,
  type PureCodeShipAssembly,
} from '@/resources/simulations/pure-code-ships/loader'
import { getShipModelPosterPath } from '@/resources/simulations/ship-model-assets'

type ShipModelPreviewProps = {
  logicalId?: SimulationModelId
  modelPath: string
  fallbackPath?: string
  onInteractionStart?: () => void
  onInteractionEnd?: () => void
}

type PreloadPriority = 'high' | 'idle'

const CAMERA_DISTANCE = 2.6
const CAMERA_POSITION: [number, number, number] = [
  -CAMERA_DISTANCE * 0.5,
  CAMERA_DISTANCE * 0.7071,
  -CAMERA_DISTANCE * 0.5,
]
const ORBIT_POLAR_ANGLE = Math.PI / 4
const AUTO_ORBIT_SPEED = 0.35

const preloadRequested = new Set<string>()
let preloadQueue = Promise.resolve()

declare global {
  interface Window {
    __homeShipPreviewPerf?: {
      logicalId: SimulationModelId
      totalMs: number
      ready: boolean
    }
  }
}

export function resolveLogicalIdFromPreviewToken(token: string): SimulationModelId {
  if (token.includes('hysy981') || token.includes('hysy-981') || token.includes('drilling')) return 'drilling-rig'
  if (token.includes('xuelong') || token.includes('xue-long') || token.includes('icebreaker')) return 'icebreaker'
  if (token.includes('tianjing') || token.includes('dredger')) return 'dredger'
  if (token.includes('lng')) return 'lng-carrier'
  if (token.includes('msc-tessa') || token.includes('container')) return 'container'
  if (token.includes('adora') || token.includes('luxury-liner')) return 'luxury-liner'
  return 'destroyer'
}

function runInIdle(callback: () => void) {
  if (typeof window === 'undefined') {
    callback()
    return
  }

  const maybeWindow = window as Window & {
    requestIdleCallback?: (cb: IdleRequestCallback, options?: IdleRequestOptions) => number
  }

  if (typeof maybeWindow.requestIdleCallback === 'function') {
    maybeWindow.requestIdleCallback(() => callback(), { timeout: 1200 })
    return
  }

  window.setTimeout(callback, 180)
}

function getConnectionHint(): ConnectionHint | undefined {
  if (typeof navigator === 'undefined') {
    return undefined
  }

  const maybeNavigator = navigator as Navigator & {
    connection?: ConnectionHint
  }

  return maybeNavigator.connection
}

function queuePreload(run: () => Promise<unknown>) {
  preloadQueue = preloadQueue
    .then(() => run())
    .then(() => undefined)
    .catch(() => undefined)
}

export function preloadShipModel(modelPathOrId: string, priority: PreloadPriority = 'idle') {
  if (!modelPathOrId || preloadRequested.has(modelPathOrId)) {
    return
  }

  if (shouldForceStaticByConnection(getConnectionHint())) {
    return
  }

  preloadRequested.add(modelPathOrId)
  const logicalId = resolveLogicalIdFromPreviewToken(modelPathOrId)

  const run = () => {
    queuePreload(() => preloadPureCodeShipModule(logicalId))
  }

  if (priority === 'high') {
    run()
    return
  }

  runInIdle(run)
}

class ModelLoadBoundary extends Component<{
  children: ReactNode
  onError: () => void
}> {
  componentDidCatch(_error: unknown, _errorInfo: ErrorInfo) {
    this.props.onError()
  }

  render() {
    return this.props.children
  }
}

function CenteredPureCodeShip({
  logicalId,
  onReady,
  onError,
}: {
  logicalId: SimulationModelId
  onReady: () => void
  onError: () => void
}) {
  const [assembly, setAssembly] = useState<PureCodeShipAssembly | null>(null)
  const elapsedRef = useRef(0)
  const readyCallbackRef = useRef(onReady)
  readyCallbackRef.current = onReady
  const errorCallbackRef = useRef(onError)
  errorCallbackRef.current = onError

  useEffect(() => {
    let cancelled = false
    let mounted: PureCodeShipAssembly | null = null
    const t0 = performance.now()
    setAssembly(null)
    elapsedRef.current = 0

    void loadPureCodeShip(logicalId, { qualityTier: 'medium' })
      .then((loaded) => {
        if (cancelled) {
          loaded.dispose()
          return
        }
        loaded.root.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true
            child.receiveShadow = true
          }
        })
        mounted = loaded
        setAssembly(loaded)
        if (typeof window !== 'undefined') {
          window.__homeShipPreviewPerf = {
            logicalId,
            totalMs: Math.round((performance.now() - t0) * 10) / 10,
            ready: true,
          }
        }
        readyCallbackRef.current()
      })
      .catch(() => {
        if (!cancelled) {
          errorCallbackRef.current()
        }
      })

    return () => {
      cancelled = true
      if (mounted) {
        mounted.dispose()
        mounted = null
      }
    }
  }, [logicalId])

  const { scale, offset } = useMemo(() => {
    if (!assembly) {
      return { scale: 1, offset: [0, 0, 0] as [number, number, number] }
    }
    assembly.root.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(assembly.root)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)
    const maxDim = Math.max(size.x, size.y, size.z) || 1
    const normalizedScale = 1.6 / maxDim
    return {
      scale: normalizedScale,
      offset: [-center.x * normalizedScale, -center.y * normalizedScale, -center.z * normalizedScale] as [number, number, number],
    }
  }, [assembly])

  useFrame((_, delta) => {
    if (!assembly) return
    const dt = Math.min(Math.max(delta, 0), 0.1)
    elapsedRef.current += dt
    assembly.rig.applyTelemetry({
      dtSec: dt,
      elapsedSec: elapsedRef.current,
      advancing: true,
      speedMps: 4.5,
      shipSpeedNorm: 0.3,
      ambientActive: true,
      rudderDeg: 0,
    })
  })

  if (!assembly) return null
  return (
    <group position={offset} scale={scale}>
      <primitive object={assembly.root} />
    </group>
  )
}

export function ShipModelPreview({
  logicalId,
  modelPath,
  fallbackPath,
  onInteractionStart,
  onInteractionEnd,
}: ShipModelPreviewProps) {
  return (
    <ShipModelPreviewSession
      key={modelPath}
      logicalId={logicalId}
      modelPath={modelPath}
      fallbackPath={fallbackPath}
      onInteractionStart={onInteractionStart}
      onInteractionEnd={onInteractionEnd}
    />
  )
}

function ShipModelPreviewSession({
  logicalId,
  modelPath,
  onInteractionStart,
  onInteractionEnd,
}: ShipModelPreviewProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const isInteractingRef = useRef(false)
  const [showCanvas, setShowCanvas] = useState(false)
  const [isModelReady, setIsModelReady] = useState(false)
  const [loadFailed, setLoadFailed] = useState(false)

  const resolvedLogicalId = logicalId ?? resolveLogicalIdFromPreviewToken(modelPath)
  const posterPath = getShipModelPosterPath(modelPath)
  const isStaticOnly = shouldForceStaticByConnection(getConnectionHint())

  useEffect(() => {
    if (isStaticOnly) {
      return
    }

    const timer = window.setTimeout(() => {
      preloadShipModel(resolvedLogicalId, 'high')
      setShowCanvas(true)
    }, 120)

    return () => {
      window.clearTimeout(timer)
    }
  }, [isStaticOnly, resolvedLogicalId])

  const handleModelError = () => {
    setIsModelReady(false)
    setShowCanvas(false)
    setLoadFailed(true)
  }

  const handleInteractionStart = () => {
    isInteractingRef.current = true
    onInteractionStart?.()
  }

  const handleInteractionEnd = () => {
    isInteractingRef.current = false
    onInteractionEnd?.()
  }

  return (
    <div className="relative h-80 w-full overflow-hidden rounded-2xl bg-card/55 backdrop-blur-sm">
      <Image
        src={posterPath}
        alt="模型预览"
        fill
        sizes="(max-width: 1024px) 100vw, 50vw"
        className={`absolute inset-0 object-cover transition-opacity duration-500 ${
          isModelReady ? 'opacity-0' : 'opacity-100'
        }`}
      />

      {showCanvas && !isStaticOnly && !loadFailed ? (
        <Canvas
          key={resolvedLogicalId}
          className={`h-full w-full transition-opacity duration-500 ${isModelReady ? 'opacity-100' : 'opacity-60'}`}
          camera={{ position: CAMERA_POSITION, fov: 35 }}
          onPointerDown={handleInteractionStart}
          onPointerUp={handleInteractionEnd}
          onPointerLeave={handleInteractionEnd}
          dpr={[1, 1.5]}
        >
          <ambientLight intensity={0.85} />
          <directionalLight position={[2.5, 4, 4]} intensity={1.35} />
          <directionalLight position={[-3, 1.5, -2]} intensity={0.55} />
          <AutoOrbit controlsRef={controlsRef} isInteractingRef={isInteractingRef} />
          <ModelLoadBoundary onError={handleModelError}>
            <CenteredPureCodeShip
              logicalId={resolvedLogicalId}
              onReady={() => setIsModelReady(true)}
              onError={handleModelError}
            />
          </ModelLoadBoundary>
          <OrbitControls
            ref={controlsRef}
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.12}
            rotateSpeed={0.8}
            minPolarAngle={ORBIT_POLAR_ANGLE}
            maxPolarAngle={ORBIT_POLAR_ANGLE}
            onStart={handleInteractionStart}
            onEnd={handleInteractionEnd}
          />
        </Canvas>
      ) : null}

      {!isModelReady ? (
        <div className="pointer-events-none absolute inset-0 flex items-end justify-center pb-4">
          <div className="rounded-full border border-border/60 bg-card/80 px-3 py-1 text-xs text-foreground">
            {isStaticOnly
              ? '弱网模式：静态预览'
              : loadFailed
                ? '模型加载失败，已切换静态预览'
                : '模型加载中...'}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function AutoOrbit({
  controlsRef,
  isInteractingRef,
}: {
  controlsRef: RefObject<OrbitControlsImpl | null>
  isInteractingRef: MutableRefObject<boolean>
}) {
  useFrame((_, delta) => {
    const controls = controlsRef.current
    if (!controls || isInteractingRef.current) {
      return
    }

    controls.setAzimuthalAngle(controls.getAzimuthalAngle() + delta * AUTO_ORBIT_SPEED)
    controls.update()
  })

  return null
}
