import { Share } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { DaySheet, Note } from '../components/DaySheet'
import { DayTasks } from '../components/DayTasks'
import { Mountain } from '../components/Mountain'
import { ShareSheet } from '../components/ShareSheet'
import { format } from '../dates'
import { plural } from '../format'
import { climb, endChallenge, restart, scoreFor, tasksFor, type Climb } from '../logic'
import { hourOf } from '../scene'
import { update, useNow, useStore } from '../store'
import { Setup } from './Setup'

function timeLeft(now: number) {
  const end = new Date(now)
  end.setHours(24, 0, 0, 0)
  const minutes = Math.ceil((end.getTime() - now) / 60_000)
  return minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m left` : `${minutes}m left`
}

function Missed({ c, onFix }: { c: Climb; onFix: (day: string) => void }) {
  const { today } = useStore()
  const [sure, setSure] = useState(false)
  const first = c.missedDays[0]
  const n = c.cells.find((x) => x.day === first)!.n
  const allowed = c.challenge.misses ?? 0
  return (
    <section aria-label="Missed day" className="card mb-5 border-2 border-go p-5">
      <h2 className="font-sign text-heading font-bold">{c.missedDays.length === 1 ? `Day ${n} wasn't finished` : `${c.missedDays.length} days weren't finished`}</h2>
      <p className="mt-1 text-body text-soft">
        {allowed === 0 ? 'Your rules say a missed day means starting over.' : `Your rules allow ${plural(allowed, 'missed day')}.`} If you did the work and forgot to tick it, fix it now.
      </p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" className="quiet" onClick={() => onFix(first)}>Fix day {n}</button>
        <button type="button" className="quiet !bg-ink text-page" onClick={() => (sure ? update((s) => restart(s, today)) : setSure(true))}>{sure ? 'Yes, day 1' : 'Start over'}</button>
      </div>
      {sure && <p className="mt-3 text-body text-soft">Today becomes day 1. This attempt and its history are kept under Progress.</p>}
    </section>
  )
}

function Finished({ c, onShare }: { c: Climb; onShare: () => void }) {
  const { today } = useStore()
  return (
    <section aria-label="Challenge finished" className="mb-6 rounded-[28px] bg-go p-6 text-on-go">
      <h2 className="font-sign text-title font-bold">You reached the summit</h2>
      <p className="mt-2 text-item">{c.done} of {c.challenge.length} days finished, with a best streak of {plural(c.bestStreak, 'day')}.</p>
      <div className="mt-5 grid grid-cols-2 gap-2">
        <button type="button" className="min-h-12 rounded-full bg-on-go text-body font-semibold text-white" onClick={onShare}>Share it</button>
        <button type="button" className="min-h-12 rounded-full border-2 border-on-go text-body font-semibold" onClick={() => update((s) => endChallenge(s, today))}>New challenge</button>
      </div>
    </section>
  )
}

const CONFETTI = Array.from({ length: 36 }, (_, i) => ({
  left: `${(i * 37) % 100}%`, animationDelay: `${((i * 7) % 12) / 14}s`, '--spin': `${(i % 2 ? 1 : -1) * (300 + i * 23)}deg`,
  background: `var(--${['go', 'c-blue', 'c-green', 'c-violet', 'c-rose', 'c-teal'][i % 6]})`,
}) as React.CSSProperties)

function DayDone({ c, onShare, onClose }: { c: Climb; onShare: () => void; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { ref.current?.showModal(); return () => ref.current?.close() }, [])
  const left = c.challenge.length - c.day
  return (
    <dialog ref={ref} aria-label={`Day ${c.day} done`} onCancel={(e) => { e.preventDefault(); onClose() }} onClick={(e) => { if (e.target === e.currentTarget) onClose() }}>
      <div className="relative overflow-hidden rounded-[28px] px-6 pt-10 pb-[max(24px,env(safe-area-inset-bottom))] text-center">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">{CONFETTI.map((style, i) => <span key={i} className="confetti" style={style} />)}</div>
        <p className="relative font-sign text-heading font-semibold text-soft">Day {c.day}</p>
        <p className="relative font-sign text-[88px] leading-[.9] font-bold">Done</p>
        <p className="relative mx-auto mt-4 max-w-[300px] text-item text-soft">{left > 0 ? `${plural(c.streak, 'day')} in a row, ${left} to the summit.` : 'That was the last one. You made it to the top.'}</p>
        <div className="relative mt-8 grid gap-2">
          <button type="button" className="go" onClick={onClose}>Nice</button>
          <button type="button" className="quiet" onClick={onShare}>Share a picture</button>
        </div>
      </div>
    </dialog>
  )
}

export function Today() {
  const { state, today } = useStore()
  const now = useNow(false)
  const hour = hourOf(new Date(now).getHours())
  const [fixing, setFixing] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const [celebrating, setCelebrating] = useState(false)
  const c = climb(state, today)
  const score = scoreFor(state, today)

  // Celebrate only when the last task is finished while this screen is open.
  const before = useRef({ day: today, perfect: score.perfect })
  useEffect(() => {
    if (score.perfect && !before.current.perfect && before.current.day === today && c && c.day > 0 && !c.broken) setCelebrating(true)
    before.current = { day: today, perfect: score.perfect }
  }, [score.perfect, today])

  if (!c) return <Setup />
  const { challenge } = c
  const over = c.endDay < today
  const waiting = c.day === 0
  const left = challenge.length - c.day
  const lastOther = [...state.attempts].reverse().findIndex((a) => a.result !== 'restarted')
  const tries = lastOther < 0 ? state.attempts.length : lastOther
  const doneIds = new Set(state.days[today]?.done)

  return (
    <>
      <header className="relative -mx-4 h-[min(430px,56dvh)] min-h-[360px] overflow-hidden text-white sm:mt-4 sm:h-[520px] sm:rounded-t-[32px]">
        <Mountain height={c.height} hour={hour} label={`${Math.round(c.height * 100)}% of the way to the summit`} />
        <div className="relative flex items-start justify-between gap-3 px-5 pt-[calc(env(safe-area-inset-top)+16px)]">
          <div>
            <p className="text-body font-medium">{format(today, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
            {waiting
              ? <h1 className="mt-3 font-sign text-[60px] leading-[.95] font-bold">Starts in<br />{plural(c.startsIn, 'day')}</h1>
              : <h1 className="mt-3 -ml-1 font-sign text-[min(96px,24vw)] leading-[.875] font-bold whitespace-nowrap tabular-nums">Day {c.day}</h1>}
            {!waiting && <p className="mt-5 font-sign text-name font-semibold">of {challenge.length}{left > 0 ? `, ${left} to go` : ''}</p>}
          </div>
          {!waiting && (
            <button type="button" aria-label="Share your progress" onClick={() => setSharing(true)} className="-mr-1 grid size-11 shrink-0 place-items-center rounded-full bg-black/25"><Share className="size-5" aria-hidden="true" /></button>
          )}
        </div>
      </header>

      <div className="relative pt-3">
        {c.finished && <Finished c={c} onShare={() => setSharing(true)} />}
        {c.broken && <Missed key={c.missedDays[0]} c={c} onFix={setFixing} />}

        {!over && (
          <>
            <div className="mb-4">
              <div className="flex items-baseline justify-between gap-3 px-1">
                <p className="font-sign text-heading font-bold tabular-nums" aria-live="polite">{score.total && score.perfect ? 'All done today' : `${score.done} of ${score.total} done`}</p>
                <p className="text-body font-medium text-soft tabular-nums">{score.perfect ? challenge.name : timeLeft(now)}</p>
              </div>
              <div className="mt-2 flex gap-1" role="progressbar" aria-label="Done today" aria-valuenow={score.percent} aria-valuemin={0} aria-valuemax={100}>
                {tasksFor(state, today).map((t) => <span key={t.id} className="hue h-2 flex-1 rounded-full transition-colors duration-300" style={{ '--c': `var(--c-${t.color})`, background: doneIds.has(t.id) ? 'var(--glyph-color)' : 'var(--well)' } as React.CSSProperties} />)}
              </div>
              {waiting && <p className="mt-3 px-1 text-body text-soft">Anything you tick before {format(challenge.startDay, { weekday: 'long' })} is a warm-up and won't count.</p>}
              {!waiting && tries > 0 && c.day <= 7 && <p className="mt-3 px-1 text-body text-soft">Attempt {tries + 1}. You know the way now.</p>}
            </div>
            <DayTasks day={today} />
            <Note key={today} day={today} />
          </>
        )}
      </div>

      {fixing && <DaySheet day={fixing} onClose={() => setFixing(null)} />}
      {celebrating && !sharing && <DayDone c={c} onClose={() => setCelebrating(false)} onShare={() => { setCelebrating(false); setSharing(true) }} />}
      {sharing && <ShareSheet climb={c} hour={hour} onClose={() => setSharing(false)} />}
    </>
  )
}
