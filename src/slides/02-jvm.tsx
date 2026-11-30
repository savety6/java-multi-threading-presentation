import { motion } from 'motion/react'
import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Code } from '../components/Code'
import { Compare } from '../components/Compare'
import { ThreadStates } from '../components/diagrams/ThreadStates'
import { ThreadPool } from '../components/diagrams/ThreadPool'

const C = 'JVM'

const AREAS = [
  { t: 'Heap', d: 'all objects & arrays · GC managed', shared: true },
  { t: 'Metaspace', d: 'class metadata, static fields, constant pool', shared: true },
  { t: 'JVM stack', d: 'frames: locals + operand stack · -Xss (~1 MB)', shared: false },
  { t: 'PC register', d: 'current bytecode instruction', shared: false },
  { t: 'Native stack', d: 'for JNI / native methods', shared: false },
]

export const jvm: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 2',
    render: () => <ChapterTitle n={2} title="Inside the JVM" subtitle="How Java threads map to OS threads, the states they go through, and how thread pools work." />,
  },
  {
    chapter: C,
    title: 'Java threads = OS threads',
    render: () => (
      <Slide title="A java.lang.Thread is an OS thread" kicker="platform threads · 1 : 1">
        <Cols ratio="1fr 1fr">
          <div>
            <ul>
              <li>
                Since Java 1.3, HotSpot maps every <code>Thread</code> <b>1:1</b> to a native OS thread (pthread on Linux).
              </li>
              <li>
                <code>start()</code> asks the OS to create a thread with its own stack, then calls your <code>run()</code>{' '}
                on it.
              </li>
              <li>The OS scheduler (not the JVM) decides when it runs. Priorities are only hints.</li>
              <li>
                The JVM runs its own threads too: <b>GC</b>, <b>JIT compiler</b>, finalizer, signal dispatcher…
              </li>
            </ul>
            <Note>
              A JVM exits when all <b>non-daemon</b> threads have finished.
            </Note>
          </div>
          <div className="diagram" style={{ padding: 20 }}>
            <div className="kicker">JVM runtime data areas</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {AREAS.map((a, i) => (
                <motion.div
                  key={a.t}
                  initial={{ opacity: 0, x: 40, rotateY: -30 }}
                  animate={{ opacity: 1, x: 0, rotateY: 0 }}
                  transition={{ delay: 0.3 + i * 0.1, type: 'spring' }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '10px 14px',
                    borderRadius: 10,
                    border: `1px solid ${a.shared ? 'var(--amber)' : 'var(--violet)'}`,
                    background: a.shared ? 'rgba(251,191,36,0.07)' : 'rgba(167,139,250,0.07)',
                  }}
                >
                  <b style={{ width: 120, color: a.shared ? 'var(--amber)' : 'var(--violet)' }}>{a.t}</b>
                  <span style={{ fontSize: 15, flex: 1 }}>{a.d}</span>
                  <span style={{ fontSize: 12, fontFamily: 'var(--mono)' }} className="muted">
                    {a.shared ? 'SHARED' : 'PER THREAD'}
                  </span>
                </motion.div>
              ))}
            </div>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Thread lifecycle',
    render: () => (
      <Slide title="Thread lifecycle: Thread.State" kicker="interactive state machine">
        <ThreadStates />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Why thread pools?',
    render: () => (
      <Slide title="Why thread pools?" kicker="creation is expensive">
        <Cols ratio="1fr 1.1fr">
          <div>
            <ul>
              <li>
                Creating an OS thread costs a system call, about <b>1 MB</b> of reserved stack, and kernel bookkeeping.
                That's roughly <b>~50–100 µs</b>.
              </li>
              <li>10 000 requests → 10 000 threads → out of memory, and the CPU spends its time context switching.</li>
              <li>
                A <b>pool</b> keeps N threads alive and feeds them <b>tasks</b> from a queue. You submit <i>work</i>, not threads.
              </li>
              <li>It also gives you back-pressure, reuse, metrics and a clean shutdown.</li>
            </ul>
          </div>
          <Code
            title="ExecutorService.java"
            code={`
ExecutorService pool = Executors.newFixedThreadPool(4);

for (int i = 0; i < 100; i++) {
    int id = i;
    pool.submit(() -> handle(id));   // queued task
}

pool.shutdown();                 // no new tasks
pool.awaitTermination(1, TimeUnit.MINUTES);`}
            highlight={[1, 5]}
          />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Thread pool in action',
    render: () => (
      <Slide title="How the pool works" kicker="submit tasks · change the pool size">
        <ThreadPool />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'ThreadPoolExecutor internals',
    render: () => (
      <Slide title="ThreadPoolExecutor: the rules" kicker="what Executors.* builds for you">
        <Cols ratio="1.1fr 1fr">
          <Code
            small
            code={`
new ThreadPoolExecutor(
    4,                          // corePoolSize
    8,                          // maximumPoolSize
    30, TimeUnit.SECONDS,       // keepAlive for extra threads
    new ArrayBlockingQueue<>(100),       // work queue
    Executors.defaultThreadFactory(),
    new ThreadPoolExecutor.CallerRunsPolicy()  // when full
);`}
          />
          <div>
            <p style={{ fontSize: 17, margin: '0 0 6px' }}>
              On <code>execute(task)</code>:
            </p>
            <ol style={{ fontSize: 17, margin: 0, paddingLeft: 22, lineHeight: 1.45 }}>
              <li>fewer than <b>core</b> threads → start a new thread</li>
              <li>otherwise → put it in the <b>queue</b></li>
              <li>queue full and fewer than <b>max</b> threads → start an extra thread</li>
              <li>
                otherwise → <b>reject</b> (Abort, CallerRuns, Discard…)
              </li>
            </ol>
            <Note tone="warn">
              <code>newFixedThreadPool</code> uses an <b>unbounded</b> queue, so a flood of tasks can cause an OOM.
            </Note>
          </div>
        </Cols>
        <div style={{ marginTop: 12 }}>
          <Compare
            dense
            head={['Factory', 'What you get', 'Good for']}
            rows={[
              [<code>newFixedThreadPool(n)</code>, 'n threads, unbounded queue', 'CPU-bound work, n ≈ cores'],
              [<code>newCachedThreadPool()</code>, '0..∞ threads, 60 s idle timeout', 'many short async tasks'],
              [<code>newScheduledThreadPool(n)</code>, 'delayed / periodic tasks', 'timers, polling'],
              [<code>ForkJoinPool / commonPool()</code>, 'work-stealing deques', 'divide & conquer, parallel streams'],
            ]}
          />
        </div>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'ForkJoinPool & work stealing',
    render: () => (
      <Slide title="ForkJoinPool & work stealing" kicker="divide and conquer">
        <Cols ratio="1fr 1fr">
          <div>
            <ul>
              <li>Each worker has its <b>own deque</b> of tasks. No single shared queue to fight over.</li>
              <li>A worker pushes and pops its own tasks at the <b>head</b> (LIFO, cache-friendly).</li>
              <li>
                An idle worker <b>steals</b> from the <b>tail</b> of another worker's deque.
              </li>
              <li>
                <code>ForkJoinPool.commonPool()</code> (cores − 1 threads) runs <code>parallelStream()</code> and{' '}
                <code>CompletableFuture.*Async</code> by default.
              </li>
            </ul>
          </div>
          <Code
            small
            title="SumTask.java"
            code={`
class SumTask extends RecursiveTask<Long> {
    final int[] a; final int lo, hi;

    protected Long compute() {
        if (hi - lo <= 10_000) {          // small → just do it
            long s = 0;
            for (int i = lo; i < hi; i++) s += a[i];
            return s;
        }
        int mid = (lo + hi) >>> 1;
        SumTask left = new SumTask(a, lo, mid);
        left.fork();                        // push to my deque
        long right = new SumTask(a, mid, hi).compute();
        return right + left.join();         // maybe stolen!
    }
}`}
            highlight={[12, 14]}
          />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Java 8 vs Java 25',
    render: () => (
      <Slide title="Java 8 → Java 25: what changed" kicker="a quick look">
        <Compare
          head={['', 'Java 8 (2014)', 'Java 25 LTS (2025)']}
          rows={[
            ['Threads', 'Platform threads only (1:1 OS)', <>+ <b>virtual threads</b> (M:N, final in 21): millions are cheap</>],
            ['Async style', <>Lambdas, <code>CompletableFuture</code>, parallel streams</>, 'Plain blocking code on virtual threads, no callback chains'],
            ['Structure', 'Manual executor + futures bookkeeping', <><code>StructuredTaskScope</code> (preview): subtasks live and die together</>],
            ['Context', <><code>ThreadLocal</code></>, <><code>ScopedValue</code> (final in 25): immutable, bounded lifetime</>],
            ['synchronized', 'n/a', <>No longer pins virtual threads (JEP 491, Java 24)</>],
          ]}
        />
        <div style={{ marginTop: 16 }}>
          <Code
            code={`
try (var exec = Executors.newVirtualThreadPerTaskExecutor()) {
    for (int i = 0; i < 100_000; i++)
        exec.submit(() -> { Thread.sleep(Duration.ofSeconds(1)); return 1; });
}   // 100k concurrent sleeps in ~1 s on a laptop`}
            highlight={[1]}
          />
        </div>
      </Slide>
    ),
  },
]
