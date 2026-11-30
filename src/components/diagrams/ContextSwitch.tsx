import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Ctx = { name: string; color: string; pc: number; sp: number }

const INITIAL: Ctx[] = [
  { name: 'T1', color: '#4fd1ff', pc: 0x4010, sp: 0x7ff0 },
  { name: 'T2', color: '#a78bfa', pc: 0x5200, sp: 0x6fe0 },
  { name: 'T3', color: '#f472b6', pc: 0x4a80, sp: 0x5fd0 },
]

const hex = (n: number) => '0x' + n.toString(16).toUpperCase()

/**
 * One CPU core, three threads. Each tick the running thread advances its PC/SP;
 * on a time-slice expiry the OS saves the registers into the thread's control block (TCB)
 * and loads the next thread's registers.
 */
export function ContextSwitch() {
  const [ctx, setCtx] = useState(INITIAL)
  const [running, setRunning] = useState(0)
  const [phase, setPhase] = useState<'run' | 'save' | 'load'>('run')
  const [tick, setTick] = useState(0)
  const [auto, setAuto] = useState(true)
  const [log, setLog] = useState<string[]>([])

  const step = () => {
    setTick((t) => t + 1)
    if (phase === 'run') {
      if (tick % 4 === 3) {
        setPhase('save')
        setLog((l) => [`⏰ timer interrupt → save ${ctx[running].name} registers to its TCB`, ...l].slice(0, 4))
        return
      }
      setCtx((c) =>
        c.map((x, i) => (i === running ? { ...x, pc: x.pc + 4, sp: x.sp - (tick % 2 ? 0x10 : 0) } : x)),
      )
    } else if (phase === 'save') {
      const next = (running + 1) % ctx.length
      setRunning(next)
      setPhase('load')
      setLog((l) => [`📥 scheduler picks ${ctx[next].name} → load its PC/SP into the CPU`, ...l].slice(0, 4))
    } else {
      setPhase('run')
    }
  }

  useEffect(() => {
    if (!auto) return
    const id = setInterval(step, 700)
    return () => clearInterval(id)
  })

  const cur = ctx[running]

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.1fr', gap: 24, alignItems: 'start' }}>
      <div className="diagram" style={{ padding: 22 }}>
        <div className="kicker">CPU core</div>
        <motion.div
          animate={{
            boxShadow:
              phase === 'run' ? `0 0 40px ${cur.color}55` : '0 0 40px rgba(248,113,113,0.5)',
            borderColor: phase === 'run' ? cur.color : '#f87171',
          }}
          style={{ border: '2px solid', borderRadius: 16, padding: 18, fontFamily: 'var(--mono)' }}
        >
          <div style={{ fontSize: 15, marginBottom: 10 }}>
            running:{' '}
            <AnimatePresence mode="wait">
              <motion.b
                key={phase === 'save' ? 'none' : cur.name}
                initial={{ opacity: 0, y: -8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                style={{ color: phase === 'save' ? '#f87171' : cur.color, display: 'inline-block' }}
              >
                {phase === 'save' ? 'kernel (switching…)' : cur.name}
              </motion.b>
            </AnimatePresence>
          </div>
          {[
            ['PC', hex(cur.pc), 'next instruction'],
            ['SP', hex(cur.sp), 'top of stack'],
            ['R0-R15', '…', 'general registers'],
          ].map(([k, v, d]) => (
            <div key={k} style={{ display: 'flex', gap: 12, alignItems: 'baseline', fontSize: 18 }}>
              <span style={{ width: 80, color: 'var(--muted)' }}>{k}</span>
              <motion.span
                key={v + phase}
                initial={{ opacity: 0.2, scale: 1.3 }}
                animate={{ opacity: phase === 'save' ? 0.25 : 1, scale: 1 }}
                style={{ color: cur.color, width: 100 }}
              >
                {v}
              </motion.span>
              <span className="muted" style={{ fontSize: 12 }}>{d}</span>
            </div>
          ))}
        </motion.div>
        <div className="btn-row" style={{ marginTop: 14 }}>
          <button className="btn" onClick={() => setAuto(!auto)}>
            {auto ? '⏸ Pause' : '▶ Play'}
          </button>
          <button className="btn btn-ghost" onClick={step} disabled={auto}>
            Step
          </button>
        </div>
        <div className="console" style={{ marginTop: 12, minHeight: 100 }}>
          <AnimatePresence initial={false}>
            {log.map((l) => (
              <motion.div key={l + log.length} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }}>
                {l}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div className="kicker">Thread control blocks (saved in kernel memory)</div>
        {ctx.map((c, i) => {
          const active = i === running && phase !== 'save'
          return (
            <motion.div
              key={c.name}
              layout
              animate={{
                scale: active ? 1.03 : 1,
                opacity: active ? 1 : 0.7,
                borderColor: active ? c.color : 'rgba(140,170,255,0.16)',
              }}
              style={{
                border: '1px solid',
                borderRadius: 14,
                padding: '12px 16px',
                background: 'rgba(255,255,255,0.03)',
                fontFamily: 'var(--mono)',
                fontSize: 15,
                display: 'flex',
                gap: 16,
                alignItems: 'center',
              }}
            >
              <b style={{ color: c.color, width: 30 }}>{c.name}</b>
              <span>PC {hex(c.pc)}</span>
              <span>SP {hex(c.sp)}</span>
              <span style={{ marginLeft: 'auto', color: active ? 'var(--green)' : 'var(--muted)', fontSize: 13 }}>
                {active ? 'RUNNING' : 'READY (saved)'}
              </span>
            </motion.div>
          )
        })}
        <div className="note" style={{ fontSize: 16 }}>
          A context switch costs about <b>1–10 µs</b> (save + load + cold caches). That's why we don't create
          thousands of OS threads.
        </div>
      </div>
    </div>
  )
}
