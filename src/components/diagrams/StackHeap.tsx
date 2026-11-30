import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Code } from '../Code'

type Frame = { name: string; vars: { k: string; v: string; ref?: string }[] }
type Obj = { id: string; label: string; fields: string }
type Step = { line: number; frames: Frame[]; heap: Obj[]; note: string }

const SRC = `
public static void main(String[] args) {
    int x = 5;
    Person p = new Person("Ana");
    greet(p, x);
}

static void greet(Person who, int times) {
    String msg = "Hi " + who.name;
    print(msg);
}`

const main0: Frame = { name: 'main()', vars: [{ k: 'args', v: '→', ref: 'args' }] }
const argsObj: Obj = { id: 'args', label: 'String[]', fields: 'length = 0' }

const STEPS: Step[] = [
  { line: 1, frames: [main0], heap: [argsObj], note: 'The JVM calls main(): a new frame is pushed and SP moves up.' },
  {
    line: 2,
    frames: [{ ...main0, vars: [...main0.vars, { k: 'x', v: '5' }] }],
    heap: [argsObj],
    note: 'Primitives live directly inside the stack frame.',
  },
  {
    line: 3,
    frames: [{ ...main0, vars: [...main0.vars, { k: 'x', v: '5' }, { k: 'p', v: '→', ref: 'p1' }] }],
    heap: [argsObj, { id: 'p1', label: 'Person', fields: 'name = "Ana"' }],
    note: '`new` allocates the object on the HEAP. The stack only keeps a reference (address).',
  },
  {
    line: 4,
    frames: [
      { ...main0, vars: [...main0.vars, { k: 'x', v: '5' }, { k: 'p', v: '→', ref: 'p1' }] },
      { name: 'greet()', vars: [{ k: 'who', v: '→', ref: 'p1' }, { k: 'times', v: '5' }, { k: 'ret', v: 'main:4' }] },
    ],
    heap: [argsObj, { id: 'p1', label: 'Person', fields: 'name = "Ana"' }],
    note: 'Calling greet() pushes a new frame. The return address is saved so the CPU knows where to jump back.',
  },
  {
    line: 8,
    frames: [
      { ...main0, vars: [...main0.vars, { k: 'x', v: '5' }, { k: 'p', v: '→', ref: 'p1' }] },
      {
        name: 'greet()',
        vars: [
          { k: 'who', v: '→', ref: 'p1' },
          { k: 'times', v: '5' },
          { k: 'ret', v: 'main:4' },
          { k: 'msg', v: '→', ref: 's1' },
        ],
      },
    ],
    heap: [argsObj, { id: 'p1', label: 'Person', fields: 'name = "Ana"' }, { id: 's1', label: 'String', fields: '"Hi Ana"' }],
    note: 'The CPU jumps stack → heap (read who.name) → heap (allocate msg) → stack (store the reference).',
  },
  {
    line: 4,
    frames: [{ ...main0, vars: [...main0.vars, { k: 'x', v: '5' }, { k: 'p', v: '→', ref: 'p1' }] }],
    heap: [argsObj, { id: 'p1', label: 'Person', fields: 'name = "Ana"' }, { id: 's1', label: 'String', fields: '"Hi Ana" (garbage)' }],
    note: 'greet() returns: its frame is popped instantly and SP moves down. "Hi Ana" is now unreachable, so the GC will clean it up later.',
  },
]

