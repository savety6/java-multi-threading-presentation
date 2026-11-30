import type { DeckSlide } from '../slides'

type Props = {
  slides: DeckSlide[]
  chapters: { name: string; start: number }[]
  index: number
  onGo: (n: number) => void
}

export function Progress({ slides, chapters, index, onGo }: Props) {
  const current = slides[index]
  return (
    <footer className="progress">
      <div className="progress-track">
        {slides.map((s, i) => (
          <button
            key={i}
            className={`progress-seg ${i < index ? 'done' : ''} ${i === index ? 'current' : ''}`}
            title={`${i + 1}. ${s.title}`}
            onClick={() => onGo(i)}
            aria-label={`Go to slide ${i + 1}: ${s.title}`}
          />
        ))}
      </div>
      <nav className="progress-chapters">
        {chapters.map((c, i) => (
          <button
            key={c.name}
            className={current.chapterIndex === i ? 'active' : ''}
            onClick={() => onGo(c.start)}
            title={c.name}
          >
            {i === 0 ? 'Intro' : `${i}. ${c.name}`}
          </button>
        ))}
      </nav>
      <span className="progress-title">{current.title}</span>
      <span className="progress-nav">
        <button onClick={() => onGo(index - 1)} disabled={index === 0} aria-label="Previous slide">
          ‹
        </button>
        <span>
          {String(index + 1).padStart(2, '0')} / {slides.length}
        </span>
        <button onClick={() => onGo(index + 1)} disabled={index === slides.length - 1} aria-label="Next slide">
          ›
        </button>
      </span>
    </footer>
  )
}
