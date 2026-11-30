import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Compare } from '../components/Compare'
import { Code } from '../components/Code'
import { Speedup } from '../components/diagrams/Speedup'

const C = 'Performance'

export const performance: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 6',
    render: () => <ChapterTitle n={6} title="When it pays off" subtitle="Real use cases, performance for linear vs parallel work, and the thread-safe classes Java gives you." />,
  },
  {
    chapter: C,
    title: 'Common use cases',
    render: () => (
      <Slide title="When to use multithreading" kicker="typical situations">
        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {[
            ['🌐 Servers', 'One request per task. While one waits for the DB, another runs. (Tomcat, Spring, virtual threads)'],
            ['🖥️ Responsive UIs', 'Keep the UI thread free and do heavy work in the background (SwingWorker, Android executors).'],
            ['🧮 CPU-heavy work', 'Image processing, simulations, big sorts: split the data across cores (ForkJoin, parallel streams).'],
            ['📦 Producer / consumer', 'One side produces, the other consumes, with a BlockingQueue in between (logging, pipelines).'],
            ['⏰ Scheduled jobs', 'Cleanups, heartbeats, polling (ScheduledExecutorService).'],
            ['🔗 Fan-out calls', 'Call 5 micro-services in parallel and combine the results (CompletableFuture.allOf).'],
          ].map(([t, d]) => (
            <div className="card" key={t}>
              <h3 style={{ fontFamily: 'var(--sans)' }}>{t}</h3>
              <p className="muted">{d}</p>
            </div>
          ))}
        </div>
        <Note tone="warn">
          Don't use it for: small or quick tasks, strictly sequential algorithms, or code you can't make thread-safe.
        </Note>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Linear vs non-linear performance',
    render: () => (
      <Slide title="Performance: linear vs parallel work" kicker="click the workload types">
        <Speedup />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Measure!',
    render: () => (
      <Slide title="Same task, sequential vs parallel" kicker="measure, don't guess">
        <Cols ratio="1.2fr 1fr">
          <Code
            small
            code={`
long[] data = LongStream.range(0, 50_000_000).toArray();

// sequential
long s1 = Arrays.stream(data).map(x -> x * x % 7).sum();

// parallel: ForkJoin common pool splits the array
long s2 = Arrays.stream(data).parallel().map(x -> x * x % 7).sum();

// ❌ linear dependency: each step needs the previous one
long h = 0;
for (long x : data) h = h * 31 + x;     // cannot be parallelised`}
            highlight={[7, 11]}
          />
          <div>
            <ul>
              <li>Independent elements (a map/reduce over an array) scale with the number of cores.</li>
              <li>Each step depends on the previous one (hash chain, Fibonacci) → threads can't help.</li>
              <li>Small inputs → the splitting and merging overhead is bigger than the gain.</li>
              <li>
                Benchmark with <b>JMH</b>, not <code>System.currentTimeMillis()</code> (JIT warm-up!).
              </li>
            </ul>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Thread-safe built-in classes',
    render: () => (
      <Slide title="Built-in thread-safe classes" kicker="pick the right one">
        <Compare
          head={['Not thread-safe (fast)', 'Legacy synchronized', 'Modern concurrent', 'Notes']}
          rows={[
            [<code>StringBuilder</code>, <code>StringBuffer</code>, '—', 'Builder for local use (99% of cases). Buffer locks on every append'],
            [<code>HashMap</code>, <code>Hashtable</code>, <code>ConcurrentHashMap</code>, 'Hashtable locks the whole map. CHM locks per bin and uses CAS'],
            [<code>ArrayList</code>, <code>Vector</code>, <code>CopyOnWriteArrayList</code>, 'COW: copies on every write. Great for read-mostly lists'],
            [<><code>LinkedList</code> (as queue)</>, <code>Collections.synchronizedList</code>, <code>BlockingQueue</code>, 'ArrayBlockingQueue / LinkedBlockingQueue for producer/consumer'],
            [<code>int count</code>, <><code>synchronized</code> getter</>, <code>AtomicInteger / LongAdder</code>, 'Lock-free CAS. LongAdder for hot counters'],
            [<code>SimpleDateFormat</code>, '—', <code>DateTimeFormatter</code>, 'Immutable = thread-safe for free'],
          ]}
        />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'HashMap vs ConcurrentHashMap',
    render: () => (
      <Slide title="Why not just use the synchronized one?" kicker="StringBuffer · Hashtable · ConcurrentHashMap">
        <Cols>
          <Code
            small
            code={`
// ❌ HashMap shared by threads → lost updates
//    (and an infinite loop on resize in Java 7!)
Map<String,Integer> m = new HashMap<>();

// 🐢 correct but everyone waits for one lock
Map<String,Integer> t = new Hashtable<>();

// ✅ concurrent reads, fine-grained writes, atomic ops
ConcurrentHashMap<String,Integer> c = new ConcurrentHashMap<>();
c.merge("hits", 1, Integer::sum);
c.computeIfAbsent(user, u -> loadProfile(u));

// ✅ StringBuilder: confined to one thread = no lock needed
String csv = names.stream().collect(Collectors.joining(","));`}
            highlight={[9, 10, 11]}
          />
          <div>
            <ul>
              <li>
                <b>Synchronized ≠ correct</b>: <code>if (!t.containsKey(k)) t.put(k, v)</code> is still a race. Use atomic
                compound methods.
              </li>
              <li>
                <code>StringBuffer</code> is rarely needed. Strings are usually built inside one method, on one thread.
              </li>
              <li>
                <code>Collections.synchronizedMap(m)</code> = a Hashtable-style wrapper. Iterating over it still needs
                manual <code>synchronized(m)</code>.
              </li>
            </ul>
          </div>
        </Cols>
      </Slide>
    ),
  },
]
