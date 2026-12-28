import { Checklist } from '../components/Checklist'
import { Ring } from '../components/ui'
import { format } from '../dates'
import { scoreFor, streaks } from '../logic'
import { useStore } from '../store'

const greeting = (hour: number) =>
  hour < 4 ? 'Still up' : hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'

function encouragement(done: number, total: number) {
  const left = total - done
  if (total === 0) return 'Nothing planned today. Enjoy the rest.'
  if (left === 0) return 'Everything is done. Well earned.'
  if (done === 0) return 'Start with whatever is easiest.'
  if (left === 1) return 'Just one left.'
  return done / total >= 0.5 ? `Past halfway, ${left} to go.` : `Good start, ${left} to go.`
}

export function Dashboard() {
  const { state, today } = useStore()
  const { done, total, percent } = scoreFor(state, today)
  const { current } = streaks(state, today)
  return (
    <>
      <header className="mb-5">
        <p className="text-[15px] font-medium text-soft">{format(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        <h1 className="mt-0.5 text-[32px] leading-tight font-bold tracking-tight">{greeting(new Date().getHours())}</h1>
      </header>

      <section aria-label="Today's progress" className="card mb-7 flex items-center gap-5 p-5">
        <div role="progressbar" aria-label="Daily completion" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}>
          <Ring percent={percent} size={112} stroke={11}>
            <span className="text-[28px] font-bold tracking-tight tabular-nums">{percent}<span className="text-[17px] font-semibold text-soft">%</span></span>
          </Ring>
        </div>
        <div className="min-w-0">
          <p className="text-[26px] leading-tight font-semibold tracking-tight tabular-nums">{done}/{total} done</p>
          <p className="mt-1 text-[15px] leading-snug text-soft" aria-live="polite">{encouragement(done, total)}</p>
          {current > 0 && <p className="mt-2 text-[15px] font-medium text-good">{current}-day streak</p>}
        </div>
      </section>

      {total > 0
        ? <Checklist day={today} />
        : <p className="px-1 text-[17px] text-soft">No habits are scheduled for today. You can add or turn on habits in <a href="#settings" className="font-medium text-good">Settings</a>.</p>}
    </>
  )
}
