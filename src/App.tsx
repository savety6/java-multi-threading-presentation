import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, type Variants } from 'motion/react'
import { slides, chapters } from './slides'
import { Progress } from './components/Progress'
import { Background3D } from './components/Background3D'

const W = 1280
const H = 720

function readHash(): number {
  const m = window.location.hash.match(/^#\/(\d+)/)
  const n = m ? Number(m[1]) - 1 : 0
  return Math.min(Math.max(n, 0), slides.length - 1)
}

// Direction-aware 3D "card flip + morph" between slides.
const variants: Variants = {
  enter: (dir: number) => ({
    opacity: 0,
    x: dir * 260,
    z: -300,
    rotateY: dir * -28,
    scale: 0.9,
    filter: 'blur(10px)',
  }),
  center: {
    opacity: 1,
    x: 0,
    z: 0,
    rotateY: 0,
    scale: 1,
    filter: 'blur(0px)',
    transition: { type: 'spring', stiffness: 120, damping: 20, mass: 0.9 },
    // drop the 3D layer once settled so text re-rasterises crisp at the deck's scale
    transitionEnd: { filter: 'none', transform: 'none' },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -260,
    z: -300,
    rotateY: dir * 28,
    scale: 0.9,
    filter: 'blur(10px)',
    transition: { duration: 0.35, ease: [0.4, 0, 1, 1] },
  }),
}

export default function App() {
  const [[index, dir], setState] = useState<[number, number]>(() => [readHash(), 1])
  const [scale, setScale] = useState(1)
  const stageRef = useRef<HTMLDivElement>(null)

  const go = useCallback((n: number) => {
    setState(([cur]) => {
      const next = Math.min(Math.max(n, 0), slides.length - 1)
      if (next === cur) return [cur, 1]
      window.history.replaceState(null, '', `#/${next + 1}`)
      return [next, next > cur ? 1 : -1]
    })
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t.closest('input, textarea, select')) return
      if (e.key === ' ' && t.closest('button')) return
      if (['ArrowRight', 'ArrowDown', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault()
        go(index + 1)
      } else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) {
        e.preventDefault()
        go(index - 1)
      } else if (e.key === 'Home') go(0)
      else if (e.key === 'End') go(slides.length - 1)
      else if (e.key === 'f') {
        if (document.fullscreenElement) document.exitFullscreen()
        else document.documentElement.requestFullscreen().catch(() => {})
      }
    }
    const onHash = () => {
      const n = readHash()
      setState(([cur]) => [n, n >= cur ? 1 : -1])
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('hashchange', onHash)
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('hashchange', onHash)
    }
  }, [index, go])

  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const fit = () => setScale(Math.min(el.clientWidth / W, el.clientHeight / H))
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const slide = slides[index]
  const Body = slide.render

  return (
    <>
      <Background3D chapter={slide.chapterIndex} />
      <div className="vignette" />
      <div className="deck">
        <div className="stage" ref={stageRef}>
          <button className="edge edge-left" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous">
            ‹
          </button>
          <div
            className="canvas"
            style={{ width: W, height: H, transform: `translate(-50%, -50%) scale(${scale})` }}
          >
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={index}
                className="slide"
                custom={dir}
                variants={variants}
                initial="enter"
                animate="center"
                exit="exit"
              >
                <Body />
              </motion.div>
            </AnimatePresence>
          </div>
          <button
            className="edge edge-right"
            onClick={() => go(index + 1)}
            disabled={index === slides.length - 1}
            aria-label="Next"
          >
            ›
          </button>
        </div>
        <Progress
          slides={slides}
          chapters={chapters}
          index={index}
          onGo={go}
        />
      </div>
    </>
  )
}
