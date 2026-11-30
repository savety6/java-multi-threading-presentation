import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup, motion } from 'motion/react'

type Task = { id: number; dur: number; color: string }
const COLORS = ['#4fd1ff', '#a78bfa', '#f472b6', '#34d399', '#fbbf24', '#fb923c']

/**
 * ExecutorService with N workers and a work queue.
 * Tasks morph (shared layoutId) from the queue into a worker and then into the "done" tray.
 */
export function ThreadPool() {
  const [workers, setWorkers] = useState(3)
  const [queue, setQueue] = useState<Task[]>([])
  const [busy, setBusy] = useState<(Task | null)[]>([null, null, null])
  const [done, setDone] = useState<Task[]>([])
  const nextId = useRef(1)

  useEffect(() => {
    setBusy((b) => Array.from({ length: workers }, (_, i) => b[i] ?? null))
  }, [workers])

  // scheduler: idle worker takes the head of the queue
  useEffect(() => {
    const idle = busy.findIndex((b) => b === null)
    if (idle === -1 || queue.length === 0) return
    const id = setTimeout(() => {
      const [head, ...rest] = queue
      setQueue(rest)
      setBusy((b) => b.map((x, i) => (i === idle ? head : x)))
    }, 250)
    return () => clearTimeout(id)
  }, [busy, queue])

  // workers finish their task after `dur` (one timer per task, started once)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())
  useEffect(() => {
    busy.forEach((t) => {
      if (!t || timers.current.has(t.id)) return
      timers.current.set(
        t.id,
        setTimeout(() => {
          timers.current.delete(t.id)
          setBusy((b) => b.map((x) => (x?.id === t.id ? null : x)))
          setDone((d) => [t, ...d].slice(0, 14))
        }, t.dur),
      )
    })
  }, [busy])
  useEffect(() => {
    const map = timers.current
    return () => {
      map.forEach(clearTimeout)
      map.clear()
    }
  }, [])

  const submit = (n: number) => {
    const tasks = Array.from({ length: n }, () => {
      const id = nextId.current++
      return { id, dur: 900 + Math.random() * 1800, color: COLORS[id % COLORS.length] }
    })
    setQueue((q) => [...q, ...tasks])
  }

  return (
    <LayoutGroup>
      <div className="diagram" style={{ padding: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.1fr 1fr 0.9fr', gap: 22, minHeight: 300 }}>
          <div>
            <div className="kicker">Work queue · BlockingQueue</div>
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 8,
                minHeight: 230,
                alignContent: 'flex-start',
                border: '1px dashed var(--border)',
                borderRadius: 12,
                padding: 10,
              }}
            >
              <AnimatePresence>
                {queue.map((t) => (
                  <TaskChip key={t.id} t={t} />
                ))}
              </AnimatePresence>
              {queue.length === 0 && <span className="muted" style={{ fontSize: 14 }}>empty: workers wait (park)</span>}
            </div>
          </div>
          <div>
            <div className="kicker">Worker threads</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {busy.map((t, i) => (
                <motion.div
                  key={i}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0, borderColor: t ? t.color : 'rgba(140,170,255,0.16)' }}
                  style={{
                    border: '1px solid',
                    borderRadius: 12,
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    height: 52,
                    fontFamily: 'var(--mono)',
                    fontSize: 14,
                  }}
                >
                  <span style={{ width: 92 }}>pool-1-t{i + 1}</span>
                  {t ? <TaskChip t={t} working /> : <span className="muted">idle</span>}
                </motion.div>
              ))}
            </div>
          </div>
          <div>
            <div className="kicker">Completed · Future.get()</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {done.map((t) => (
                <TaskChip key={t.id} t={t} finished />
              ))}
            </div>
          </div>
        </div>
        <div className="btn-row" style={{ marginTop: 16 }}>
          <button className="btn" onClick={() => submit(1)}>
            submit(task)
          </button>
          <button className="btn" onClick={() => submit(8)}>
            submit × 8
          </button>
          <span className="muted" style={{ marginLeft: 16, fontSize: 15 }}>pool size</span>
          {[1, 2, 3, 4].map((n) => (
            <button key={n} className={`btn ${workers === n ? '' : 'btn-ghost'}`} onClick={() => setWorkers(n)}>
              {n}
            </button>
          ))}
          <button
            className="btn btn-ghost"
            style={{ marginLeft: 'auto' }}
            onClick={() => {
              timers.current.forEach(clearTimeout)
              timers.current.clear()
              setQueue([])
              setDone([])
              setBusy(Array(workers).fill(null))
            }}
          >
            Reset
          </button>
        </div>
      </div>
    </LayoutGroup>
  )
}

function TaskChip({ t, working, finished }: { t: Task; working?: boolean; finished?: boolean }) {
  return (
    <motion.div
      layoutId={`task-${t.id}`}
      initial={{ opacity: 0, scale: 0.3 }}
      animate={{ opacity: finished ? 0.55 : 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.3 }}
      transition={{ type: 'spring', stiffness: 260, damping: 24 }}
      style={{
        position: 'relative',
        overflow: 'hidden',
        borderRadius: 8,
        padding: finished ? '2px 8px' : '6px 10px',
        background: t.color + '22',
        border: `1px solid ${t.color}`,
        color: t.color,
        fontFamily: 'var(--mono)',
        fontSize: finished ? 12 : 14,
        flex: working ? 1 : undefined,
      }}
    >
      {working && (
        <motion.div
          initial={{ width: '0%' }}
          animate={{ width: '100%' }}
          transition={{ duration: t.dur / 1000, ease: 'linear' }}
          style={{ position: 'absolute', left: 0, top: 0, bottom: 0, background: t.color + '33' }}
        />
      )}
      <span style={{ position: 'relative' }}>
        {finished ? '✓' : ''}task#{t.id}
      </span>
    </motion.div>
  )
}
