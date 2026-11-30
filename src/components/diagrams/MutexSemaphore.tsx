import { useEffect, useRef, useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'

type T = { id: number; color: string; left: number }
const COLORS = ['#4fd1ff', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#fb923c', '#60a5fa', '#2dd4bf']

/**
 * Critical-section simulator.
 * permits = 1 → behaves like a mutex; permits = N → counting semaphore.
 * Threads queue at the door, acquire a permit, work, then release it.
 */
export function MutexSemaphore() {
  const [permits, setPermits] = useState(1)
  const [waiting, setWaiting] = useState<T[]>([])
  const [inside, setInside] = useState<T[]>([])
  const [finished, setFinished] = useState(0)
  const id = useRef(0)

  const spawn = (n: number) =>
    setWaiting((w) => [
      ...w,
      ...Array.from({ length: n }, () => {
        const i = ++id.current
        return { id: i, color: COLORS[i % COLORS.length], left: 4 + Math.floor(Math.random() * 4) }
      }),
    ])

  // simulation tick: work inside, release when done, let waiters acquire free permits
  const [tick, setTick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setTick((n) => n + 1), 450)
    return () => clearInterval(t)
  }, [])
  useEffect(() => {
    if (tick === 0) return
    setInside((ins) => ins.map((x) => ({ ...x, left: x.left - 1 })).filter((x) => x.left > 0))
    setFinished((f) => f + inside.filter((x) => x.left <= 1).length)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run once per tick only
  }, [tick])

  useEffect(() => {
    const free = permits - inside.length
    if (free <= 0 || waiting.length === 0) return
    const t = setTimeout(() => {
      const take = waiting.slice(0, free)
      setWaiting((w) => w.slice(take.length))
      setInside((ins) => [...ins, ...take])
    }, 200)
    return () => clearTimeout(t)
  }, [waiting, inside, permits])

  const free = Math.max(0, permits - inside.length)

  return (
    <LayoutGroup>
      <div className="diagram" style={{ padding: 18 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 130px 1.2fr', gap: 18, alignItems: 'stretch', minHeight: 250 }}>
          <div>
            <div className="kicker">waiting (blocked)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignContent: 'flex-start' }}>
              {waiting.map((t) => (
                <Dot key={t.id} t={t} />
              ))}
              {!waiting.length && <span className="muted" style={{ fontSize: 14 }}>nobody waiting</span>}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
            <div className="kicker" style={{ color: 'var(--amber)' }}>
              {permits === 1 ? 'mutex' : 'semaphore'}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center' }}>
              {Array.from({ length: permits }).map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ opacity: i < free ? 1 : 0.18, scale: i < free ? 1 : 0.8, rotate: i < free ? 0 : 25 }}
                  style={{ fontSize: 30 }}
                  title="permit"
                >
                  🔑
                </motion.div>
              ))}
            </div>
            <div style={{ fontFamily: 'var(--mono)', fontSize: 14, textAlign: 'center' }}>
              available: <b style={{ color: free ? 'var(--green)' : 'var(--red)' }}>{free}</b>/{permits}
            </div>
            <motion.div
              animate={{ height: [140, 150, 140] }}
              transition={{ repeat: Infinity, duration: 2 }}
              style={{
                width: 10,
                borderRadius: 6,
                background: free ? 'var(--green)' : 'var(--red)',
                boxShadow: `0 0 20px ${free ? '#34d399' : '#f87171'}`,
              }}
            />
          </div>

          <div
            style={{
              border: '1px solid var(--amber)',
              borderRadius: 14,
              padding: 12,
              background: 'rgba(251,191,36,0.05)',
            }}
          >
            <div className="kicker" style={{ color: 'var(--amber)' }}>
              critical section · max {permits} inside
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
              {inside.map((t) => (
                <Dot key={t.id} t={t} working />
              ))}
            </div>
          </div>
        </div>
        <div className="btn-row" style={{ marginTop: 12 }}>
          <button className="btn" onClick={() => spawn(1)}>
            + thread
          </button>
          <button className="btn" onClick={() => spawn(6)}>
            + 6 threads
          </button>
          <span className="muted" style={{ marginLeft: 14, fontSize: 15 }}>permits:</span>
          {[1, 2, 3, 4].map((n) => (
            <button key={n} className={`btn ${permits === n ? '' : 'btn-ghost'}`} onClick={() => setPermits(n)}>
              {n}
              {n === 1 ? ' (mutex)' : ''}
            </button>
          ))}
          <span className="muted" style={{ marginLeft: 'auto', fontSize: 14, fontFamily: 'var(--mono)' }}>
            done: {finished}
          </span>
        </div>
      </div>
    </LayoutGroup>
  )
}

function Dot({ t, working }: { t: T; working?: boolean }) {
  return (
    <motion.div
      layoutId={`sem-${t.id}`}
      initial={{ opacity: 0, scale: 0 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ type: 'spring', stiffness: 260, damping: 22 }}
      style={{
        width: working ? 64 : 40,
        height: 40,
        borderRadius: 20,
        background: t.color + '2a',
        border: `2px solid ${t.color}`,
        color: t.color,
        display: 'grid',
        placeItems: 'center',
        fontFamily: 'var(--mono)',
        fontSize: 13,
        fontWeight: 700,
        boxShadow: working ? `0 0 18px ${t.color}88` : 'none',
      }}
    >
      {working ? `T${t.id} ⚙` : `T${t.id}`}
    </motion.div>
  )
}
