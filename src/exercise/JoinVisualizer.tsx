import { useEffect, useRef, useState, type ReactNode } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Mode = 'nojoin' | 'join' | 'serial'
type Lane = { name: string; color: string; start: number; end: number }

const SCALE = 12 // seconds shown on the timeline
const COLORS = ['#4fd1ff', '#a78bfa', '#f472b6']

const MODES: Record<Mode, { label: string; code: string }> = {
  nojoin: { label: 'no join()', code: 't1.start(); t2.start(); t3.start();\nprint("All done");' },
  join: {
    label: 'start all, then join all',
    code: 't1.start(); t2.start(); t3.start();\nt1.join(); t2.join(); t3.join();\nprint("All done");',
  },
  serial: {
    label: 'start + join one by one',
    code: 't1.start(); t1.join();\nt2.start(); t2.join();\nt3.start(); t3.join();\nprint("All done");',
  },
}

function plan(mode: Mode, durs: number[]) {
  const lanes: Lane[] = []
  let cursor = 0.2
  durs.forEach((d, i) => {
    const start = mode === 'serial' ? cursor : 0.2 + i * 0.12
    lanes.push({ name: `worker-${i + 1}`, color: COLORS[i], start, end: start + d })
    cursor = start + d
  })
  const lastEnd = Math.max(...lanes.map((l) => l.end))
  const mainDone = mode === 'nojoin' ? 0.55 : lastEnd + 0.05
  return { lanes, mainDone }
}

