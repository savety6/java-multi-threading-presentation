import { useMemo, useRef, useState, type RefObject } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const CORES = 4
const COLORS = ['#4fd1ff', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#f87171', '#60a5fa', '#c084fc', '#2dd4bf', '#fb923c']

function corePos(i: number) {
  return new THREE.Vector3((i - (CORES - 1) / 2) * 2.6, 0, 0)
}

function Core({ i, busy }: { i: number; busy: RefObject<number[]> }) {
  const mat = useRef<THREE.MeshStandardMaterial>(null)
  const p = corePos(i)
  useFrame(() => {
    if (!mat.current) return
    const on = busy.current[i] >= 0
    const target = on ? new THREE.Color(COLORS[busy.current[i] % COLORS.length]) : new THREE.Color('#1a2340')
    mat.current.emissive.lerp(target, 0.08)
  })
  return (
    <group position={p}>
      <mesh>
        <boxGeometry args={[1.8, 0.35, 1.8]} />
        <meshStandardMaterial ref={mat} color="#0c1226" emissiveIntensity={0.55} metalness={0.6} roughness={0.3} />
      </mesh>
      <mesh position={[0, -0.2, 0]}>
        <boxGeometry args={[2.1, 0.08, 2.1]} />
        <meshStandardMaterial color="#1b2547" metalness={0.8} roughness={0.4} />
      </mesh>
    </group>
  )
}

function Threads({ n, busy }: { n: number; busy: RefObject<number[]> }) {
  const refs = useRef<(THREE.Mesh | null)[]>([])
  const slice = useRef(0)
  const order = useRef<number[]>([])
  const tmp = useMemo(() => new THREE.Vector3(), [])

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime
    // every 1.4s: time slice ends, round-robin the run queue
    const s = Math.floor(t / 1.4)
    if (order.current.length !== n) order.current = Array.from({ length: n }, (_, i) => i)
    if (s !== slice.current && order.current.length > CORES) {
      slice.current = s
      const q = order.current
      for (let k = 0; k < Math.min(CORES, q.length); k++) q.push(q.shift()!)
    }
    const q = order.current
    const nextBusy = Array(CORES).fill(-1)
    q.forEach((th, rank) => {
      const m = refs.current[th]
      if (!m) return
      if (rank < CORES) {
        nextBusy[rank] = th
        tmp.copy(corePos(rank)).add(new THREE.Vector3(0, 0.75 + Math.sin(t * 6 + th) * 0.08, 0))
      } else {
        // waiting threads orbit in a "ready queue" ring behind the cores
        const w = rank - CORES
        const a = (w / Math.max(1, q.length - CORES)) * Math.PI * 2 + t * 0.4
        tmp.set(Math.cos(a) * 5.4, 1.8 + Math.sin(a * 2) * 0.3, -2.2 + Math.sin(a) * 1.2)
      }
      m.position.lerp(tmp, 1 - Math.pow(0.002, delta))
      const sc = rank < CORES ? 1.25 : 0.8
      m.scale.lerp(new THREE.Vector3(sc, sc, sc), 0.1)
    })
    busy.current = nextBusy
  })

  return (
    <>
      {Array.from({ length: n }).map((_, i) => (
        <mesh key={i} ref={(el) => {
            refs.current[i] = el
          }} position={[0, 3, -3]}>
          <sphereGeometry args={[0.28, 32, 32]} />
          <meshStandardMaterial color={COLORS[i % COLORS.length]} emissive={COLORS[i % COLORS.length]} emissiveIntensity={0.9} />
        </mesh>
      ))}
    </>
  )
}

function Rig() {
  useFrame((state) => {
    const t = state.clock.elapsedTime
    state.camera.position.x = Math.sin(t * 0.15) * 2 + state.pointer.x * 1.5
    state.camera.position.y = 3.6 + state.pointer.y * 0.8
    state.camera.lookAt(0, 0.4, 0)
  })
  return null
}

/** 3D scheduler: N threads round-robin over 4 CPU cores. */
export function CoresScene() {
  const [n, setN] = useState(7)
  const busy = useRef<number[]>(Array(CORES).fill(-1))
  return (
    <div className="diagram" style={{ padding: 0, height: 430, overflow: 'hidden', position: 'relative' }}>
      <Canvas camera={{ position: [0, 3.6, 8.5], fov: 50 }} dpr={[1, 2]}>
        <ambientLight intensity={0.35} />
        <pointLight position={[0, 6, 4]} intensity={60} color="#9fb6ff" />
        <pointLight position={[-6, 2, -3]} intensity={30} color="#a78bfa" />
        {Array.from({ length: CORES }).map((_, i) => (
          <Core key={i} i={i} busy={busy} />
        ))}
        <Threads key={n} n={n} busy={busy} />
        <gridHelper args={[30, 30, '#1b2547', '#111833']} position={[0, -0.3, 0]} />
        <Rig />
      </Canvas>
      <div
        style={{ position: 'absolute', left: 16, bottom: 14, right: 16, display: 'flex', alignItems: 'center', gap: 14 }}
      >
        <span className="muted" style={{ fontSize: 14, fontFamily: 'var(--mono)' }}>
          4 cores · {n} threads
        </span>
        <input type="range" min={1} max={10} value={n} onChange={(e) => setN(Number(e.target.value))} />
        <span className="muted" style={{ fontSize: 13 }}>
          {n <= CORES ? 'every thread has a core → true parallelism' : 'more threads than cores → the OS time-slices'}
        </span>
      </div>
    </div>
  )
}
