import { motion } from 'motion/react'
import type { SlideDef } from '../components/Slide'
import { Slide } from '../components/Slide'

const AGENDA = [
  ['01', 'Threads & the OS', 'stack, SP, PC, context switches'],
  ['02', 'Inside the JVM', 'thread states, thread pools, Java 8 → 25'],
  ['03', 'Writing threads', 'Thread vs Runnable vs Callable'],
  ['04', "Java's toolbox", 'join, sleep, executors, futures, atomics'],
  ['05', 'Pitfalls & sync', 'races, deadlocks, mutex vs semaphore'],
  ['06', 'Performance', 'when it pays off + thread-safe classes'],
  ['07', 'Exercise', 'join() visualised'],
]

export const intro: SlideDef[] = [
  {
    chapter: 'Intro',
    title: 'How Multithreading Works',
    render: () => (
      <section className="hero">
        <div className="chapter-n">From the CPU to java.util.concurrent</div>
        <h1>
          How Multithreading
          <br />
          Works
        </h1>
        <p>Threads, stacks and schedulers, then the JVM, the code, the traps, and how to use it well.</p>
        <div className="hint">
          <span className="kbd">←</span>
          <span className="kbd">→</span> navigate · <span className="kbd">F</span> fullscreen · click the bar below to jump
        </div>
      </section>
    ),
  },
  {
    chapter: 'Intro',
    title: 'Agenda',
    render: () => (
      <Slide title="The journey" kicker="agenda">
        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {AGENDA.map(([n, t, d]) => (
            <motion.div key={n} className="card" whileHover={{ scale: 1.04 }}>
              <div style={{ fontFamily: 'var(--mono)', fontSize: 34, fontWeight: 800, color: 'var(--violet)', opacity: 0.8 }}>{n}</div>
              <h3 style={{ fontFamily: 'var(--sans)' }}>{t}</h3>
              <p className="muted">{d}</p>
            </motion.div>
          ))}
        </div>
      </Slide>
    ),
  },
]
