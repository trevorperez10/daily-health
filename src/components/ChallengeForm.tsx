import { useState } from 'react'
import { format } from '../dates'
import type { Challenge } from '../types'
import { Segmented, Stepper } from './ui'

const RULES = {
  none: 'Miss anything and you go back to day 1.',
  some: 'You can miss this many days before starting over.',
  free: 'Missed days are marked, and the count keeps going.',
}

/** The parameters of a challenge. `today` is the earliest start offered. */
export function ChallengeForm({ value, today, onChange }: { value: Challenge; today: string; onChange: (c: Challenge) => void }) {
  const set = (part: Partial<Challenge>) => onChange({ ...value, ...part })
  const [length, setLength] = useState<string | null>(null)
  const rule = value.misses === null ? 'free' : value.misses === 0 ? 'none' : 'some'
  const label = 'mb-1.5 block text-body font-semibold'
  const pickLength = (n: number) => set({ length: n, headStart: Math.min(value.headStart, n - 1) })
  return (
    <div className="grid gap-6">
      <div>
        <label className={label} htmlFor="challenge-name">Name</label>
        <input id="challenge-name" className="field" maxLength={30} autoComplete="off" value={value.name} onChange={(e) => set({ name: e.target.value })} />
      </div>
      <div>
        <label className={label} htmlFor="challenge-length">How many days</label>
        <div className="flex gap-1.5">
          {[30, 50, 75, 100].map((n) => (
            <button key={n} type="button" aria-pressed={value.length === n} onClick={() => { setLength(null); pickLength(n) }} className={`h-12 min-w-0 flex-1 rounded-[14px] font-sign text-name font-bold ${value.length === n ? 'bg-ink text-page' : 'bg-well'}`}>{n}</button>
          ))}
          <input
            id="challenge-length" inputMode="numeric" className="field !w-[76px] shrink-0 !px-2 text-center font-semibold" value={length ?? String(value.length)}
            onChange={(e) => { setLength(e.target.value); const n = Number(e.target.value); if (Number.isInteger(n) && n >= 1 && n <= 365) pickLength(n) }}
            onBlur={() => setLength(null)}
          />
        </div>
      </div>
      <div>
        <p className={label}>If you miss a day</p>
        <Segmented
          label="If you miss a day" value={rule} options={[['none', 'Start over'], ['some', 'Allow some'], ['free', 'Keep going']]}
          onChange={(v) => set({ misses: v === 'none' ? 0 : v === 'free' ? null : value.misses || 3 })}
        />
        <div className="mt-2.5 flex min-h-11 items-center justify-between gap-3">
          <p className="text-body text-soft">{RULES[rule]}</p>
          {rule === 'some' && <Stepper label="missed days" value={value.misses!} min={1} max={30} onChange={(misses) => set({ misses })} />}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="min-w-0">
          <label className={label} htmlFor="challenge-start">First day</label>
          <input id="challenge-start" type="date" className="field" min={today} value={value.startDay} onChange={(e) => { if (e.target.value) set({ startDay: e.target.value, headStart: e.target.value > today ? 0 : value.headStart }) }} />
        </div>
        <div className="min-w-0">
          <label className={label} htmlFor="challenge-head">Begin on day</label>
          <select id="challenge-head" className="field" disabled={value.startDay > today} value={value.headStart} onChange={(e) => set({ headStart: Number(e.target.value) })}>
            {Array.from({ length: value.length }, (_, i) => <option key={i} value={i}>{i + 1}</option>)}
          </select>
        </div>
      </div>
      <p className="-mt-3 text-body text-soft">
        {value.headStart > 0 ? `Days 1 to ${value.headStart} count as already done.` : value.startDay > today ? `Day 1 is ${format(value.startDay, { weekday: 'long', month: 'long', day: 'numeric' })}.` : 'Already partway through? Pick the day you\'re on.'}
      </p>
    </div>
  )
}
