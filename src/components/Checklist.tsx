import { useState } from 'react'
import { byCategory, planFor, toggle } from '../logic'
import { update, useStore } from '../store'
import type { Habit } from '../types'
import { Tick } from './ui'

interface ItemProps { habit: Habit; done: boolean; onToggle: () => void }

/** Plays the tick's small bounce only when something is newly completed. */
function usePop(done: boolean, onToggle: () => void) {
  const [pop, setPop] = useState(false)
  return { pop, end: () => setPop(false), press: () => { setPop(!done); onToggle() } }
}

function Row({ habit, done, onToggle }: ItemProps) {
  const { pop, end, press } = usePop(done, onToggle)
  return (
    <button
      type="button" role="checkbox" aria-checked={done} onClick={press}
      className="flex min-h-[60px] w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors active:bg-well/60"
    >
      <Tick pop={pop} onPopEnd={end} />
      <span className="min-w-0 flex-1">
        <span className={`block text-[17px] leading-snug wrap-anywhere transition-colors ${done ? 'text-soft' : 'font-medium'}`}>{habit.name}</span>
        {habit.target && <span className="block text-sm text-soft">{habit.target}</span>}
      </span>
    </button>
  )
}

function Bottle({ full }: { full: boolean }) {
  const body = 'M11 9.5h10v3.2c0 3 5 3.6 5 9V42c0 3-1.6 4.6-4.6 4.6H10.6C7.6 46.6 6 45 6 42V21.7c0-5.4 5-6 5-9z'
  return (
    <svg viewBox="0 0 32 49" className="h-[50px]" fill="none" aria-hidden="true">
      <clipPath id="bottle-body"><path d={body} /></clipPath>
      <g clipPath="url(#bottle-body)">
        <rect className="level" x="4" y="13" width="24" height="36" fill="var(--good)" style={{ transform: `translateY(${full ? 0 : 38}px)` }} />
      </g>
      <path d={body} stroke={full ? 'var(--good)' : 'var(--soft)'} strokeWidth="1.6" />
      <rect x="10" y="2.5" width="12" height="5" rx="1.6" stroke={full ? 'var(--good)' : 'var(--soft)'} strokeWidth="1.6" />
    </svg>
  )
}

/** One of a numbered set, such as "Drink water bottle #2". */
function Tile({ habit, done, onToggle, number, bottle }: ItemProps & { number: string; bottle: boolean }) {
  const { pop, end, press } = usePop(done, onToggle)
  return (
    <button
      type="button" role="checkbox" aria-checked={done} aria-label={habit.name} onClick={press}
      className={`flex flex-col items-center gap-2 rounded-2xl border py-3 transition-colors ${done ? 'border-good/30 bg-good-wash' : 'border-line active:bg-well/60'}`}
    >
      {bottle && <Bottle full={done} />}
      <span className={`text-[15px] font-medium tabular-nums ${done ? 'text-soft' : ''}`}>#{number}</span>
      <Tick pop={pop} onPopEnd={end} />
    </button>
  )
}

const NUMBERED = /^(.*\S)\s*#(\d+)$/

/** Splits off habits that share a name apart from "#1", "#2"… so they can sit side by side. */
function splitNumbered(habits: Habit[]) {
  const sets = new Map<string, Habit[]>()
  for (const h of habits) {
    const name = h.name.match(NUMBERED)?.[1]
    if (name) sets.set(name, [...(sets.get(name) ?? []), h])
  }
  const tiles = [...sets].filter(([, list]) => list.length > 1)
  const tiled = new Set(tiles.flatMap(([, list]) => list))
  return { tiles, rows: habits.filter((h) => !tiled.has(h)) }
}

export function Checklist({ day }: { day: string }) {
  const { state } = useStore()
  const done = new Set(state.days[day]?.done)
  // Habits deleted since that day still count towards it, so still show them.
  const due = planFor(state, day).map((id): Habit =>
    state.habits.find((h) => h.id === id) ??
    { id, name: 'Deleted habit', category: 'No longer tracked', target: '', enabled: false, days: [] })

  return (
    <div className="grid gap-6">
      {byCategory(due).map(([category, habits]) => {
        const count = habits.filter((h) => done.has(h.id)).length
        const { tiles, rows } = splitNumbered(habits)
        const props = (h: Habit) => ({ habit: h, done: done.has(h.id), onToggle: () => update((s) => toggle(s, day, h.id)) })
        const bottles = habits.every((h) => /bottle/i.test(h.name))
        return (
          <section key={category} aria-label={category}>
            <div className="mb-2 flex items-baseline justify-between gap-3 px-1">
              <h2 className="text-[17px] font-semibold tracking-tight wrap-anywhere">{category}</h2>
              <span className={`shrink-0 text-[15px] tabular-nums ${count === habits.length ? 'font-medium text-good' : 'text-soft'}`}>
                {count}/{habits.length}{bottles && ' bottles'}
              </span>
            </div>
            <div className="card overflow-hidden">
              {tiles.map(([name, set]) => (
                <div key={name} className="p-3">
                  <p className="px-1 pb-2.5 text-[17px] font-medium">{name}</p>
                  <div className="grid grid-cols-4 gap-2">
                    {set.map((h) => <Tile key={h.id} {...props(h)} number={h.name.match(NUMBERED)![2]} bottle={/bottle/i.test(name)} />)}
                  </div>
                </div>
              ))}
              {rows.length > 0 && (
                <div className={`divide-y divide-line ${tiles.length ? 'border-t border-line' : ''}`}>
                  {rows.map((h) => <Row key={h.id} {...props(h)} />)}
                </div>
              )}
            </div>
          </section>
        )
      })}
    </div>
  )
}
