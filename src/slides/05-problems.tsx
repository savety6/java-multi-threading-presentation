import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Code } from '../components/Code'
import { Compare } from '../components/Compare'
import { RaceCondition } from '../components/diagrams/RaceCondition'
import { Deadlock } from '../components/diagrams/Deadlock'
import { MutexSemaphore } from '../components/diagrams/MutexSemaphore'

const C = 'Pitfalls & sync'

export const problems: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 5',
    render: () => <ChapterTitle n={5} title="Pitfalls & synchronization" subtitle="Race conditions, visibility, deadlocks, and how mutexes and semaphores tame them." />,
  },
  {
    chapter: C,
    title: 'Race condition',
    render: () => (
      <Slide title="Race condition: count++ is not one step" kicker="read → modify → write">
        <RaceCondition />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Visibility',
    render: () => (
      <Slide title="Visibility: 'I wrote it, why can't you see it?'" kicker="caches & the Java Memory Model">
        <Cols ratio="1.1fr 1fr">
          <Code
            title="NeverStops.java"
            code={`
class Worker {
    private boolean running = true;      // ❌ not volatile

    void loop() {
        while (running) { /* work */ }   // JIT may hoist the read:
    }                                    // while (true) {...}

    void stop() { running = false; }     // other thread
}

// ✅ fix: one keyword
private volatile boolean running = true;`}
            highlight={[2, 12]}
          />
          <div>
            <ul>
              <li>Cores keep values in their own caches and registers. The JIT and the CPU may <b>reorder</b> instructions.</li>
              <li>
                Without a <b>happens-before</b> relation, there's no guarantee another thread ever sees your write.
              </li>
              <li>
                Ways to get happens-before: <code>volatile</code>, <code>synchronized</code>, locks, <code>Thread.start/join</code>,
                and concurrent collections.
              </li>
            </ul>
            <Note tone="warn">
              <code>volatile</code> gives <b>visibility</b>, not <b>atomicity</b>. <code>volatile int count; count++</code> is still a race.
            </Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Deadlock',
    render: () => (
      <Slide title="Deadlock: waiting for each other forever" kicker="lock ordering">
        <Cols ratio="1.5fr 1fr">
          <Deadlock />
          <div>
            <Code
              small
              code={`
// Thread A          // Thread B
synchronized(L1) {   synchronized(L2) {
  synchronized(L2) {   synchronized(L1) {
    ...                  ...
  }                    }
}                    }`}
            />
            <ul style={{ marginTop: 14, fontSize: 17 }}>
              <li>
                All 4 conditions hold: <b>mutual exclusion</b>, <b>hold & wait</b>, <b>no preemption</b>, <b>circular wait</b>.
              </li>
              <li>Fix: a global lock order, <code>tryLock(timeout)</code>, or fewer locks.</li>
              <li>
                Find it: <code>jstack &lt;pid&gt;</code> prints "Found one Java-level deadlock".
              </li>
            </ul>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Starvation & livelock',
    render: () => (
      <Slide title="More ways to get stuck" kicker="liveness problems">
        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <div className="card">
            <h3>Starvation</h3>
            <p>A thread never gets the lock or the CPU because others always win (unfair locks, greedy threads).</p>
            <p className="muted">Fix: fair locks, <code>new ReentrantLock(true)</code>, and shorter critical sections.</p>
          </div>
          <div className="card">
            <h3>Livelock</h3>
            <p>Threads aren't blocked. They keep reacting to each other and make no progress, like two people sidestepping in a hallway.</p>
            <p className="muted">Fix: random back-off or retry delays.</p>
          </div>
          <div className="card">
            <h3>Thread leaks</h3>
            <p>
              Pools that are never <code>shutdown()</code> and tasks that block forever. The JVM never exits, and memory grows.
            </p>
            <p className="muted">Fix: try-with-resources on executors (Java 19+), timeouts everywhere.</p>
          </div>
          <div className="card">
            <h3>Swallowed exceptions</h3>
            <p>
              An exception inside <code>pool.submit()</code> is stored in the Future. If you never call <code>get()</code>, it disappears silently.
            </p>
          </div>
          <div className="card">
            <h3>Lock contention</h3>
            <p>Correct but slow: every thread queues on one big lock, so you get 8 cores doing 1 core's worth of work.</p>
          </div>
          <div className="card">
            <h3>Check-then-act</h3>
            <p>
              <code>if (!map.containsKey(k)) map.put(k, v)</code> is two steps, so it's a race. Use <code>putIfAbsent</code> / <code>computeIfAbsent</code>.
            </p>
          </div>
        </div>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Mutex: the concept',
    render: () => (
      <Slide title="Mutex: mutual exclusion" kicker="one key, one owner">
        <Cols>
          <div>
            <ul>
              <li>
                A <b>mutex</b> protects a <b>critical section</b>. Only <b>one</b> thread at a time may be inside.
              </li>
              <li>
                It has an <b>owner</b>. Only the thread that locked it may unlock it.
              </li>
              <li>
                Under the hood: an atomic CPU instruction (<b>CAS / test-and-set</b>) flips a flag from 0 → 1. If it fails,
                the thread spins briefly and then is <b>parked</b> by the OS (futex on Linux).
              </li>
              <li>
                <b>Reentrant</b>: the owner can lock it again (the count goes up). Java's locks are all reentrant.
              </li>
            </ul>
          </div>
          <Code
            title="pseudo-code"
            code={`
lock():
    while (!CAS(flag, 0, 1)) {   // atomic in hardware
        spin a little;
        if still busy → park();  // sleep in wait queue
    }
    owner = currentThread;

unlock():
    owner = null;
    flag = 0;                    // publish writes
    unpark(next waiter);`}
            highlight={[2, 5, 11]}
          />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Semaphore: the concept',
    render: () => (
      <Slide title="Semaphore: N permits" kicker="Dijkstra, 1965 · P() / V()">
        <Cols ratio="1fr 1fr">
          <div>
            <ul>
              <li>
                A <b>counter of permits</b>. <code>acquire()</code> decrements it (and blocks at 0), <code>release()</code>{' '}
                increments it.
              </li>
              <li>
                <b>No owner</b>: any thread can release. That makes it great for <i>signalling</i> between threads.
              </li>
              <li>
                A semaphore with 1 permit (a <b>binary semaphore</b>) <i>looks</i> like a mutex, but it isn't reentrant and has no owner.
              </li>
              <li>
                Used for <b>limiting concurrency</b>: DB connections, rate limits, parking spots 🚗.
              </li>
            </ul>
          </div>
          <Code
            title="pseudo-code"
            code={`
acquire():           // P (proberen = try)
    atomically {
        while (permits == 0) park();
        permits--;
    }

release():           // V (verhogen = increase)
    atomically {
        permits++;
        unpark(one waiter);
    }`}
            highlight={[3, 9]}
          />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Mutex vs semaphore: live',
    render: () => (
      <Slide title="See it: mutex vs semaphore" kicker="spawn threads · change the permits">
        <MutexSemaphore />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'When to use which',
    render: () => (
      <Slide title="Mutex or semaphore?" kicker="decision table">
        <Compare
          head={['', 'Mutex / lock', 'Semaphore']}
          rows={[
            ['Inside at once', 'exactly 1', 'up to N'],
            ['Ownership', 'yes: the locker must unlock', 'no: anyone may release'],
            ['Reentrant', 'yes (in Java)', 'no'],
            ['Protects', 'shared state (data consistency)', 'a limited resource pool / signals'],
            ['Typical example', 'updating a balance, a cache, a list', 'max 10 DB connections, max 5 downloads'],
            ['Java', <><code>synchronized</code>, <code>ReentrantLock</code></>, <code>java.util.concurrent.Semaphore</code>],
          ]}
        />
        <Note tone="good">
          Ask yourself: "Am I protecting <b>data</b>?" → mutex. "Am I limiting <b>how many</b>?" → semaphore.
        </Note>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'The Java way: locks',
    render: () => (
      <Slide title="The Java way: locks" kicker="synchronized · ReentrantLock · ReadWriteLock">
        <Cols ratio="1fr 1fr">
          <Code
            small
            title="synchronized (implicit)"
            code={`
class Account {
    private long balance;

    public synchronized void deposit(long x) {
        balance += x;
    }   // released automatically, even on exception
}`}
          />
          <Code
            small
            title="ReentrantLock (explicit)"
            code={`
private final ReentrantLock lock = new ReentrantLock(true); // fair

void transfer(Account to, long x) throws InterruptedException {
    if (lock.tryLock(1, TimeUnit.SECONDS)) {   // avoids deadlock
        try {
            balance -= x;
            to.deposit(x);
        } finally {
            lock.unlock();                     // ALWAYS in finally
        }
    } else { retryLater(); }
}`}
            highlight={[4, 9]}
          />
        </Cols>
        <div style={{ marginTop: 14 }}>
          <Code
            small
            title="ReadWriteLock: many readers OR one writer"
            code={`
ReadWriteLock rw = new ReentrantReadWriteLock();
String get(String k) { rw.readLock().lock();  try { return map.get(k); } finally { rw.readLock().unlock(); } }
void put(String k, String v) { rw.writeLock().lock(); try { map.put(k, v); } finally { rw.writeLock().unlock(); } }`}
          />
        </div>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'The Java way: Semaphore & atomics',
    render: () => (
      <Slide title="The Java way: Semaphore & lock-free" kicker="java.util.concurrent">
        <Cols ratio="1.2fr 1fr">
          <Code
            small
            title="ConnectionPool.java"
            code={`
class ConnectionPool {
    private final Semaphore permits = new Semaphore(10, true);
    private final Queue<Connection> free = new ConcurrentLinkedQueue<>();

    Connection borrow() throws InterruptedException {
        permits.acquire();              // blocks if 10 in use
        return free.poll();
    }

    void giveBack(Connection c) {
        free.offer(c);
        permits.release();              // wake a waiting thread
    }
}`}
            highlight={[2, 6, 12]}
          />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Code
              small
              title="Atomics: no lock at all"
              code={`
AtomicInteger hits = new AtomicInteger();
hits.incrementAndGet();               // CAS loop in hardware

LongAdder total = new LongAdder();    // faster under heavy contention
total.increment();

counts.merge(word, 1, Integer::sum);  // ConcurrentHashMap, atomic`}
            />
            <Note tone="good">
              Prefer, in this order: <b>immutability</b> → <b>confinement</b> (no sharing) → <b>concurrent classes / atomics</b> → <b>locks</b>.
            </Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
]
