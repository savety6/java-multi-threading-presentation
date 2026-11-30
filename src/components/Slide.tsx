import type { ReactNode } from 'react'

export type SlideDef = {
  chapter: string
  title: string
  render: () => ReactNode
}

type Props = {
  title: ReactNode
  kicker?: ReactNode
  children?: ReactNode
  className?: string
}

export function Slide({ title, kicker, children, className }: Props) {
  return (
    <section className={`slide-inner ${className ?? ''}`}>
      {kicker && <div className="kicker">{kicker}</div>}
      <h2>{title}</h2>
      <div className="slide-body">{children}</div>
    </section>
  )
}

export function ChapterTitle({ n, title, subtitle }: { n: number; title: string; subtitle: string }) {
  return (
    <section className="chapter-title">
      <div className="chapter-n">Chapter {n}</div>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </section>
  )
}

export function Cols({ children, ratio = '1fr 1fr' }: { children: ReactNode; ratio?: string }) {
  return (
    <div className="cols" style={{ gridTemplateColumns: ratio }}>
      {children}
    </div>
  )
}

export function Note({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'warn' | 'good' }) {
  return <div className={`note note-${tone}`}>{children}</div>
}
