import { useEffect, useState } from 'react'
import { motion } from 'motion/react'

type Op = { t: 0 | 1; text: string; reg?: number; mem?: number; lock?: 0 | 1 | null }

// count++ is really three instructions: LOAD, ADD, STORE
const UNSAFE: Op[] = [
  { t: 0, text: 'LOAD  count → r = 0', reg: 0 },
  { t: 1, text: 'LOAD  count → r = 0', reg: 0 },
  { t: 0, text: 'ADD   r = r + 1 → 1', reg: 1 },
  { t: 1, text: 'ADD   r = r + 1 → 1', reg: 1 },
  { t: 0, text: 'STORE count ← 1', mem: 1 },
  { t: 1, text: 'STORE count ← 1   💥 lost update', mem: 1 },
]

const SAFE: Op[] = [
  { t: 0, text: 'lock()  ✔ acquired', lock: 0 },
  { t: 1, text: 'lock()  ⏳ blocked…', lock: 0 },
  { t: 0, text: 'LOAD  count → r = 0', reg: 0, lock: 0 },
  { t: 0, text: 'ADD   r = r + 1 → 1', reg: 1, lock: 0 },
  { t: 0, text: 'STORE count ← 1', mem: 1, lock: 0 },
  { t: 0, text: 'unlock()', lock: null },
  { t: 1, text: 'lock()  ✔ acquired', lock: 1 },
  { t: 1, text: 'LOAD  count → r = 1', reg: 1, lock: 1 },
  { t: 1, text: 'ADD   r = r + 1 → 2', reg: 2, lock: 1 },
  { t: 1, text: 'STORE count ← 2   ✅', mem: 2, lock: 1 },
  { t: 1, text: 'unlock()', lock: null },
]

const C = ['#4fd1ff', '#f472b6']

export function RaceCondition() {
  const [safe, setSafe] = useState(false)
  const [i, setI] = useState(0)
  const ops = safe ? SAFE : UNSAFE

  useEffect(() => {
    if (i >= ops.length) return
    const id = setTimeout(() => setI(i + 1), 900)
    return () => clearTimeout(id)
  }, [i, ops.length])

  const shown = ops.slice(0, i)
  const mem = shown.reduce((m, o) => (o.mem !== undefined ? o.mem : m), 0)
  const lock = shown.reduce<0 | 1 | null>((l, o) => (o.lock !== undefined ? o.lock : l), null)
  const regs = [0, 1].map((t) => shown.filter((o) => o.t === t && o.reg !== undefined).at(-1)?.reg ?? '–')
  const finished = i >= ops.length

  return (
    <div className="diagram" style={{ padding: 20 }}>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 200px 1fr', gap: 20, alignItems: 'start' }}>
        {[0, 1].map((t) => (
          <div key={t} style={{ gridColumn: t === 0 ? 1 : 3, gridRow: 1 }}>
            <div className="kicker" style={{ color: C[t] }}>
              Thread {t === 0 ? 'A' : 'B'} · register r = {String(regs[t])}
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minHeight: 280 }}>
              {shown.map((o, k) =>
                o.t === t ? (
                  <motion.div
                    key={k}
                    initial={{ opacity: 0, x: t === 0 ? -30 : 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    style={{
                      fontFamily: 'var(--mono)',
                      fontSize: 14,
                      height: 28,
                      padding: '3px 10px',
                      borderRadius: 8,
                      border: `1px solid ${C[t]}55`,
                      background: o.text.includes('💥') ? 'rgba(248,113,113,0.18)' : `${C[t]}11`,
                    }}
                  >
                    <span className="muted">{k + 1}. </span>
                    {o.text}
                  </motion.div>
                ) : (
                  <div key={k} style={{ height: 28 }} />
                ),
              )}
            </div>
          </div>
        ))}
        <div style={{ gridColumn: 2, gridRow: 1, textAlign: 'center', paddingTop: 30 }}>
          <div className="kicker">shared heap</div>
          <motion.div
            key={mem}
            initial={{ scale: 1.5, color: '#fff' }}
            animate={{ scale: 1, color: finished && !safe ? '#f87171' : '#34d399' }}
            style={{ fontSize: 64, fontWeight: 800, fontFamily: 'var(--mono)' }}
          >
            {mem}
          </motion.div>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 15 }}>count</div>
          {safe && (
            <motion.div
              animate={{
                x: lock === null ? 0 : lock === 0 ? -60 : 60,
                rotate: lock === null ? 0 : lock === 0 ? -15 : 15,
              }}
              transition={{ type: 'spring', stiffness: 160, damping: 14 }}
              style={{ fontSize: 44, marginTop: 20 }}
            >
              🔒
            </motion.div>
          )}
          {finished && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} style={{ marginTop: 14, fontSize: 15 }}>
              expected <b>2</b>, got{' '}
              <b style={{ color: safe ? 'var(--green)' : 'var(--red)' }}>{mem}</b>
            </motion.div>
          )}
        </div>
      </div>
      <div className="btn-row" style={{ marginTop: 10 }}>
        <button className="btn" onClick={() => setI(0)}>
          ↻ Replay
        </button>
        <label className="toggle">
          <input
            type="checkbox"
            checked={safe}
            onChange={(e) => {
              setSafe(e.target.checked)
              setI(0)
            }}
          />
          <span className="track" />
          use a lock (<code>synchronized</code>)
        </label>
      </div>
    </div>
  )
}
