import { useState } from 'react'
import { motion } from 'motion/react'

const THREADS = [1, 2, 4, 8, 16, 32]
const CORES = 8

type Kind = 'linear' | 'cpu' | 'io'

/** Amdahl: speedup = 1 / ((1-p) + p/n). CPU-bound work is capped at the core count. */
function speedup(kind: Kind, n: number) {
  if (kind === 'linear') return 1 / (1 + 0.04 * (n - 1)) // no parallel part, only overhead
  if (kind === 'cpu') {
    const p = 0.9
    const eff = Math.min(n, CORES)
    const overhead = n > CORES ? 0.02 * (n - CORES) : 0
    return 1 / (1 - p + p / eff + overhead)
  }
  // I/O-bound: threads mostly wait, so many more threads than cores still help
  return Math.min(n * 0.95, 28)
}

const META: Record<Kind, { label: string; color: string; text: string }> = {
  linear: {
    label: 'Linear / sequential',
    color: '#f87171',
    text: 'Each step needs the previous one (e.g. a running hash, parsing a stream in order). Extra threads only add overhead, so it gets SLOWER.',
  },
  cpu: {
    label: 'CPU-bound, 90% parallel',
    color: '#4fd1ff',
    text: "Amdahl's law: the 10% serial part caps the speed-up. It is fast up to the core count (8), then context switching eats the gains.",
  },
  io: {
    label: 'I/O-bound',
    color: '#34d399',
    text: 'Threads spend most of their time waiting on the network or disk. While one waits, another runs, so it scales far beyond the core count (or use virtual threads).',
  },
}

export function Speedup() {
  const [kind, setKind] = useState<Kind>('cpu')
  const max = kind === 'linear' ? 2 : kind === 'cpu' ? 8 : 32
  const ticks = kind === 'linear' ? [0.5, 1, 1.5] : kind === 'cpu' ? [1, 2, 4, 6] : [1, 8, 16, 24]
  const H = 260
  const meta = META[kind]

  return (
    <div className="diagram" style={{ padding: 20 }}>
      <div className="btn-row" style={{ marginBottom: 14 }}>
        {(Object.keys(META) as Kind[]).map((k) => (
          <button
            key={k}
            className={`btn ${kind === k ? '' : 'btn-ghost'}`}
            onClick={() => setKind(k)}
            style={kind === k ? { borderColor: META[k].color, color: META[k].color, background: META[k].color + '22' } : {}}
          >
            {META[k].label}
          </button>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: 26, alignItems: 'end' }}>
        <div>
          <div style={{ position: 'relative', height: H, display: 'flex', alignItems: 'flex-end', gap: 22, borderBottom: '1px solid var(--border)', paddingLeft: 40 }}>
            {ticks.map((v) => (
              <div
                key={v}
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: (v / max) * H,
                  borderTop: `1px dashed ${v === 1 ? 'rgba(251,191,36,0.45)' : 'rgba(140,170,255,0.12)'}`,
                  transition: 'bottom 0.5s',
                  fontSize: 12,
                  color: 'var(--muted)',
                  fontFamily: 'var(--mono)',
                }}
              >
                {v}×
              </div>
            ))}
            {THREADS.map((n, i) => {
              const s = speedup(kind, n)
              return (
                <div key={n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%', position: 'relative' }}>
                  <motion.div
                    animate={{ opacity: 1 }}
                    style={{ fontFamily: 'var(--mono)', fontSize: 14, marginBottom: 4, color: meta.color }}
                  >
                    {s.toFixed(1)}×
                  </motion.div>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: Math.max(3, (s / max) * H) }}
                    transition={{ type: 'spring', stiffness: 90, damping: 15, delay: i * 0.06 }}
                    style={{
                      width: '100%',
                      borderRadius: '8px 8px 0 0',
                      background: `linear-gradient(180deg, ${meta.color}, ${meta.color}33)`,
                      boxShadow: `0 0 24px ${meta.color}44`,
                    }}
                  />
                </div>
              )
            })}
          </div>
          <div style={{ display: 'flex', gap: 22, paddingLeft: 40, marginTop: 6 }}>
            {THREADS.map((n) => (
              <div key={n} style={{ flex: 1, textAlign: 'center', fontFamily: 'var(--mono)', fontSize: 14 }}>
                {n}
                {n === CORES && <div style={{ fontSize: 11, color: 'var(--amber)' }}>= cores</div>}
              </div>
            ))}
          </div>
          <div className="muted" style={{ textAlign: 'center', fontSize: 13, marginTop: 4 }}>threads → speed-up vs 1 thread (illustrative)</div>
        </div>
        <motion.div key={kind} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="card">
          <h3 style={{ color: meta.color }}>{meta.label}</h3>
          <p>{meta.text}</p>
          <p className="muted" style={{ marginTop: 10, fontFamily: 'var(--mono)', fontSize: 14 }}>
            Amdahl: S(n) = 1 / ((1 − p) + p / n)
          </p>
        </motion.div>
      </div>
    </div>
  )
}
