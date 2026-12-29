import { Checklist } from '../components/Checklist'
import { HabitRing } from '../components/ui'
import { format } from '../dates'
import { byCategory, planFor, scoreFor, streaks } from '../logic'
import { useStore } from '../store'

const greeting = (hour: number) =>
  hour < 4 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

function encouragement(done: number, total: number) {
  const left = total - done
  if (total === 0) return 'Nothing planned today. Enjoy the rest.'
  if (left === 0) return 'All done. Well earned.'
  if (done === 0) return 'Start with whatever is easiest.'
  if (left === 1) return 'Just one left.'
  return done / total >= 0.5 ? `Past halfway, ${left} to go.` : `Good start, ${left} to go.`
}

export function Dashboard() {
  const { state, today } = useStore()
  const { done, total, percent } = scoreFor(state, today)
  const { current } = streaks(state, today)
  const ticked = new Set(state.days[today]?.done)
  const due = new Set(planFor(state, today))
  const groups = byCategory(state.habits.filter((h) => due.has(h.id))).map(([, habits]) => habits.map((h) => ticked.has(h.id)))
  return (
    <>
      <header className="mb-5">
        <p className="text-body font-medium text-soft">{format(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="mt-0.5 text-title font-bold tracking-tight">{greeting(new Date().getHours())}</h1>
      </header>

      <section aria-label="Today's progress" className="panel mb-8 flex items-center gap-5 p-5 max-[360px]:gap-4">
        <div role="progressbar" aria-label="Daily completion" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <HabitRing groups={groups} size={152} stroke={13} className="w-[152px] max-[360px]:w-[116px]">
            <span className="font-number text-figure font-semibold max-[360px]:text-title tracking-tight tabular-nums">{percent}<span className="text-heading text-panel-soft">%</span></span>
          </HabitRing>
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-heading font-semibold tracking-tight text-balance" aria-live="polite">{encouragement(done, total)}</p>
          <p className="mt-2 text-body text-panel-soft tabular-nums">{done} of {total} done</p>
          {current > 0 && <p className="text-body text-panel-soft tabular-nums">{current}-day streak</p>}
        </div>
      </section>

      {total > 0
        ? <Checklist day={today} />
        : <p className="px-1 text-item text-soft">No habits are scheduled for today. You can add or turn on habits in <a href="#settings" className="font-medium text-ink underline underline-offset-4">Settings</a>.</p>}
    </>
  )
}