export function StackHeap() {
  const [i, setI] = useState(0)
  const s = STEPS[i]
  const refs = new Set(s.frames.flatMap((f) => f.vars.map((v) => v.ref).filter(Boolean)))

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.25fr', gap: 22, height: '100%' }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <Code code={SRC} highlight={[s.line]} small />
        <AnimatePresence mode="wait">
          <motion.div
            key={i}
            className="note"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            style={{ fontSize: 16 }}
          >
            {s.note}
          </motion.div>
        </AnimatePresence>
        <div className="btn-row">
          <button className="btn btn-ghost" onClick={() => setI(Math.max(0, i - 1))} disabled={i === 0}>
            ◀ Back
          </button>
          <button className="btn" onClick={() => setI(Math.min(STEPS.length - 1, i + 1))} disabled={i === STEPS.length - 1}>
            Step ▶
          </button>
          <button className="btn btn-ghost" onClick={() => setI(0)}>
            Reset
          </button>
          <span className="muted" style={{ fontSize: 14 }}>
            step {i + 1}/{STEPS.length}
          </span>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
        <div className="diagram" style={{ display: 'flex', flexDirection: 'column' }}>
          <div className="kicker" style={{ color: 'var(--violet)' }}>Thread stack</div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column-reverse', gap: 8, position: 'relative' }}>
            <AnimatePresence>
              {s.frames.map((f, fi) => (
                <motion.div
                  key={f.name}
                  layout
                  initial={{ opacity: 0, y: -40, scale: 0.9 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -40, scale: 0.9, transition: { duration: 0.3 } }}
                  transition={{ type: 'spring', stiffness: 220, damping: 22 }}
                  style={{
                    border: `1px solid ${fi === s.frames.length - 1 ? 'var(--violet)' : 'var(--border)'}`,
                    borderRadius: 10,
                    padding: '8px 10px',
                    background: 'rgba(167,139,250,0.08)',
                    fontFamily: 'var(--mono)',
                    fontSize: 14,
                    position: 'relative',
                  }}
                >
                  <div style={{ color: 'var(--violet)', fontWeight: 700 }}>{f.name}</div>
                  {f.vars.map((v) => (
                    <motion.div
                      layout
                      key={v.k}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      style={{ display: 'flex', justifyContent: 'space-between' }}
                    >
                      <span>{v.k}</span>
                      <span style={{ color: v.ref ? 'var(--amber)' : 'var(--green)' }}>
                        {v.ref ? `@${v.ref} →` : v.v}
                      </span>
                    </motion.div>
                  ))}
                </motion.div>
              ))}
            </AnimatePresence>
            <motion.div
              layout
              style={{
                order: 99,
                fontFamily: 'var(--mono)',
                fontSize: 13,
                color: 'var(--pink)',
                fontWeight: 700,
              }}
              transition={{ type: 'spring', stiffness: 200, damping: 20 }}
            >
              ◀ SP (stack pointer)
            </motion.div>
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>grows ↑ · per thread · LIFO</div>
        </div>

        <div className="diagram">
          <div className="kicker" style={{ color: 'var(--amber)' }}>Heap (shared)</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <AnimatePresence>
              {s.heap.map((o) => {
                const live = refs.has(o.id)
                return (
                  <motion.div
                    key={o.id}
                    layout
                    initial={{ opacity: 0, scale: 0.4, rotate: -8 }}
                    animate={{ opacity: live ? 1 : 0.35, scale: 1, rotate: 0 }}
                    exit={{ opacity: 0, scale: 0.5 }}
                    transition={{ type: 'spring', stiffness: 200, damping: 16 }}
                    style={{
                      border: `1px dashed ${live ? 'var(--amber)' : 'var(--muted)'}`,
                      borderRadius: 12,
                      padding: '8px 12px',
                      fontFamily: 'var(--mono)',
                      fontSize: 14,
                      background: live ? 'rgba(251,191,36,0.08)' : 'transparent',
                    }}
                  >
                    <div style={{ color: 'var(--amber)' }}>
                      @{o.id} · {o.label}
                    </div>
                    <div>{o.fields}</div>
                  </motion.div>
                )
              })}
            </AnimatePresence>
          </div>
          <div className="muted" style={{ fontSize: 12, marginTop: 10 }}>
            objects · shared by all threads · cleaned by GC
          </div>
        </div>
      </div>
    </div>
  )
}
