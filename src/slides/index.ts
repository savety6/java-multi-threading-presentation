import type { SlideDef } from '../components/Slide'
import { intro } from './00-intro'
import { threadsOs } from './01-threads-os'
import { jvm } from './02-jvm'
import { code } from './03-code'
import { api } from './04-api'
import { problems } from './05-problems'
import { performance } from './06-performance'
import { exercise } from './07-exercise'

export type DeckSlide = SlideDef & { chapterIndex: number }

const groups: SlideDef[][] = [intro, threadsOs, jvm, code, api, problems, performance, exercise]

export const slides: DeckSlide[] = groups.flatMap((g, chapterIndex) => g.map((s) => ({ ...s, chapterIndex })))

export const chapters = groups.map((g, i) => ({
  name: g[0].chapter,
  start: slides.findIndex((s) => s.chapterIndex === i),
}))
