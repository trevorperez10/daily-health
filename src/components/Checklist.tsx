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
      className="flex min-h-14 w-full items-center gap-3.5 px-4 py-2.5 text-left transition-colors active:bg-well/60"
    >
      <Tick pop={pop} onPopEnd={end} />
      <span className={`min-w-0 flex-1 text-item wrap-anywhere transition-colors ${done ? 'text-soft' : 'font-medium'}`}>{habit.name}</span>
      {habit.target && <span className="max-w-[45%] text-right text-body text-soft tabular-nums wrap-anywhere">{habit.target}</span>}
    </button>
  )
}

/** The bottle is the checkbox: its number gives way to a tick as it fills. */
function Bottle({ number }: { number: string }) {
  const body = 'M15 13h14v3.5C29 22 38 24 38 34v37c0 6-3.5 9.5-9.5 9.5h-13C9.5 80.5 6 77 6 71V34c0-10 9-12 9-17.5z'
  return (
    <svg viewBox="0 0 44 83" className="h-[92px]" fill="none" aria-hidden="true">
      <clipPath id="bottle-body"><path d={body} /></clipPath>
      <path d={body} fill="var(--page)" />
      <g clipPath="url(#bottle-body)"><rect className="level" x="4" y="12" width="36" height="70" fill="var(--good)" /></g>
      <path className="glass" d={body} strokeWidth="1.5" />
      <rect className="glass cap" x="14.5" y="2.5" width="15" height="7" rx="2.2" strokeWidth="1.5" />
      <text className="digit font-number" x="22" y="59" textAnchor="middle" fontSize="19" fontWeight="600" fill="var(--soft)">{number}</text>
      <path className="mark late" d="M14.5 53l5.4 5.4L30 46.6" stroke="var(--on-good)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

/** One of a numbered set, such as "Drink water bottle #2". */
function Tile({ habit, done, onToggle, number, bottle }: ItemProps & { number: string; bottle: boolean }) {
  const { pop, end, press } = usePop(done, onToggle)
  return (
    <button
      type="button" role="checkbox" aria-checked={done} aria-label={habit.name} onClick={press}
      className="grid min-h-16 justify-items-center gap-1.5 rounded-2xl py-2 transition-colors active:bg-well/60"
    >
      {bottle
        ? <span className={pop ? 'pop' : ''} onAnimationEnd={end}><Bottle number={number} /></span>
        : <><Tick pop={pop} onPopEnd={end} /><span className="font-number text-body text-soft tabular-nums">{number}</span></>}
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
            <div className="mb-2 flex items-baseline justify-between gap-3 px-4">
              <h2 className="text-body font-semibold text-soft wrap-anywhere">{category}</h2>
              {/* With a single habit the tick already says it. */}
              {habits.length > 1 && (
                <span className={`shrink-0 text-body tabular-nums ${count === habits.length ? 'font-semibold text-good' : 'text-soft'}`}>
                  {count} of {habits.length}{bottles && ' bottles'}
                </span>
              )}
            </div>
            <div className="card overflow-hidden">
              {tiles.map(([name, set]) => (
                <div key={name} className="px-3 py-3">
                  {!(bottles && tiles.length === 1 && !rows.length) && <p className="px-1 pb-1 text-item font-medium">{name}</p>}
                  <div className="grid grid-cols-4">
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
