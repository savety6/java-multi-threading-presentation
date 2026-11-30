import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Code } from '../components/Code'
import { JoinVisualizer } from '../exercise/JoinVisualizer'

const C = 'Exercise'

const STARTER = `
static void doWork() {
    String name = Thread.currentThread().getName();
    long ms = ThreadLocalRandom.current().nextLong(1000, 3000);
    System.out.println(name + " started (" + ms + " ms)");
    Thread.sleep(ms);            // (try/catch omitted)
    System.out.println(name + " finished");
}

public static void main(String[] args) throws Exception {
    long start = System.currentTimeMillis();

    // TODO 1: create 3 threads "worker-1..3" running doWork()
    // TODO 2: start them
    // TODO 3: make main wait for all of them

    System.out.println("All done in "
        + (System.currentTimeMillis() - start) + " ms");
}`

const SOLUTION = `
List<Thread> workers = new ArrayList<>();
for (int i = 1; i <= 3; i++) {
    Thread t = new Thread(JoinExercise::doWork, "worker-" + i);
    workers.add(t);
    t.start();                 // 1) start ALL first
}
for (Thread t : workers) {
    t.join();                  // 2) then wait for each
}
// total ≈ MAX(work times), not the SUM`

function SolutionSlide() {
  const [show, setShow] = useState(false)
  return (
    <Slide title="Solution" kicker="try it yourself first!">
      <Cols ratio="1.2fr 1fr">
        <div style={{ position: 'relative' }}>
          <AnimatePresence mode="wait">
            {show ? (
              <motion.div key="s" initial={{ opacity: 0, rotateX: -60 }} animate={{ opacity: 1, rotateX: 0 }} exit={{ opacity: 0 }}>
                <Code title="JoinExercise.java" code={SOLUTION} highlight={[5, 8]} />
              </motion.div>
            ) : (
              <motion.button
                key="b"
                className="card"
                onClick={() => setShow(true)}
                whileHover={{ scale: 1.03 }}
                exit={{ opacity: 0, rotateX: 60 }}
                style={{ width: '100%', height: 280, fontSize: 26, color: 'var(--cyan)', cursor: 'pointer' }}
              >
                🔒 Click to reveal the solution
              </motion.button>
            )}
          </AnimatePresence>
        </div>
        <div>
          <ul>
            <li>
              <b>Start all, then join all.</b> The waits overlap, so total ≈ the slowest worker.
            </li>
            <li>
              <code>start(); join();</code> in the same loop runs the threads one after another, so it's sequential again.
            </li>
            <li>
              <b>Bonus 1:</b> rewrite it with <code>ExecutorService</code> + <code>invokeAll</code>.
            </li>
            <li>
              <b>Bonus 2:</b> use <code>CountDownLatch</code> instead of <code>join()</code>.
            </li>
            <li>
              <b>Bonus 3:</b> run 10 000 workers with <code>Thread.ofVirtual()</code>.
            </li>
          </ul>
          <Note>
            Files: <code>java/JoinExercise.java</code> and <code>java/JoinExerciseSolution.java</code>. Run them with{' '}
            <code>java JoinExercise.java</code>.
          </Note>
        </div>
      </Cols>
    </Slide>
  )
}

export const exercise: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 7',
    render: () => <ChapterTitle n={7} title="Your turn" subtitle="A small exercise: start threads, join them, and watch what happens." />,
  },
  {
    chapter: C,
    title: 'The task',
    render: () => (
      <Slide title="Exercise: join the workers" kicker="≈ 10 minutes">
        <Cols ratio="1.25fr 1fr">
          <Code title="JoinExercise.java" code={STARTER} small highlight={[13, 14, 15]} />
          <div>
            <ol style={{ margin: 0, paddingLeft: 24, lineHeight: 1.7 }}>
              <li>Create 3 threads that run <code>doWork()</code>.</li>
              <li>Start them all.</li>
              <li>
                Make <code>main</code> wait until they finish (<code>join()</code>).
              </li>
              <li>Print the total time.</li>
            </ol>
            <Note tone="warn">
              Before you run it, predict the output: in what order do the lines appear? Is the time the <b>sum</b> or the <b>max</b>?
            </Note>
            <Note>Then try it without join(), and with join() right after each start().</Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Visualise join()',
    render: () => (
      <Slide title="Visualise it: what does join() do?" kicker="pick a strategy · press Run">
        <JoinVisualizer />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Solution',
    render: () => <SolutionSlide />,
  },
  {
    chapter: C,
    title: 'Recap',
    render: () => (
      <Slide title="Recap" kicker="take-aways">
        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[
            ['Threads', 'Own stack + SP + PC. They share the heap, and the OS schedules them.'],
            ['JVM', 'Thread = OS thread. Use pools, or virtual threads on Java 21+.'],
            ['Code', 'Write Runnable/Callable tasks and let executors run them.'],
            ['Safety', 'Shared + mutable = needs sync. Mutex for data, semaphore for "how many".'],
            ['Performance', 'Only parallel work scales. I/O-bound scales beyond the cores. Measure it.'],
            ['Classes', 'StringBuilder, ConcurrentHashMap, atomics: pick the right tool.'],
          ].map(([t, d]) => (
            <div className="card" key={t}>
              <h3 style={{ fontFamily: 'var(--sans)' }}>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Thank you',
    render: () => (
      <section className="hero">
        <div className="chapter-n">t1.join(); t2.join(); you.join();</div>
        <h1>Questions?</h1>
        <p>Thanks for following along. Now go and make something run in parallel (safely).</p>
      </section>
    ),
  },
]
