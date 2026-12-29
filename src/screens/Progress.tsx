import { useState } from 'react'
import { DaySheet } from '../components/DaySheet'
import { hue } from '../components/DayTasks'
import { TaskIcon } from '../components/icons'
import { PageTitle, Section, Segmented } from '../components/ui'
import { addDays, DAY_LETTERS, format, fromKey, toKey, weekday } from '../dates'
import { number, plural } from '../format'
import { averageCompletion, climb, scoreFor, streaks, taskStats, trackedDays, weeklyTrend, type Climb, type TaskStat } from '../logic'
import { useStore } from '../store'
import type { Attempt } from '../types'

/** Every day of the challenge at once. */
function Board({ c, onPick }: { c: Climb; onPick: (day: string) => void }) {
  return (
    <ol className="grid grid-cols-10 gap-1">
      {c.cells.map((cell) => {
        const look = cell.state === 'done' ? 'bg-go text-on-go font-bold' : cell.state === 'missed' ? 'border-2 border-(--edge) text-soft line-through' : cell.state === 'today' ? 'bg-go/25 font-bold' : 'bg-well text-soft/80'
        const cls = `grid aspect-square w-full place-items-center rounded-[9px] font-sign text-body font-semibold tabular-nums ${look} ${cell.n === c.day ? 'outline-2 outline-offset-1 outline-ink' : ''}`
        const state = { done: 'done', missed: 'missed', today: 'in progress', ahead: 'to come' }[cell.state]
        return (
          <li key={cell.n}>
            {cell.day && cell.state !== 'ahead'
              ? <button type="button" className={cls} aria-label={`Day ${cell.n}, ${state}`} onClick={() => onPick(cell.day!)}>{cell.n}</button>
              : <span className={cls} aria-label={`Day ${cell.n}, ${state}`}>{cell.n}</span>}
          </li>
        )
      })}
    </ol>
  )
}

function total(r: TaskStat): [string, string] {
  const { task } = r
  if (task.kind === 'count') return [number(Math.round(r.amount)), task.unit]
  if (task.kind === 'timer') return r.amount >= 180 ? [number(Math.round(r.amount / 6) / 10), 'hours'] : [number(Math.floor(r.amount)), 'minutes']
  return [String(r.done), task.kind === 'photo' ? (r.done === 1 ? 'photo day' : 'photo days') : r.done === 1 ? 'day' : 'days']
}

const RESULTS: Record<Attempt['result'], string> = { finished: 'Finished', restarted: 'Started over', ended: 'Ended early' }

/** Shade for a day: the trail's orange, stronger the more was done. Full strength is kept for finished days. */
const heat = (percent: number) => (percent === 100 ? 'var(--go)' : `color-mix(in oklab, var(--go) ${percent === 0 ? 0 : percent < 50 ? 14 : percent < 80 ? 28 : 42}%, var(--well))`)

