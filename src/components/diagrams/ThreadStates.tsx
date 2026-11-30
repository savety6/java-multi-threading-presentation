import { useState } from 'react'
import { motion } from 'motion/react'

type State = 'NEW' | 'RUNNABLE' | 'BLOCKED' | 'WAITING' | 'TIMED_WAITING' | 'TERMINATED'

const POS: Record<State, [number, number]> = {
  NEW: [90, 140],
  RUNNABLE: [330, 140],
  BLOCKED: [800, 40],
  WAITING: [800, 140],
  TIMED_WAITING: [800, 240],
  TERMINATED: [330, 300],
}

const COLOR: Record<State, string> = {
  NEW: '#94a0bf',
  RUNNABLE: '#34d399',
  BLOCKED: '#f87171',
  WAITING: '#fbbf24',
  TIMED_WAITING: '#fb923c',
  TERMINATED: '#a78bfa',
}

type Edge = { from: State; to: State; label: string; bend?: number }

const EDGES: Edge[] = [
  { from: 'NEW', to: 'RUNNABLE', label: 'start()' },
  { from: 'RUNNABLE', to: 'BLOCKED', label: 'enter synchronized (busy)', bend: -22 },
  { from: 'BLOCKED', to: 'RUNNABLE', label: 'monitor acquired', bend: -22 },
  { from: 'RUNNABLE', to: 'WAITING', label: 'wait() · join() · park()', bend: -20 },
  { from: 'WAITING', to: 'RUNNABLE', label: 'notify() · unpark()', bend: -20 },
  { from: 'RUNNABLE', to: 'TIMED_WAITING', label: 'sleep(ms) · wait(ms)', bend: -22 },
  { from: 'TIMED_WAITING', to: 'RUNNABLE', label: 'timeout · notify()', bend: -22 },
  { from: 'RUNNABLE', to: 'TERMINATED', label: 'run() returns' },
]

function trim(a: [number, number], b: [number, number]): [number, number] {
  // move point a towards b until it leaves a 144x44 pill
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const t = Math.min(dx ? 76 / Math.abs(dx) : Infinity, dy ? 26 / Math.abs(dy) : Infinity)
  return [a[0] + dx * t, a[1] + dy * t]
}

function path(e: Edge) {
  const [x1, y1] = trim(POS[e.from], POS[e.to])
  const [x2, y2] = trim(POS[e.to], POS[e.from])
  const mx = (x1 + x2) / 2
  const my = (y1 + y2) / 2
  const dx = x2 - x1
  const dy = y2 - y1
  const len = Math.hypot(dx, dy) || 1
  const b = e.bend ?? 0
  const cx = mx + (-dy / len) * b
  const cy = my + (dx / len) * b
  return { d: `M${x1},${y1} Q${cx},${cy} ${x2},${y2}`, lx: mx + (-dy / len) * b * 0.6, ly: my + (dx / len) * b * 0.6 }
}

/** Clickable Thread.State machine: click an outgoing transition to move the thread. */
export function ThreadStates() {
  const [state, setState] = useState<State>('NEW')
  const [x, y] = POS[state]

  return (
    <div className="diagram">
      <svg viewBox="0 0 900 340">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" fill="#94a0bf" />
          </marker>
          <filter id="glow">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {EDGES.map((e) => {
          const p = path(e)
          const active = e.from === state
          return (
            <g
              key={e.from + e.to}
              onClick={() => active && setState(e.to)}
              style={{ cursor: active ? 'pointer' : 'default' }}
            >
              <path d={p.d} stroke="transparent" strokeWidth={18} fill="none" />
              <motion.path
                d={p.d}
                fill="none"
                markerEnd="url(#arr)"
                animate={{
                  stroke: active ? '#4fd1ff' : '#3a4565',
                  strokeWidth: active ? 2.5 : 1.4,
                }}
                strokeDasharray={active ? '6 5' : undefined}
              />
              <motion.text
                x={p.lx}
                y={p.ly}
                textAnchor="middle"
                fontSize={13}
                fontFamily="var(--mono)"
                stroke="#070a14"
                strokeWidth={5}
                paintOrder="stroke"
                animate={{ fill: active ? '#e8ecf8' : '#5b6688' }}
              >
                {e.label}
              </motion.text>
            </g>
          )
        })}
        {(Object.keys(POS) as State[]).map((s) => {
          const [sx, sy] = POS[s]
          const on = s === state
          return (
            <g key={s}>
              <motion.rect
                x={sx - 72}
                y={sy - 22}
                width={144}
                height={44}
                rx={22}
                animate={{
                  fill: on ? COLOR[s] + '33' : 'rgba(10,14,28,0.9)',
                  stroke: COLOR[s],
                  strokeWidth: on ? 2.5 : 1,
                }}
                filter={on ? 'url(#glow)' : undefined}
              />
              <text x={sx} y={sy + 5} textAnchor="middle" fontSize={14} fontWeight={700} fill={COLOR[s]} fontFamily="var(--mono)">
                {s}
              </text>
            </g>
          )
        })}
        <motion.circle
          r={9}
          fill="#fff"
          filter="url(#glow)"
          animate={{ cx: x, cy: y - 34 }}
          transition={{ type: 'spring', stiffness: 90, damping: 14 }}
        />
      </svg>
      <div className="btn-row" style={{ justifyContent: 'space-between' }}>
        <span className="muted" style={{ fontSize: 15 }}>
          Click a <span className="hl">highlighted arrow</span> to move the thread · <code>Thread.getState()</code> →{' '}
          <b style={{ color: COLOR[state] }}>{state}</b>
        </span>
        <button className="btn btn-ghost" onClick={() => setState('NEW')}>
          new Thread()
        </button>
      </div>
    </div>
  )
}
