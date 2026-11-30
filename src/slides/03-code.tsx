import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Code } from '../components/Code'
import { Compare } from '../components/Compare'

const C = 'Code'

export const code: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 3',
    render: () => <ChapterTitle n={3} title="Writing threads" subtitle="Four ways to give a thread some work, and when to pick each one." />,
  },
  {
    chapter: C,
    title: 'extends Thread',
    render: () => (
      <Slide title="Option 1: extends Thread" kicker="the classic way">
        <Cols ratio="1.15fr 1fr">
          <Code
            title="Downloader.java"
            code={`
class Downloader extends Thread {
    private final String url;

    Downloader(String url) {
        super("downloader-" + url);   // thread name
        this.url = url;
    }

    @Override
    public void run() {               // the thread's work
        System.out.println(getName() + " downloading " + url);
    }
}

new Downloader("a.com").start();      // NOT run()!`}
            highlight={[1, 10, 15]}
          />
          <div>
            <ul>
              <li>Override <code>run()</code>, then call <code>start()</code>.</li>
              <li>
                <span className="hl-green">+</span> Direct access to <code>getName()</code>, <code>interrupt()</code>…
              </li>
              <li>
                <span className="hl-pink">−</span> Uses up your <b>single inheritance</b>: you can't extend anything else.
              </li>
              <li>
                <span className="hl-pink">−</span> Couples <i>what</i> to do (the task) with <i>how</i> it runs (the thread).
              </li>
              <li>
                <span className="hl-pink">−</span> Can't be handed to an <code>ExecutorService</code> as a task in any meaningful way.
              </li>
            </ul>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'implements Runnable',
    render: () => (
      <Slide title="Option 2: implements Runnable" kicker="separate the task from the thread">
        <Cols ratio="1.15fr 1fr">
          <Code
            title="Downloader.java"
            code={`
class Downloader extends BaseService implements Runnable {
    private final String url;
    Downloader(String url) { this.url = url; }

    @Override
    public void run() {
        System.out.println(Thread.currentThread().getName()
                           + " downloading " + url);
    }
}

Runnable task = new Downloader("a.com");
new Thread(task, "dl-1").start();   // a thread runs it…
pool.submit(task);                  // …or a pool does`}
            highlight={[1, 13, 14]}
          />
          <div>
            <ul>
              <li>
                <code>Runnable</code> is a <b>functional interface</b>: <code>void run()</code>.
              </li>
              <li>
                <span className="hl-green">+</span> Your class is free to extend something else.
              </li>
              <li>
                <span className="hl-green">+</span> <b>The task is decoupled from the thread.</b> The same task can run on a
                thread, a pool, or a virtual thread.
              </li>
              <li>
                <span className="hl-pink">−</span> Can't return a value or throw checked exceptions.
              </li>
            </ul>
            <Note tone="good">"Favor composition over inheritance": this is the default choice.</Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Lambdas & Callable',
    render: () => (
      <Slide title="Option 3 & 4: Lambdas and Callable" kicker="modern Java">
        <Cols>
          <Code
            title="Lambda Runnable"
            code={`
// Java 8+: Runnable is a functional interface
Thread t = new Thread(() ->
    System.out.println("hi from " +
        Thread.currentThread().getName()));
t.start();

// Java 21+: builder API
Thread.ofPlatform().name("worker").start(task);
Thread.ofVirtual().start(task);`}
            highlight={[3, 9, 10]}
          />
          <Code
            title="Callable + Future"
            code={`
Callable<Integer> job = () -> {
    Thread.sleep(500);
    return 42;              // returns a value…
};                          // …and may throw

ExecutorService pool = Executors.newFixedThreadPool(2);
Future<Integer> f = pool.submit(job);

// do other work here…
Integer result = f.get();   // blocks until ready
pool.shutdown();`}
            highlight={[1, 7, 10]}
          />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'start() vs run()',
    render: () => (
      <Slide title="Gotcha: start() vs run()" kicker="the #1 beginner mistake">
        <Cols>
          <div>
            <Code
              code={`
Thread t = new Thread(() ->
    System.out.println(Thread.currentThread().getName()));

t.run();     // prints "main"      ❌ just a method call
t.start();   // prints "Thread-0"  ✅ new thread
t.start();   // 💥 IllegalThreadStateException`}
              highlight={[4, 5, 6]}
            />
          </div>
          <div>
            <ul>
              <li>
                <code>run()</code> is an ordinary method. It runs on the <b>caller's</b> thread and stack. Nothing is
                parallel.
              </li>
              <li>
                <code>start()</code> creates the OS thread and a new stack, then calls <code>run()</code> <b>there</b>.
              </li>
              <li>A thread can be started only once. Create a new one (or use a pool) to run the task again.</li>
            </ul>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Which one to use?',
    render: () => (
      <Slide title="Which one should I use?" kicker="cheat sheet">
        <Compare
          head={['Approach', 'Returns value?', 'Checked exceptions?', 'Use it when…']}
          rows={[
            [<code>extends Thread</code>, '✗', '✗', 'Rarely: you need to customise the thread itself (e.g. a special worker class)'],
            [<code>implements Runnable</code>, '✗', '✗', 'Default for fire-and-forget tasks. Reusable with any executor'],
            [<code>{'() -> { … }'}</code>, '✗', '✗', 'Small, one-off Runnables. Most code you will write'],
            [<code>Callable&lt;V&gt;</code>, '✓ Future<V>', '✓', 'You need a result or an error back from the task'],
            [<code>CompletableFuture</code>, '✓', 'wrapped', 'Chaining async steps: thenApply, thenCombine, allOf…'],
            [<code>virtual threads</code>, 'any', 'any', 'Java 21+: many blocking I/O tasks (HTTP calls, DB queries)'],
          ]}
        />
        <Note tone="good">
          Rule of thumb: <b>write tasks</b> (Runnable/Callable), and <b>let an executor own the threads</b>.
        </Note>
      </Slide>
    ),
  },
]
