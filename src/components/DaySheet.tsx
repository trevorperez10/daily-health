import { format } from '../dates'
import { climb, scoreFor, setNote } from '../logic'
import { update, useStore } from '../store'
import { DayTasks } from './DayTasks'
import { Sheet } from './ui'

export function Note({ day }: { day: string }) {
  const { state } = useStore()
  return (
    <label className="mt-6 block">
      <span className="font-sign text-heading font-bold">Notes</span>
      <textarea
        className="field mt-2 min-h-24" rows={3} maxLength={2000} placeholder="How did it go?"
        value={state.days[day]?.note ?? ''} onChange={(e) => update((s) => setNote(s, day, e.target.value))}
      />
    </label>
  )
}

/** A past day, open for correcting. */
export function DaySheet({ day, onClose }: { day: string; onClose: () => void }) {
  const { state, today } = useStore()
  const score = scoreFor(state, day)
  const n = climb(state, today)?.cells.find((c) => c.day === day)?.n
  const date = format(day, { weekday: 'long', month: 'short', day: 'numeric' })
  return (
    <Sheet title={n ? `Day ${n}` : date} onClose={onClose}>
      <p className="-mt-2 mb-4 text-body text-soft">{[n && date, score.total ? `${score.done} of ${score.total} done` : 'Nothing was scheduled'].filter(Boolean).join(' · ')}</p>
      <DayTasks day={day} />
      <Note key={day} day={day} />
    </Sheet>
  )
}
