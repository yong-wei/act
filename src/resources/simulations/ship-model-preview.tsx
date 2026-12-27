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
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { fitPreviewToWaterline, PreviewWater, PREVIEW_DISTANCE, PREVIEW_FOV, PREVIEW_POLAR_ANGLE } from './ship-preview-water'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import type { SimulationModelId } from '@/lib/browser-delivery/types'
import { shouldForceStaticByConnection, type ConnectionHint } from '@/lib/model-render-policy'
import {
  getPureCodeShipManifest,
  loadPureCodeShip,
  preloadPureCodeShipModule,
  type PureCodeShipAssembly,
} from '@/resources/simulations/pure-code-ships/loader'
import { getShipModelPosterPath } from '@/resources/simulations/ship-model-assets'

type ShipModelPreviewProps = {
  logicalId?: SimulationModelId
  modelPath: string
  active?: boolean
  fallbackPath?: string
  onInteractionStart?: () => void
  onInteractionEnd?: () => void
}

type PreloadPriority = 'high' | 'idle'

const diagonal = PREVIEW_DISTANCE * Math.sin(PREVIEW_POLAR_ANGLE) / Math.SQRT2
const CAMERA_POSITION: [number, number, number] = [-diagonal, PREVIEW_DISTANCE * Math.cos(PREVIEW_POLAR_ANGLE), -diagonal]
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

function PreviewScene({ logicalId, children }: { logicalId: SimulationModelId, children: ReactNode }) {
  const aspect = useThree(({ size }) => size.width / Math.max(1, size.height))
  const manifest = getPureCodeShipManifest(logicalId)
  const fit = useMemo(() => fitPreviewToWaterline(manifest, aspect), [manifest, aspect])
  return (
    <>
      <PreviewWater manifest={manifest} {...fit} />
      <group position={fit.offset} scale={fit.scale}>{children}</group>
    </>
  )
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
  const startedAt = useRef(0)
  const readyFrame = useRef<number | null>(null)
  const readyCallbackRef = useRef(onReady)
  readyCallbackRef.current = onReady
  const errorCallbackRef = useRef(onError)
  errorCallbackRef.current = onError

  useEffect(() => {
    const controller = new AbortController()
    let mounted: PureCodeShipAssembly | null = null
    startedAt.current = performance.now()
    if (typeof window !== 'undefined') window.__homeShipPreviewPerf = { logicalId, totalMs: 0, ready: false }
    elapsedRef.current = 0

    void loadPureCodeShip(logicalId, { qualityTier: 'low', geometryTier: 'low' }, controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) {
          loaded.dispose()
          return
        }
        mounted = loaded
        setAssembly(loaded)
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          errorCallbackRef.current()
        }
      })

    return () => {
      controller.abort()
      if (readyFrame.current !== null) cancelAnimationFrame(readyFrame.current)
      readyFrame.current = null
      if (window.__homeShipPreviewPerf?.logicalId === logicalId) delete window.__homeShipPreviewPerf
      if (mounted) {
        mounted.dispose()
        mounted = null
      }
    }
  }, [logicalId])

  useFrame((_, delta) => {
    if (!assembly) return
    // 真实首帧提交后再隐藏海报；离屏时 frameloop=never 不会提前宣布可见。
    if (readyFrame.current === null) {
      readyFrame.current = requestAnimationFrame(() => {
        window.__homeShipPreviewPerf = {
          logicalId, totalMs: Math.round((performance.now() - startedAt.current) * 10) / 10, ready: true,
        }
        readyCallbackRef.current()
      })
    }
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

  return assembly ? <primitive object={assembly.root} /> : null
}

export function ShipModelPreview(props: ShipModelPreviewProps) {
  return <ShipModelPreviewSession {...props} />
}

function ShipModelPreviewSession({
  active = true,
  logicalId,
  modelPath,
  onInteractionStart,
  onInteractionEnd,
}: ShipModelPreviewProps) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const isInteractingRef = useRef(false)
  const [status, setStatus] = useState<{ path: string, ready: boolean } | null>(null)
  const isModelReady = status?.path === modelPath && status.ready
  const loadFailed = status?.path === modelPath && !status.ready

  const resolvedLogicalId = logicalId ?? resolveLogicalIdFromPreviewToken(modelPath)
  const posterPath = getShipModelPosterPath(modelPath)
  const isStaticOnly = shouldForceStaticByConnection(getConnectionHint())

  const handleModelError = () => setStatus({ path: modelPath, ready: false })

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

      {!isStaticOnly && !loadFailed ? (
        <Canvas
          frameloop={active ? 'always' : 'never'}
          className={`h-full w-full transition-opacity duration-500 ${isModelReady ? 'opacity-100' : 'opacity-60'}`}
          camera={{ position: CAMERA_POSITION, fov: PREVIEW_FOV, near: 0.07, far: 60 }}
          onPointerDown={handleInteractionStart}
          onPointerUp={handleInteractionEnd}
          onPointerLeave={handleInteractionEnd}
          dpr={[1, 1.5]}
        >
          <AutoOrbit controlsRef={controlsRef} isInteractingRef={isInteractingRef} />
          <PreviewScene logicalId={resolvedLogicalId}>
            <ModelLoadBoundary key={modelPath} onError={handleModelError}>
              <CenteredPureCodeShip
                logicalId={resolvedLogicalId}
                onReady={() => setStatus({ path: modelPath, ready: true })}
                onError={handleModelError}
              />
            </ModelLoadBoundary>
          </PreviewScene>
          <OrbitControls
            ref={controlsRef}
            enableZoom={false}
            enablePan={false}
            enableDamping
            dampingFactor={0.12}
            rotateSpeed={0.8}
            minPolarAngle={PREVIEW_POLAR_ANGLE}
            maxPolarAngle={PREVIEW_POLAR_ANGLE}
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

    controls.setAzimuthalAngle(controls.getAzimuthalAngle() + Math.min(delta, 0.1) * AUTO_ORBIT_SPEED)
    controls.update()
  })

  return null
}
