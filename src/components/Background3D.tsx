import { useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

/**
 * A persistent 3D scene behind the slides: glowing "threads" (strands of particles)
 * that morph into a different formation for every chapter.
 *   0 intro     – braided helix
 *   1 OS        – parallel lanes (independent threads)
 *   2 JVM       – a ring (the pool)
 *   3 code      – waves
 *   4 API       – spiral tower
 *   5 problems  – tangled chaos (race conditions)
 *   6 perf      – fan out (parallel speed-up)
 *   7 exercise  – all strands converge into one (join)
 */

const STRANDS = 7
const PER = 420
const COUNT = STRANDS * PER

const PALETTES: [string, string][] = [
  ['#4fd1ff', '#a78bfa'],
  ['#4fd1ff', '#34d399'],
  ['#fbbf24', '#f472b6'],
  ['#a78bfa', '#4fd1ff'],
  ['#34d399', '#4fd1ff'],
  ['#f87171', '#fbbf24'],
  ['#4fd1ff', '#f472b6'],
  ['#34d399', '#a78bfa'],
]

function hash(n: number) {
  const x = Math.sin(n * 127.1) * 43758.5453
  return x - Math.floor(x)
}

function target(mode: number, s: number, u: number, t: number, out: THREE.Vector3) {
  // s: strand index, u: 0..1 position along strand
  const phase = (s / STRANDS) * Math.PI * 2
  const x = (u - 0.5) * 26
  switch (mode) {
    case 0: {
      const a = u * Math.PI * 6 + phase + t * 0.4
      return out.set(x, Math.sin(a) * 2.6, Math.cos(a) * 2.6)
    }
    case 1: {
      const y = (s - (STRANDS - 1) / 2) * 1.25
      return out.set(x, y + Math.sin(u * 14 + t * 1.5 + s) * 0.15, Math.cos(u * 9 + s) * 0.4)
    }
    case 2: {
      const a = u * Math.PI * 2 + t * 0.15
      const r = 6 + (s - STRANDS / 2) * 0.35 + Math.sin(a * 6 + t + s) * 0.25
      return out.set(Math.cos(a) * r, Math.sin(a) * r * 0.55, Math.sin(a) * r * 0.6 - 2)
    }
    case 3: {
      const z = (s - (STRANDS - 1) / 2) * 1.6
      return out.set(x, Math.sin(u * 10 + t + s * 0.7) * 1.8, z)
    }
    case 4: {
      const a = u * Math.PI * 8 + phase + t * 0.3
      const r = 2 + u * 5
      return out.set(Math.cos(a) * r, (u - 0.5) * 12, Math.sin(a) * r - 3)
    }
    case 5: {
      const k = s * 13.7 + u * 40
      return out.set(
        x * 0.7 + Math.sin(k + t * 0.9) * 2.5,
        Math.sin(u * 23 + s * 3 + t * 1.3) * 3 + Math.cos(k * 0.7) * 1.2,
        Math.cos(u * 17 + s * 5 + t * 1.1) * 3,
      )
    }
    case 6: {
      const spread = (s - (STRANDS - 1) / 2) * 0.55
      return out.set(x, spread * u * 6 + Math.sin(u * 8 + t) * 0.1, Math.sin(u * 6 + s + t) * 0.6)
    }
    default: {
      // converge: strands start apart and join into one line on the right
      const j = Math.pow(1 - u, 1.6)
      const y = (s - (STRANDS - 1) / 2) * 1.3 * j
      const a = u * 18 + phase + t
      return out.set(x, y + Math.sin(a) * 0.35 * j, Math.cos(a) * 0.35 * j)
    }
  }
}

function makeDot() {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const g = c.getContext('2d')!
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  grd.addColorStop(0, 'rgba(255,255,255,1)')
  grd.addColorStop(0.25, 'rgba(255,255,255,0.8)')
  grd.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grd
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
}

function Strands({ mode }: { mode: number }) {
  const ref = useRef<THREE.Points>(null)
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const colA = useMemo(() => new THREE.Color(), [])
  const colB = useMemo(() => new THREE.Color(), [])
  const mix = useMemo(() => new THREE.Color(), [])
  const dot = useMemo(makeDot, [])

  const { positions, colors, jitter } = useMemo(() => {
    const positions = new Float32Array(COUNT * 3)
    const colors = new Float32Array(COUNT * 3)
    const jitter = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      positions[i * 3] = (hash(i) - 0.5) * 40
      positions[i * 3 + 1] = (hash(i + 1) - 0.5) * 30
      positions[i * 3 + 2] = (hash(i + 2) - 0.5) * 30
      jitter[i] = hash(i * 3.3)
    }
    return { positions, colors, jitter }
  }, [])

  useFrame((state, delta) => {
    const pts = ref.current
    if (!pts) return
    const t = state.clock.elapsedTime
    const pal = PALETTES[mode] ?? PALETTES[0]
    colA.set(pal[0])
    colB.set(pal[1])
    const k = 1 - Math.pow(0.04, delta) // frame-rate independent easing
    const pos = pts.geometry.attributes.position as THREE.BufferAttribute
    const col = pts.geometry.attributes.color as THREE.BufferAttribute
    for (let s = 0; s < STRANDS; s++) {
      for (let p = 0; p < PER; p++) {
        const i = s * PER + p
        // particles flow along their strand like work moving through a thread
        const u = (p / PER + t * 0.015 * (1 + (s % 3) * 0.3)) % 1
        target(mode, s, u, t, tmp)
        const j = jitter[i]
        tmp.x += (j - 0.5) * 0.25
        tmp.y += (hash(i + 9) - 0.5) * 0.25
        const ix = i * 3
        positions[ix] += (tmp.x - positions[ix]) * k
        positions[ix + 1] += (tmp.y - positions[ix + 1]) * k
        positions[ix + 2] += (tmp.z - positions[ix + 2]) * k
        mix.copy(colA).lerp(colB, s / (STRANDS - 1))
        const glow = 0.35 + 0.65 * Math.pow(Math.sin(u * Math.PI * 3 - t * 2 + s) * 0.5 + 0.5, 3)
        colors[ix] += (mix.r * glow - colors[ix]) * k
        colors[ix + 1] += (mix.g * glow - colors[ix + 1]) * k
        colors[ix + 2] += (mix.b * glow - colors[ix + 2]) * k
      }
    }
    pos.needsUpdate = true
    col.needsUpdate = true
    pts.rotation.y += (state.pointer.x * 0.25 - pts.rotation.y) * 0.03
    pts.rotation.x += (-state.pointer.y * 0.15 - pts.rotation.x) * 0.03
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={0.22}
        map={dot}
        vertexColors
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

function Dust() {
  const ref = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const a = new Float32Array(900 * 3)
    for (let i = 0; i < a.length; i++) a[i] = (hash(i * 7.1) - 0.5) * 70
    return a
  }, [])
  useFrame((_, d) => {
    if (ref.current) ref.current.rotation.y += d * 0.01
  })
  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.06} color="#8fa2d9" transparent opacity={0.5} depthWrite={false} />
    </points>
  )
}

function CameraRig({ chapter }: { chapter: number }) {
  useFrame((state, delta) => {
    const cam = state.camera
    const z = chapter === 0 ? 15 : 17
    const k = 1 - Math.pow(0.1, delta)
    cam.position.x += (state.pointer.x * 1.2 - cam.position.x) * k
    cam.position.y += (state.pointer.y * 0.8 - cam.position.y) * k
    cam.position.z += (z - cam.position.z) * k
    cam.lookAt(0, 0, 0)
  })
  return null
}

export function Background3D({ chapter }: { chapter: number }) {
  return (
    <div className="bg3d">
      <Canvas camera={{ position: [0, 0, 17], fov: 55 }} dpr={[1, 2]} gl={{ antialias: true }}>
        <color attach="background" args={['#05070f']} />
        <fog attach="fog" args={['#05070f', 14, 40]} />
        <Strands mode={chapter} />
        <Dust />
        <CameraRig chapter={chapter} />
      </Canvas>
    </div>
  )
}
