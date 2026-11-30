import type { SlideDef } from '../components/Slide'
import { ChapterTitle, Cols, Note, Slide } from '../components/Slide'
import { Compare } from '../components/Compare'
import { ThreadMemory } from '../components/diagrams/ThreadMemory'
import { StackHeap } from '../components/diagrams/StackHeap'
import { ContextSwitch } from '../components/diagrams/ContextSwitch'
import { CoresScene } from '../components/diagrams/CoresScene'

const C = 'Threads & OS'

export const threadsOs: SlideDef[] = [
  {
    chapter: C,
    title: 'Chapter 1',
    render: () => <ChapterTitle n={1} title="Threads & the OS" subtitle="What a thread really is, and what the CPU does when it switches between them." />,
  },
  {
    chapter: C,
    title: 'What is a thread?',
    render: () => (
      <Slide title="What is a thread?" kicker="definition">
        <Cols ratio="1fr 1.05fr">
          <div>
            <p>
              A <span className="hl">thread</span> is the smallest unit of execution the OS can schedule: one
              independent sequence of instructions running inside a process.
            </p>
            <ul>
              <li>
                A <b>process</b> is a running program with its <i>own</i> memory space.
              </li>
              <li>
                A process has <b>one or more threads</b>. They all share that memory.
              </li>
              <li>
                Each thread has its <b>own stack</b>, <b>program counter (PC)</b> and <b>registers</b>.
              </li>
              <li>Threads are "lightweight processes": cheap to switch, and they talk through shared memory.</li>
            </ul>
            <Note>
              Analogy: the process is a kitchen 🍳 and threads are cooks. They share the fridge (heap), and each one
              follows their own recipe card (stack + PC).
            </Note>
          </div>
          <ThreadMemory />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Process vs thread',
    render: () => (
      <Slide title="Process vs Thread" kicker="comparison">
        <Compare
          head={['', 'Process', 'Thread']}
          rows={[
            ['Memory', 'Own isolated address space', 'Shares the address space of its process'],
            ['Creation cost', 'Heavy (copy page tables, file table…)', 'Lighter (allocate a stack + kernel struct)'],
            ['Switch cost', 'High: TLB / address-space switch', 'Lower: same address space'],
            ['Communication', 'IPC: pipes, sockets, shared mem', 'Just read/write shared variables'],
            ['Crash impact', 'Isolated: other processes survive', 'One bad thread can kill the whole process'],
            ['Typical use', 'Separate programs, browser tabs', 'Parallel work inside one program'],
          ]}
        />
        <Note tone="warn">
          "Just read/write shared variables" is both the superpower <b>and</b> the source of every bug in chapter 5.
        </Note>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Relevance to the OS',
    render: () => (
      <Slide title="The OS is the boss" kicker="scheduler">
        <Cols ratio="1fr 1.25fr">
          <div>
            <ul>
              <li>
                The OS <b>scheduler</b> decides which thread runs on which core, and for how long.
              </li>
              <li>
                <b>Preemptive time slicing</b>: each thread gets a few ms. Then a <i>timer interrupt</i> takes the CPU away.
              </li>
              <li>
                Threads <b>waiting</b> on I/O, locks or sleep don't use any CPU. They sit in wait queues.
              </li>
              <li>
                <b>Concurrency</b> means many tasks <i>in progress</i> (even on 1 core). <b>Parallelism</b> means many tasks
                running <i>at the same instant</i> on many cores.
              </li>
            </ul>
            <Note>Drag the slider: more threads than cores → they take turns.</Note>
          </div>
          <CoresScene />
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'The stack & the stack pointer',
    render: () => (
      <Slide title="The stack & the stack pointer" kicker="memory · step through it">
        <StackHeap />
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Jumping between stack and memory',
    render: () => (
      <Slide title="Jumping between stack and memory" kicker="how the CPU really works">
        <Cols>
          <div>
            <ul>
              <li>
                <b>PC</b> (program counter) holds the address of the next instruction. A <code>call</code> pushes the
                return address and <i>jumps</i>. A <code>ret</code> pops it and jumps back.
              </li>
              <li>
                <b>SP</b> (stack pointer) is the top of the current thread's stack. Push = SP moves, pop = SP moves back.
                Allocating a frame is a single subtraction, so it's ⚡ fast.
              </li>
              <li>
                Locals and references are on the <b>stack</b>. The objects themselves are on the <b>heap</b>. Every{' '}
                <code>obj.field</code> is a jump: stack → address → heap.
              </li>
              <li>
                Each thread has its <i>own</i> SP and stack, so locals are automatically thread-safe. The heap is shared,
                so objects are <span className="hl-pink">not</span>.
              </li>
            </ul>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <Compare
              head={['Memory', 'Latency', '≈ cycles']}
              rows={[
                ['Register', '< 1 ns', '1'],
                ['L1 cache', '~1 ns', '4'],
                ['L2 cache', '~4 ns', '12'],
                ['L3 cache', '~15 ns', '40'],
                ['RAM (heap miss)', '~80–100 ns', '300'],
              ]}
            />
            <Note tone="warn">
              Each core has its own L1/L2 caches. A value written by core 1 can sit in its cache, invisible to core 2.
              That's the root of <b>visibility</b> bugs (→ <code>volatile</code>).
            </Note>
          </div>
        </Cols>
      </Slide>
    ),
  },
  {
    chapter: C,
    title: 'Context switching',
    render: () => (
      <Slide title="Context switch: swapping SP & PC" kicker="live simulation">
        <ContextSwitch />
      </Slide>
    ),
  },
]
