import { useState, type ReactNode } from 'react'
import { Checklist } from '../components/Checklist'
import { PageTitle, Ring, Segmented, Sheet } from '../components/ui'
import { addDays, DAY_LETTERS, format, fromKey, toKey, weekday } from '../dates'
import { averageCompletion, habitRates, perfectDays, scoreFor, streaks, trackedDays, weeklyTrend } from '../logic'
import { useStore } from '../store'

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`

function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card mt-5 p-5" aria-label={title}>
      <h2 className="text-[19px] font-semibold tracking-tight">{title}</h2>
      {note && <p className="mt-0.5 text-[15px] text-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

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
        <p className="text-[17px] font-medium" aria-live="polite">{format(first, { month: 'long', year: 'numeric' })}</p>
        {arrow(1, 'Next month', 'M8 4l6 6-6 6', month >= today.slice(0, 7))}
      </div>
      <div className="grid grid-cols-7 justify-items-center gap-y-1">
        {DAY_LETTERS.map((l, i) => <span key={i} className="pb-1 text-[13px] font-medium text-soft" aria-hidden="true">{l}</span>)}
        {Array.from({ length }, (_, i) => {
          const day = addDays(first, i)
          const tracked = day >= state.startDay && day <= today
          const score = scoreFor(state, day)
          const place = i === 0 ? { gridColumnStart: weekday(day) + 1 } : undefined
          if (!tracked) return <span key={day} style={place} className="grid h-11 place-items-center text-[15px] text-soft/60 tabular-nums">{i + 1}</span>
          return (
            <button
              key={day} type="button" style={place} onClick={() => onPick(day)}
              aria-label={`${format(day, { weekday: 'long', month: 'long', day: 'numeric' })}, ${score.total ? `${score.done} of ${score.total} done` : 'nothing scheduled'}`}
              className="grid h-11 w-full place-items-center rounded-xl text-[15px] font-medium tabular-nums active:bg-well"
            >
              {score.perfect
                ? <span className="grid size-[36px] place-items-center rounded-full bg-good text-on-good">{i + 1}</span>
                : <Ring percent={score.percent} size={36} stroke={3}><span className={day === today ? 'font-bold text-good' : ''}>{i + 1}</span></Ring>}
            </button>
          )
        })}
      </div>
      <p className="mt-3 text-[15px] text-soft">A filled circle is a day with everything done. Tap a day to see or correct it.</p>
    </>
  )
}

interface Bar { key: string; label: string; value: number | null; name: string; onPick?: () => void }

/** Vertical percentage bars, each labelled with its own value. */
function Bars({ bars }: { bars: Bar[] }) {
  return (
    <ul className="flex">
      {bars.map((b) => {
        const body = (
          <>
            <span className="text-[13px] text-soft tabular-nums">{b.value === null ? '–' : `${b.value}%`}</span>
            <span className="flex h-28 w-full items-end justify-center border-b border-line">
              <span className="w-full max-w-7 rounded-t bg-good transition-[height] duration-500" style={{ height: `${b.value ?? 0}%` }} />
            </span>
            <span className="text-[13px] whitespace-nowrap text-soft">{b.label}</span>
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

export function Statistics() {
  const { state, today } = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [range, setRange] = useState<Range>('30')

  const all = trackedDays(state, today)
  const { current, longest } = streaks(state, today)
  const rates = habitRates(state, range === 'all' ? all : trackedDays(state, today, Number(range)))
  const week = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6))
  const weekAverage = averageCompletion(state, trackedDays(state, today, 7))
  const openScore = open ? scoreFor(state, open) : null

  return (
    <>
      <PageTitle>Statistics</PageTitle>

      <section className="card p-5" aria-label="Streaks">
        <p className="text-[15px] text-soft">Current streak</p>
        <p className="mt-0.5 text-[44px] leading-none font-bold tracking-tight tabular-nums">{current} <span className="text-xl font-semibold tracking-normal text-soft">{current === 1 ? 'day' : 'days'}</span></p>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-line pt-4">
          {[['Longest streak', plural(longest, 'day')], ['Perfect days', String(perfectDays(state, all))], ['Today', `${scoreFor(state, today).percent}%`]].map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-[13px] leading-snug text-soft">{k}</dt><dd className="text-[19px] font-semibold tabular-nums">{v}</dd></div>
          ))}
        </dl>
      </section>

      <Section title="History"><Calendar onPick={setOpen} /></Section>

      <Section title="Last 7 days" note={weekAverage === null ? undefined : `${weekAverage}% of habits done on average`}>
        <Bars bars={week.map((day) => {
          const s = scoreFor(state, day)
          const value = day < state.startDay || !s.total ? null : s.percent
          return {
            key: day, value, label: format(day, { weekday: 'short' }),
            name: `${format(day, { weekday: 'long' })}, ${value === null ? 'no data' : `${value}%`}`,
            onPick: day < state.startDay ? undefined : () => setOpen(day),
          }
        })} />
      </Section>

      <Section title="Weekly trend" note="Average completion, by week starting Sunday">
        <Bars bars={weeklyTrend(state, today, 6).map((w) => ({
          key: w.start, value: w.average, label: format(w.start, { month: 'numeric', day: 'numeric' }),
          name: `Week of ${format(w.start, { month: 'long', day: 'numeric' })}, ${w.average === null ? 'no data' : `${w.average}%`}`,
        }))} />
      </Section>

      <Section title="By habit">
        <Segmented<Range> label="Time range" value={range} onChange={setRange} options={[['7', '7 days'], ['30', '30 days'], ['all', 'All time']]} />
        <ul className="mt-5 grid gap-4">
          {rates.map((r) => (
            <li key={r.habit.id}>
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-[15px] font-medium wrap-anywhere">{r.habit.name}</span>
                <span className="shrink-0 text-[15px] tabular-nums"><span className="text-soft">{r.done} of {r.due}</span> <span className="ml-1.5 inline-block w-11 text-right font-semibold">{r.percent}%</span></span>
              </div>
              <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-well"><div className="h-full rounded-full bg-good transition-[width] duration-500" style={{ width: `${r.percent}%` }} /></div>
            </li>
          ))}
        </ul>
        {!rates.length && <p className="text-[15px] text-soft">Nothing was scheduled in this period.</p>}
      </Section>

      {open && openScore && (
        <Sheet title={open === today ? 'Today' : format(open, { weekday: 'long', month: 'short', day: 'numeric' })} onClose={() => setOpen(null)}>
          <p className="mb-5 text-[15px] text-soft">{openScore.total ? `${openScore.done} of ${openScore.total} done, ${openScore.percent}%` : 'Nothing was scheduled this day.'}</p>
          <Checklist day={open} />
        </Sheet>
      )}
    </>
  )
}
