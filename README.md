# How Multithreading Works: an interactive presentation

A React + Vite slide deck about multithreading, from CPU stacks and context switches to the JVM,
Java's concurrency APIs, mutexes and semaphores, performance, and a hands-on `join()` exercise.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # static build in dist/
```

## Controls

| Key / action | Does |
| --- | --- |
| `→` `↓` `Space` `PageDown` | next slide |
| `←` `↑` `PageUp` `Backspace` | previous slide |
| `Home` / `End` | first / last slide |
| `F` | fullscreen |
| Click the left/right screen edge | previous / next |
| Click a segment of the top progress bar or a chapter pill | jump there |
| URL `#/12` | deep link to slide 12 |

Many slides are interactive (step-through stack, context switch, 3D scheduler, thread pool,
race condition, deadlock, mutex/semaphore simulator, speed-up chart, join visualiser).

## Exercise

```bash
cd java
java JoinExercise.java           # starter with TODOs
java JoinExerciseSolution.java   # solution
```

## Structure

- `src/slides/*.tsx`: one file per chapter, each exports an array of slides
- `src/components/diagrams/*`: interactive / animated diagrams (motion + three.js)
- `src/components/Background3D.tsx`: particle "threads" that morph per chapter
