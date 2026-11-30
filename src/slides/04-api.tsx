import { motion } from 'motion/react'
import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Code } from '../components/Code'

const C = 'Toolbox'

type Item = { name: string; sig: string; d: string }

function Cards({ items, cols = 3 }: { items: Item[]; cols?: number }) {
  return (
    <div className="grid-cards" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
      {items.map((it) => (
        <motion.div key={it.name} className="card" whileHover={{ scale: 1.03 }}>
          <h3>{it.name}</h3>
          <div style={{ fontFamily: 'var(--mono)', fontSize: 13, color: 'var(--violet)', marginBottom: 6 }}>{it.sig}</div>
          <p className="muted">{it.d}</p>
        </motion.div>
      ))}
    </div>
  )
}

export const api: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 4',
    render: () => <ChapterTitle n={4} title="Java's toolbox" subtitle="The building blocks Java gives you, from Thread methods to java.util.concurrent." />,
  },
  {
    chapter: C,
    title: 'Thread methods',
    render: () => (
      <Slide title="java.lang.Thread essentials" kicker="the basics">
        <Cards
          items={[
            { name: 'start()', sig: 'void start()', d: 'Creates the OS thread and calls run() on it. Only once per thread.' },
            { name: 'join()', sig: 'void join() / join(ms)', d: 'Caller waits until this thread terminates. Your "wait for the result" tool.' },
            { name: 'sleep()', sig: 'static void sleep(ms)', d: 'Pauses the current thread (TIMED_WAITING). It does NOT release locks!' },
            { name: 'interrupt()', sig: 'void interrupt()', d: 'Politely asks a thread to stop. Blocking calls throw InterruptedException.' },
            { name: 'setDaemon()', sig: 'void setDaemon(true)', d: 'Background thread. The JVM will not wait for it on exit.' },
            { name: 'currentThread()', sig: 'static Thread currentThread()', d: 'The thread executing this line: name, id, state, priority.' },
          ]}
        />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'synchronized, wait/notify, volatile',
    render: () => (
      <Slide title="Built into the language" kicker="synchronized · wait/notify · volatile">
        <Cols ratio="1.1fr 1fr">
          <Code
            small
            title="Mailbox.java"
            code={`
class Mailbox {
    private String msg;                 // guarded by "this"
    private volatile boolean closed;    // visible to all threads

    public synchronized void put(String m) throws InterruptedException {
        while (msg != null) wait();     // releases the lock & sleeps
        msg = m;
        notifyAll();                    // wake up waiting takers
    }

    public synchronized String take() throws InterruptedException {
        while (msg == null) wait();     // ALWAYS wait in a loop
        String m = msg; msg = null;
        notifyAll();
        return m;
    }
}`}
            highlight={[4, 6, 7, 9]}
          />
          <div>
            <ul>
              <li>
                <code>synchronized</code>: every object has a <b>monitor</b> (an intrinsic lock). Only one thread can be inside
                at a time. It also guarantees memory visibility.
              </li>
              <li>
                <code>wait()</code> / <code>notify()</code>: wait for a condition <i>inside</i> a monitor. Always use a{' '}
                <code>while</code> loop, because spurious wake-ups happen.
              </li>
              <li>
                <code>volatile</code>: reads and writes go to main memory, so they are visible everywhere. Not atomic for{' '}
                <code>x++</code>!
              </li>
            </ul>
            <Note>In new code, prefer the higher-level tools on the next slides.</Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'java.util.concurrent',
    render: () => (
      <Slide title="java.util.concurrent" kicker="the high-level toolbox (since Java 5)">
        <Cards
          cols={3}
          items={[
            { name: 'ExecutorService', sig: 'submit · invokeAll · shutdown', d: 'Thread pools. Hand over tasks, get Futures back.' },
            { name: 'Future<V>', sig: 'get · cancel · isDone', d: 'Handle to a result that will be ready later.' },
            { name: 'CompletableFuture', sig: 'supplyAsync · thenApply · allOf', d: 'Composable async pipelines, no blocking get() needed.' },
            { name: 'Atomic*', sig: 'AtomicInteger · LongAdder', d: 'Lock-free counters and references using CPU compare-and-swap (CAS).' },
            { name: 'Locks', sig: 'ReentrantLock · ReadWriteLock', d: 'Explicit locks with tryLock, timeouts, fairness and Conditions.' },
            { name: 'Semaphore', sig: 'acquire · release', d: 'Limit how many threads use a resource at once.' },
            { name: 'CountDownLatch', sig: 'countDown · await', d: 'Wait until N events happened. One-shot.' },
            { name: 'CyclicBarrier', sig: 'await', d: 'N threads wait for each other, then all continue. Reusable.' },
            { name: 'Concurrent collections', sig: 'ConcurrentHashMap · BlockingQueue', d: 'Thread-safe data structures built for concurrency.' },
          ]}
        />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'CompletableFuture & latches',
    render: () => (
      <Slide title="Coordinating work" kicker="CompletableFuture · CountDownLatch">
        <Cols>
          <Code
            small
            title="Async pipeline"
            code={`
CompletableFuture<User>  u = supplyAsync(() -> api.user(id));
CompletableFuture<List<Order>> o = supplyAsync(() -> api.orders(id));

u.thenCombine(o, (user, orders) -> render(user, orders))
 .thenAccept(html -> send(html))
 .exceptionally(ex -> { log(ex); return null; });

// both calls run in parallel, nothing blocks`}
            highlight={[4]}
          />
          <Code
            small
            title="Wait for N workers"
            code={`
CountDownLatch ready = new CountDownLatch(3);

for (int i = 0; i < 3; i++) {
    pool.submit(() -> {
        loadCache();
        ready.countDown();      // 3 → 2 → 1 → 0
    });
}

ready.await();                  // blocks until 0
System.out.println("all caches warm");`}
            highlight={[6, 10]}
          />
        </Cols>
      </Slide>
    ),
  },
]