export function JoinVisualizer() {
  const [mode, setMode] = useState<Mode>('join')
  const [durs, setDurs] = useState([2.4, 3.6, 1.8])
  const [t, setT] = useState(0)
  const [running, setRunning] = useState(false)
  const raf = useRef(0)

  const { lanes, mainDone } = plan(mode, durs)
  const total = Math.max(mainDone, ...lanes.map((l) => l.end)) + 0.3

  useEffect(() => {
    if (!running) return
    const t0 = performance.now()
    const loop = (now: number) => {
      const el = (now - t0) / 1000
      setT(el)
      if (el < total) raf.current = requestAnimationFrame(loop)
      else setRunning(false)
    }
    raf.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf.current)
  }, [running, total])

  const run = () => {
    setDurs(Array.from({ length: 3 }, () => Math.round((1.4 + Math.random() * 2.2) * 10) / 10))
    setT(0)
    setRunning(true)
  }

  const events = [
    ...lanes.flatMap((l) => [
      { at: l.start, text: `${l.name} started`, color: l.color },
      { at: l.end, text: `${l.name} finished after ${(l.end - l.start).toFixed(1)}s`, color: l.color },
    ]),
    { at: mainDone, text: 'main: All done ✔', color: 'var(--amber)' },
  ]
    .filter((e) => e.at <= t)
    .sort((a, b) => a.at - b.at)

  const pct = (s: number) => `${(s / SCALE) * 100}%`
  const bug = mode === 'nojoin' && t >= mainDone && lanes.some((l) => l.end > mainDone)

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1.55fr 1fr', gap: 18, height: '100%' }}>
      <div className="diagram" style={{ padding: 16 }}>
        <div className="btn-row" style={{ marginBottom: 12 }}>
          {(Object.keys(MODES) as Mode[]).map((m) => (
            <button
              key={m}
              className={`btn ${mode === m ? '' : 'btn-ghost'}`}
              onClick={() => {
                setMode(m)
                setRunning(false)
                setT(0)
              }}
            >
              {MODES[m].label}
            </button>
          ))}
          <button className="btn" style={{ marginLeft: 'auto', background: 'rgba(52,211,153,0.2)', color: 'var(--green)', borderColor: 'var(--green)' }} onClick={run} disabled={running}>
            ▶ Run
          </button>
        </div>

        <div style={{ position: 'relative' }}>
          {/* time axis */}
          <div style={{ display: 'flex', marginLeft: 110, fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--muted)' }}>
            {Array.from({ length: SCALE + 1 }).map((_, s) => (
              <div key={s} style={{ position: 'absolute', left: `calc(110px + (100% - 110px) * ${s / SCALE})` }}>
                {s}s
              </div>
            ))}
          </div>
          <div style={{ height: 18 }} />

          {/* main lane */}
          <LaneRow name="main" color="var(--amber)">
            <motion.div
              style={{ position: 'absolute', left: 0, top: 6, bottom: 6, background: 'rgba(251,191,36,0.25)', borderRadius: 6 }}
              animate={{ width: pct(Math.min(t, mainDone)) }}
              transition={{ duration: 0 }}
            />
            {mode !== 'nojoin' && t > 0.55 && t < mainDone && (
              <div style={{ position: 'absolute', left: pct(0.6), top: 8, fontSize: 12, fontFamily: 'var(--mono)', color: 'var(--amber)' }}>
                ⏳ WAITING in join()…
              </div>
            )}
            {t >= mainDone && (
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                style={{ position: 'absolute', left: pct(mainDone), top: 4, transform: 'translateX(-50%)', fontSize: 20 }}
              >
                🏁
              </motion.div>
            )}
          </LaneRow>

          {lanes.map((l) => {
            const p = Math.max(0, Math.min(1, (t - l.start) / (l.end - l.start)))
            const alive = t >= l.start && t < l.end
            return (
              <LaneRow key={l.name} name={l.name} color={l.color}>
                <div
                  style={{
                    position: 'absolute',
                    left: pct(l.start),
                    width: pct(l.end - l.start),
                    top: 6,
                    bottom: 6,
                    borderRadius: 6,
                    border: `1px dashed ${l.color}55`,
                  }}
                />
                <div
                  style={{
                    position: 'absolute',
                    left: pct(l.start),
                    width: `calc(${pct(l.end - l.start)} * ${p})`,
                    top: 6,
                    bottom: 6,
                    borderRadius: 6,
                    background: `linear-gradient(90deg, ${l.color}55, ${l.color})`,
                    boxShadow: alive ? `0 0 16px ${l.color}` : 'none',
                  }}
                />
                {t >= l.end && (
                  <motion.div
                    initial={{ scale: 0, rotate: -90 }}
                    animate={{ scale: 1, rotate: 0 }}
                    style={{ position: 'absolute', left: `calc(${pct(l.end)} + 6px)`, top: 8, color: l.color, fontWeight: 800 }}
                  >
                    ✓
                  </motion.div>
                )}
                {mode !== 'nojoin' && t >= l.end && (
                  <svg style={{ position: 'absolute', left: pct(l.end), top: -30, overflow: 'visible' }} width="2" height="30">
                    <motion.line
                      x1={0}
                      y1={30}
                      x2={0}
                      y2={0}
                      stroke={l.color}
                      strokeWidth={2}
                      strokeDasharray="4 3"
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                    />
                  </svg>
                )}
              </LaneRow>
            )
          })}

          {/* playhead */}
          <div
            style={{
              position: 'absolute',
              top: 18,
              bottom: 0,
              left: `calc(110px + (100% - 110px) * ${Math.min(t, SCALE) / SCALE})`,
              width: 2,
              background: '#fff',
              boxShadow: '0 0 10px #fff',
              opacity: running || t > 0 ? 0.8 : 0,
            }}
          />
        </div>

        <AnimatePresence>
          {bug && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="note note-warn" style={{ marginTop: 14 }}>
              ⚠ main printed "All done" while workers were still running. Without <code>join()</code>, main does not wait.
            </motion.div>
          )}
          {mode === 'serial' && t >= mainDone && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="note note-warn" style={{ marginTop: 14 }}>
              Correct, but slow: took {mainDone.toFixed(1)}s. Joining right after starting makes it sequential again!
            </motion.div>
          )}
          {mode === 'join' && t >= mainDone && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="note note-good" style={{ marginTop: 14 }}>
              ✔ Took {mainDone.toFixed(1)}s ≈ the slowest worker, not the sum ({durs.reduce((a, b) => a + b, 0).toFixed(1)}s).
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minHeight: 0 }}>
        <div className="console" style={{ fontSize: 14 }}>
          <div className="muted">// main()</div>
          <pre style={{ margin: 0, fontFamily: 'inherit', color: 'var(--cyan)' }}>{MODES[mode].code}</pre>
        </div>
        <div className="console" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
          <div className="muted">$ java JoinExercise.java</div>
          <AnimatePresence initial={false}>
            {events.map((e) => (
              <motion.div key={e.text + e.at} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} style={{ color: e.color }}>
                <span className="muted">[{e.at.toFixed(1)}s]</span> {e.text}
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}

function LaneRow({ name, color, children }: { name: string; color: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', height: 46, borderBottom: '1px solid rgba(140,170,255,0.08)' }}>
      <div style={{ width: 110, fontFamily: 'var(--mono)', fontSize: 14, color, fontWeight: 700 }}>{name}</div>
      <div style={{ flex: 1, position: 'relative', height: '100%' }}>{children}</div>
    </div>
  )
}
