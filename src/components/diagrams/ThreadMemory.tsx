import { motion } from 'motion/react'

/** Process memory layout: shared code/heap, one stack + registers per thread. */
const THREADS = [
  { name: 'Thread 1', color: 'var(--cyan)' },
  { name: 'Thread 2', color: 'var(--violet)' },
  { name: 'Thread 3', color: 'var(--pink)' },
]

export function ThreadMemory() {
  return (
    <div className="diagram" style={{ padding: 20 }}>
      <div className="kicker">One process</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 14 }}>
        {[
          ['Code (text)', 'compiled instructions', 'var(--green)'],
          ['Heap', 'objects · new · shared', 'var(--amber)'],
          ['Static / globals', 'class fields', 'var(--green)'],
          ['Open files · sockets', 'OS resources', 'var(--green)'],
        ].map(([t, d, c], i) => (
          <motion.div
            key={t}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 + i * 0.08 }}
            style={{
              border: `1px solid ${c}`,
              borderRadius: 10,
              padding: '8px 12px',
              background: 'rgba(255,255,255,0.03)',
            }}
          >
            <div style={{ color: c, fontWeight: 700, fontSize: 16 }}>{t}</div>
            <div className="muted" style={{ fontSize: 13 }}>{d}</div>
          </motion.div>
        ))}
      </div>
      <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginBottom: 10 }}>
        ▲ shared by every thread ▲
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
        {THREADS.map((t, i) => (
          <motion.div
            key={t.name}
            initial={{ opacity: 0, y: 30, rotateX: -40 }}
            animate={{ opacity: 1, y: 0, rotateX: 0 }}
            transition={{ delay: 0.5 + i * 0.12, type: 'spring', stiffness: 120 }}
            style={{ border: `1px solid ${t.color}`, borderRadius: 12, padding: 10, fontSize: 14 }}
          >
            <div style={{ color: t.color, fontWeight: 700, marginBottom: 6 }}>{t.name}</div>
            <div style={{ display: 'flex', gap: 8 }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column-reverse', gap: 3, height: 74 }}>
                {Array.from({ length: 3 + i }).map((_, k) => (
                  <motion.div
                    key={k}
                    animate={{ opacity: [0.35, 1, 0.35] }}
                    transition={{ duration: 2, repeat: Infinity, delay: k * 0.3 + i * 0.5 }}
                    style={{ height: 12, borderRadius: 3, background: t.color, opacity: 0.6 }}
                  />
                ))}
              </div>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 12, lineHeight: 1.6 }}>
                <div>stack</div>
                <div style={{ color: 'var(--pink)' }}>SP</div>
                <div style={{ color: 'var(--cyan)' }}>PC</div>
                <div className="muted">regs</div>
              </div>
            </div>
          </motion.div>
        ))}
      </div>
      <div className="muted" style={{ fontSize: 13, textAlign: 'center', marginTop: 10 }}>
        ▼ private to each thread ▼
      </div>
    </div>
  )
}
