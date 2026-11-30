import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

/**
 * Two threads, two locks, opposite acquisition order.
 * phase 0: free, 1: A holds L1, 2: B holds L2, 3: A wants L2 / B wants L1 → deadlock.
 * With "fixed order" both take L1 first, so B simply waits and then proceeds.
 */
export function Deadlock() {
  const [ordered, setOrdered] = useState(false)
  const [phase, setPhase] = useState(0)

  useEffect(() => {
    if (phase >= 5) return
    if (!ordered && phase >= 3) return
    const id = setTimeout(() => setPhase(phase + 1), 1100)
    return () => clearTimeout(id)
  }, [phase, ordered])

  // owner of each lock: 'A' | 'B' | null
  let l1: string | null = null
  let l2: string | null = null
  let wantA = ''
  let wantB = ''
  let msg = ''
  if (!ordered) {
    if (phase >= 1) l1 = 'A'
    if (phase >= 2) l2 = 'B'
    if (phase >= 3) {
      wantA = 'L2'
      wantB = 'L1'
      msg = '💀 DEADLOCK: each thread waits forever for the other'
    }
  } else {
    if (phase >= 1) l1 = 'A'
    if (phase === 2) {
      l2 = 'A'
      wantB = 'L1'
      msg = 'A holds L1 + L2 · B waits for L1 (no cycle)'
    }
    if (phase === 3) {
      l1 = null
      l2 = null
      wantB = 'L1'
      msg = 'A releases both locks…'
    }
    if (phase >= 4) {
      l1 = 'B'
      l2 = 'B'
      msg = '✅ B gets L1 then L2. Same order → no cycle → no deadlock'
    }
  }

  const lockPos = { L1: 280, L2: 520 }
  const thrPos = { A: 140, B: 660 }
  const color = { A: '#4fd1ff', B: '#f472b6' } as const

  const line = (from: 'A' | 'B', lock: 'L1' | 'L2', kind: 'hold' | 'want') => (
    <motion.line
      key={from + lock + kind}
      x1={thrPos[from] + (kind === 'want' ? (from === 'A' ? 22 : -22) : 0)}
      y1={kind === 'hold' ? 124 : 116}
      x2={lockPos[lock] + (kind === 'want' ? (from === 'A' ? -18 : 18) : 0)}
      y2={200}
      stroke={kind === 'hold' ? color[from] : '#f87171'}
      strokeWidth={kind === 'hold' ? 4 : 2.5}
      strokeDasharray={kind === 'want' ? '8 6' : undefined}
      initial={{ pathLength: 0, opacity: 0 }}
      animate={{ pathLength: 1, opacity: 1, strokeDashoffset: kind === 'want' ? [0, -28] : 0 }}
      transition={{
        pathLength: { duration: 0.6 },
        strokeDashoffset: { repeat: Infinity, duration: 0.8, ease: 'linear' },
      }}
    />
  )

  return (
    <div className="diagram">
      <svg viewBox="0 0 800 300">
        {l1 && line(l1 as 'A' | 'B', 'L1', 'hold')}
        {l2 && line(l2 as 'A' | 'B', 'L2', 'hold')}
        {wantA && line('A', wantA as 'L1' | 'L2', 'want')}
        {wantB && line('B', wantB as 'L1' | 'L2', 'want')}
        {(['A', 'B'] as const).map((t) => (
          <g key={t}>
            <motion.circle
              cx={thrPos[t]}
              cy={80}
              r={42}
              fill={color[t] + '22'}
              stroke={color[t]}
              strokeWidth={2}
              animate={msg.startsWith('💀') ? { scale: [1, 1.06, 1] } : { scale: 1 }}
              transition={{ repeat: msg.startsWith('💀') ? Infinity : 0, duration: 1 }}
            />
            <text x={thrPos[t]} y={87} textAnchor="middle" fontSize={22} fontWeight={800} fill={color[t]}>
              Thread {t}
            </text>
          </g>
        ))}
        {(['L1', 'L2'] as const).map((l) => (
          <g key={l}>
            <rect x={lockPos[l] - 50} y={200} width={100} height={60} rx={12} fill="#10162a" stroke="#fbbf24" />
            <text x={lockPos[l]} y={238} textAnchor="middle" fontSize={20} fill="#fbbf24" fontFamily="var(--mono)">
              🔒 {l}
            </text>
          </g>
        ))}
        <text x={400} y={290} textAnchor="middle" fontSize={16} fill={msg.startsWith('💀') ? '#f87171' : '#34d399'}>
          {msg}
        </text>
      </svg>
      <div className="btn-row">
        <button className="btn" onClick={() => setPhase(0)}>
          ↻ Replay
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={ordered}
            onChange={(e) => {
              setOrdered(e.target.checked)
              setPhase(0)
            }}
          />
          <span className="track" />
          fix: always lock in the same order (L1 → L2)
        </label>
        <span className="muted" style={{ fontSize: 14, marginLeft: 'auto' }}>
          solid = holds · dashed = waiting for
        </span>
      </div>
    </div>
  )
}
