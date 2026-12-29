import { useState, type ReactNode } from 'react'
import { Checklist } from '../components/Checklist'
import { PageTitle, Segmented, Sheet } from '../components/ui'
import { addDays, DAY_LETTERS, format, fromKey, toKey, weekday } from '../dates'
import { averageCompletion, habitRates, perfectDays, scoreFor, streaks, trackedDays, weeklyTrend } from '../logic'
import { useStore } from '../store'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card mt-5 p-5" aria-label={title}>
      <h2 className="text-heading font-semibold tracking-tight">{title}</h2>
      {note && <p className="mt-0.5 text-body text-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

/** Shade for a day, from 0 (nothing done) to 4 (everything done). */
const heat = (percent: number) => (percent === 0 ? 0 : percent < 50 ? 1 : percent < 80 ? 2 : percent < 100 ? 3 : 4)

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
        <p className="text-item font-medium" aria-live="polite">{format(first, { month: 'long', year: 'numeric' })}</p>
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
                className={`grid size-9 place-items-center rounded-full ${score.perfect ? 'text-on-good' : ''} ${day === today ? 'outline-2 outline-offset-2 outline-ink' : ''}`}
                style={{ background: score.total ? `var(--heat-${heat(score.percent)})` : undefined }}
              >{i + 1}</span>
            </button>
          )
        })}
      </div>
      <div className="mt-4 flex items-center gap-1.5 text-note text-soft" aria-hidden="true">
        <span className="mr-1">Nothing done</span>
        {[0, 1, 2, 3, 4].map((n) => <span key={n} className="size-3.5 rounded-full" style={{ background: `var(--heat-${n})` }} />)}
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
            <span className="font-number text-note font-medium tabular-nums">{b.value === null ? '–' : `${b.value}%`}</span>
            <span className="flex h-32 w-full items-end justify-center border-b border-(--edge)/40">
              <span className={`w-full max-w-7 rounded-t-md transition-[height] duration-500 ${live ? 'bg-(--heat-3)' : 'bg-good'}`} style={{ height: `${b.value ?? 0}%` }} />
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

export function Statistics() {
  const { state, today } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [range, setRange] = useState<Range>('30')
  const [scale, setScale] = useState<Scale>('day')

  const all = trackedDays(state, today)
  const { current, longest } = streaks(state, today)
  // Strongest first, so the ones that need attention gather at the bottom.
  const rates = habitRates(state, range === 'all' ? all : trackedDays(state, today, Number(range))).sort((a, b) => b.percent - a.percent)
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const weekAverage = averageCompletion(state, trackedDays(state, today, 7))
  const monthAverage = averageCompletion(state, trackedDays(state, today, 30))
  const openScore = open ? scoreFor(state, open) : null

  const dayBars = week.map((day): Bar => {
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
      <PageTitle>Statistics</PageTitle>

      <section className="panel p-6" aria-label="Streaks">
        <p className="text-body text-panel-soft">Current streak</p>
        <p className="mt-1 font-number text-[64px] leading-none font-semibold tracking-tight tabular-nums">{current} <span className="font-sans text-heading tracking-normal text-panel-soft">{current === 1 ? 'day' : 'days'}</span></p>
        <dl className="mt-6 grid grid-cols-3 gap-3 border-t border-panel-line pt-4">
          {[['Longest streak', plural(longest, 'day')], ['Perfect days', String(perfectDays(state, all))], ['30-day average', monthAverage === null ? '–' : `${monthAverage}%`]].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-note text-panel-soft">{k}</dt><dd className="font-number text-heading font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </section>

      <Section title="History" note="Tap a day to see or correct it."><Calendar onPick={setOpen} /></Section>

      <Section
        title="Completion"
        note={scale === 'week' ? 'Weekly averages, from each Sunday' : weekAverage === null ? 'The last 7 days' : `${weekAverage}% on average over the last 7 days`}
      >
        <Segmented<Scale> label="Show by" value={scale} onChange={setScale} options={[['day', 'Daily'], ['week', 'Weekly']]} />
        <div className="mt-6"><Bars key={scale} bars={scale === 'day' ? dayBars : weekBars} /></div>
      </Section>

      <Section title="By habit" note="Strongest first">
        <Segmented<Range> label="Time range" value={range} onChange={setRange} options={[['7', '7 days'], ['30', '30 days'], ['all', 'All time']]} />
        <ul className="mt-6 grid gap-5">
          {rates.map((r) => (
            <li key={r.habit.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-body font-medium wrap-anywhere">{r.habit.name}</span>
                <span className="shrink-0 text-body tabular-nums"><span className="text-note text-soft">{r.done} of {r.due}</span> <span className="ml-1.5 inline-block w-11 text-right font-number font-semibold">{r.percent}%</span></span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-well"><div className="h-full rounded-full bg-good transition-[width] duration-500" style={{ width: `${r.percent}%` }} /></div>
            </li>
          ))}
        </ul>
        {!rates.length && <p className="text-body text-soft">Nothing was scheduled in this period.</p>}
      </Section>

      {open && openScore && (
        <Sheet title={open === today ? 'Today' : format(open, { weekday: 'long', month: 'short', day: 'numeric' })} onClose={() => setOpen(null)}>
          <p className="mb-5 text-body text-soft">{openScore.total ? `${openScore.done} of ${openScore.total} done, ${openScore.percent}%` : 'Nothing was scheduled this day.'}</p>
          <Checklist day={open} />
        </Sheet>
      )}
    </>
  )
}