function Calendar({ onPick }: { onPick: (day: string) => void }) {
  const { state, today } = useStore()
  const [month, setMonth] = useState(today.slice(0, 7))
  const first = `${month}-01`
  const d = fromKey(first)
  const length = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  const move = (n: number) => setMonth(toKey(new Date(d.getFullYear(), d.getMonth() + n, 1)).slice(0, 7))
  const arrow = (n: number, label: string, path: string, off: boolean) => (
    <button type="button" aria-label={label} disabled={off} onClick={() => move(n)} className="grid size-11 place-items-center rounded-full text-soft active:bg-well disabled:opacity-30">
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={path} /></svg>
    </button>
  )
  return (
    <>
      <div className="mb-2 flex items-center justify-between">
        {arrow(-1, 'Previous month', 'M12 4l-6 6 6 6', month <= state.startDay.slice(0, 7))}
        <p className="font-sign text-name font-bold" aria-live="polite">{format(first, { month: 'long', year: 'numeric' })}</p>
        {arrow(1, 'Next month', 'M8 4l6 6-6 6', month >= today.slice(0, 7))}
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1">
        {DAY_LETTERS.map((l, i) => <span key={i} className="pb-1 text-note font-medium text-soft" aria-hidden="true">{l}</span>)}
        {Array.from({ length }, (_, i) => {
          const day = addDays(first, i)
          const tracked = day >= state.startDay && day <= today
          const score = scoreFor(state, day)
          const place = i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined
          if (!tracked) return <span key={day} style={place} className="grid h-11 place-items-center text-body text-soft/60 tabular-nums">{i + 1}</span>
          return (
            <button
              key={day} type="button" style={place} onClick={() => onPick(day)}
              aria-label={`${format(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${score.total ? `${score.done} of ${score.total} done` : 'nothing scheduled'}`}
              className="grid h-11 w-full place-items-center text-body font-medium tabular-nums"
            >
              <span
                className={`grid size-9 place-items-center rounded-full ${score.perfect ? 'font-bold text-on-go' : ''} ${day === today ? 'outline-2 outline-offset-2 outline-ink' : ''}`}
                style={{ background: score.total ? heat(score.percent) : undefined }}
              >{i + 1}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-4 flex items-center gap-1.5 text-note text-soft" aria-hidden="true">
        <span className="mr-1">Nothing done</span>
        {[0, 20, 60, 90, 100].map((n) => <span key={n} className="size-3.5 rounded-full" style={{ background: heat(n) }} />)}
        <span className="ml-1">Everything done</span>
      </div>
    </>
  )
}

interface Bar { key: string; label: string; value: number | null; name: string; onPick?: () => void }

/** Vertical percentage bars, each labelled with its own value. The last one is still in progress, so it is paler. */
function Bars({ bars }: { bars: Bar[] }) {
  return (
    <ul className="flex">
      {bars.map((b, i) => {
        const live = i === bars.length - 1
        const body = (
          <>
            <span className="text-note font-semibold tabular-nums">{b.value === null ? '–' : `${b.value}%`}</span>
            <span className="flex h-32 w-full items-end justify-center border-b border-(--edge)/40">
              <span className={`w-full max-w-7 rounded-t-md transition-[height] duration-500 ${live ? 'bg-go/50' : 'bg-go'}`} style={{ height: `${b.value ?? 0}%` }} />
            </span>
            <span className={`text-note whitespace-nowrap ${live ? 'font-semibold' : 'text-soft'}`}>{b.label}</span>
          </>
        )
        const cls = 'flex w-full flex-col items-center gap-1.5'
        return (
          <li key={b.key} className="min-w-0 flex-1">
            {b.onPick
              ? <button type="button" aria-label={b.name} onClick={b.onPick} className={cls}>{body}</button>
              : <div role="img" aria-label={b.name} className={cls}>{body}</div>}
          </li>
        )
      })}
    </ul>
  )
}

type Range = '7' | '30' | 'all'
type Scale = 'day' | 'week'

export function Progress() {
  const { state, today } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [range, setRange] = useState<Range>('all')
  const [scale, setScale] = useState<Scale>('day')

  const c = climb(state, today)
  const all = trackedDays(state, today)
  // Totals cover the current challenge once it has begun, and everything otherwise.
  const span = c && c.day > 0 ? all.filter((d) => d >= c.challenge.startDay && d <= c.endDay) : all
  const totals = taskStats(state, span)
  const rates = taskStats(state, range === 'all' ? span : trackedDays(state, today, Number(range))).sort((a, b) => b.percent - a.percent)
  const overall = streaks(state, today)
  const weekAverage = averageCompletion(state, trackedDays(state, today, 7))

  const facts: [string, string][] = c && c.day > 0
    ? [
        ['Streak', plural(c.streak, 'day')],
        ['Best streak', plural(c.bestStreak, 'day')],
        ['Missed', c.challenge.misses ? `${c.missedDays.length} of ${c.challenge.misses}` : String(c.missedDays.length)],
        [c.endDay < today ? 'Finished' : 'Summit day', format(c.endDay, { month: 'short', day: 'numeric' })],
      ]
    : [['Streak', plural(overall.current, 'day')], ['Best streak', plural(overall.longest, 'day')]]

  const dayBars = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((day): Bar => {
    const s = scoreFor(state, day)
    const value = day < state.startDay || !s.total ? null : s.percent
    return {
      key: day, value, label: day === today ? 'Today' : format(day, { weekday: 'short' }),
      name: `${format(day, { weekday: 'long' })}, ${value === null ? 'no data' : `${value}%`}`,
      onPick: day < state.startDay ? undefined : () => setOpen(day),
    }
  })
  const weekBars = weeklyTrend(state, today, 6).map((w): Bar => ({
    key: w.start, value: w.average, label: format(w.start, { month: 'numeric', day: 'numeric' }),
    name: `Week of ${format(w.start, { month: 'long', day: 'numeric' })}, ${w.average === null ? 'no data' : `${w.average}%`}`,
  }))

  return (
    <>
      <PageTitle>Progress</PageTitle>
      <section className="card p-5" aria-label="Challenge">
        {c && c.day > 0 && (
          <div className="mb-5">
            <p className="font-sign text-heading font-bold">{c.challenge.name}</p>
            <p className="mb-4 text-body text-soft">{c.done} of {c.challenge.length} days done. Tap a day to open it.</p>
            <Board c={c} onPick={setOpen} />
          </div>
        )}
        <dl className="grid grid-cols-2 gap-x-3 gap-y-4">
          {facts.map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-note text-soft">{k}</dt><dd className="font-sign text-heading font-bold tabular-nums">{v}</dd></div>)}
        </dl>
      </section>

      {totals.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 px-1 font-sign text-heading font-bold">What it adds up to</h2>
          <ul className="grid grid-cols-2 gap-3">
            {totals.map((r) => {
              const [n, unit] = total(r)
              return (
                <li key={r.task.id} className="relative overflow-hidden rounded-[24px] p-4 text-white odd:last:col-span-2" style={{ ...hue(r.task), background: 'var(--c)' }}>
                  <span className="absolute -right-3 -bottom-4 opacity-25"><TaskIcon task={r.task} className="size-24" strokeWidth={1.5} /></span>
                  <p className="relative font-sign text-title font-bold tabular-nums">{n}</p>
                  <p className="relative text-body font-medium">{unit}</p>
                  <p className="relative mt-3 text-note font-medium wrap-anywhere">{r.task.name}</p>
                </li>
              )
            })}
          </ul>
        </>
      )}

      <Section title="Completion" note={scale === 'week' ? 'Weekly averages, from each Sunday' : weekAverage === null ? 'The last 7 days' : `${weekAverage}% on average over the last 7 days`}>
        <Segmented<Scale> label="Show by" value={scale} onChange={setScale} options={[['day', 'Daily'], ['week', 'Weekly']]} />
        <div className="mt-6"><Bars key={scale} bars={scale === 'day' ? dayBars : weekBars} /></div>
      </Section>

      <Section title="By task" note="Strongest first">
        <Segmented<Range> label="Time range" value={range} onChange={setRange} options={[['7', '7 days'], ['30', '30 days'], ['all', c && c.day > 0 ? 'Challenge' : 'All time']]} />
        <ul className="mt-6 grid gap-5">
          {rates.map((r) => (
            <li key={r.task.id} className="hue" style={hue(r.task)}>
              <div className="flex items-center gap-2.5">
                <span style={{ color: 'var(--glyph-color)' }}><TaskIcon task={r.task} className="size-5" /></span>
                <span className="min-w-0 flex-1 text-body font-semibold wrap-anywhere">{r.task.name}</span>
                <span className="shrink-0 text-body tabular-nums"><span className="text-note text-soft">{r.done} of {r.due}</span> <span className="ml-1.5 inline-block w-11 text-right font-semibold">{r.percent}%</span></span>
              </div>
              <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-well"><div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${r.percent}%`, background: 'var(--glyph-color)' }} /></div>
            </li>
          ))}
        </ul>
        {!rates.length && <p className="text-body text-soft">Nothing was scheduled in this period.</p>}
      </Section>

      <Section title="Calendar"><Calendar onPick={setOpen} /></Section>

      {state.attempts.length > 0 && (
        <Section title="Past attempts">
          <ul className="grid gap-4">
            {[...state.attempts].reverse().map((a, i) => (
              <li key={i} className="flex items-center gap-4">
                <span className="w-16 shrink-0 font-sign text-title font-bold tabular-nums">{a.done}</span>
                <span className="min-w-0">
                  <span className="block text-item font-semibold wrap-anywhere">{a.name}</span>
                  <span className="block text-body text-soft">{RESULTS[a.result]}, {a.done} of {a.length} days<br />{format(a.startDay, { month: 'short', day: 'numeric' })} to {format(a.endDay, { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                </span>
              </li>
            ))}
          </ul>
        </Section>
      )}
      {open && <DaySheet key={open} day={open} onClose={() => setOpen(null)} />}
    </>
  )
}
