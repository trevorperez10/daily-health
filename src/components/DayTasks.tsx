import { Check, Minus, Pause, Play, Plus } from 'lucide-react'
import { useState, type CSSProperties, type ReactNode } from 'react'
import { progressText } from '../format'
import { amountOf, minutesOf, planFor, setAmount, setDone, tasksFor } from '../logic'
import { usePhotos } from '../photos'
import { update, useNow, useStore } from '../store'
import type { Task } from '../types'
import { TaskIcon } from './icons'
import { TaskSheet } from './TaskSheet'

export const hue = (task: Pick<Task, 'color'>) => ({ '--c': `var(--c-${task.color})` }) as CSSProperties

/** Small sets, such as four water bottles, show every one so each can be tapped. */
const isSet = (t: Task) => t.kind === 'count' && t.step === 1 && Number.isInteger(t.goal) && t.goal >= 2 && t.goal <= 8

function Bottle({ number }: { number: number }) {
  const body = 'M15 13h14v3.5C29 22 38 24 38 34v37c0 6-3.5 9.5-9.5 9.5h-13C9.5 80.5 6 77 6 71V34c0-10 9-12 9-17.5z'
  return (
    <svg viewBox="0 0 44 83" className="h-[88px] max-w-full" fill="none" aria-hidden="true">
      <clipPath id="bottle-body"><path d={body} /></clipPath>
      <path d={body} fill="currentColor" fillOpacity=".07" />
      <g clipPath="url(#bottle-body)">
        <g className="level">
          <path d="M4 25c6-4 12-4 18 0s12 4 18 0v58H4z" fill="var(--water)" />
          <path d="M4 40c6 4 12 4 18 0s12-4 18 0v43H4z" fill="#000" fillOpacity=".09" />
        </g>
      </g>
      <path d={body} stroke="currentColor" strokeOpacity=".6" strokeWidth="1.6" />
      <rect x="14.5" y="2.5" width="15" height="7" rx="2.2" stroke="currentColor" strokeOpacity=".6" strokeWidth="1.6" />
      <text x="22" y="61" textAnchor="middle" fontSize="22" fontWeight="700" className="font-sign" fill="var(--digit)">{number}</text>
    </svg>
  )
}

function SetTile({ task, day }: { task: Task; day: string }) {
  const { state } = useStore()
  const amount = amountOf(state, day, task.id)
  const done = amount >= task.goal
  const bottles = /bottle/i.test(task.unit)
  return (
    <div className="tile hue col-span-2 p-4" data-done={done || undefined} style={{ ...hue(task), '--water': done ? 'rgb(255 255 255 / .95)' : 'var(--glyph-color)' } as CSSProperties}>
      <span className="tile-fill" style={{ height: done ? '100%' : 0 }} />
      <div className="relative flex items-center gap-3">
        <span className="tile-icon"><TaskIcon task={task} /></span>
        <span className="min-w-0 flex-1 font-sign text-name font-bold wrap-anywhere">{task.name}</span>
        <span className="under text-body font-medium tabular-nums">{progressText(state, day, task, 0)}</span>
      </div>
      <div role="group" aria-label={task.name} className="relative mt-3 flex gap-1.5">
        {Array.from({ length: task.goal }, (_, i) => {
          const full = i < amount
          return (
            <button
              key={i} type="button" aria-pressed={full} aria-label={`${task.name} ${i + 1}`}
              onClick={() => update((s) => setAmount(s, day, task.id, i + 1 === amountOf(s, day, task.id) ? i : i + 1))}
              className="tile-press grid min-h-12 min-w-0 flex-1 place-items-center rounded-2xl"
              style={{ '--digit': full ? (done ? 'var(--c)' : 'var(--card)') : 'currentColor' } as CSSProperties}
            >
              {bottles
                ? <Bottle number={i + 1} />
                : <span className="grid h-14 w-full place-items-center rounded-2xl font-sign text-name font-bold" style={{ background: full ? 'var(--water)' : 'color-mix(in srgb, currentColor 9%, transparent)', color: 'var(--digit)' }}>{i + 1}</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}

const Badge = ({ children, solid }: { children: ReactNode; solid?: boolean }) => (
  <span className={`grid size-9 place-items-center rounded-full ${solid ? '' : 'border-2 border-(--edge)/45'}`} style={solid ? { background: 'var(--glyph-color)', color: 'var(--card)' } : undefined}>{children}</span>
)

function TaskTile({ task, day, wide, onOpen }: { task: Task; day: string; wide: boolean; onOpen: () => void }) {
  const { state } = useStore()
  const running = state.timer?.id === task.id && state.timer.day === day
  const now = useNow(running)
  const photo = usePhotos()?.find((p) => p.day === day)
  const [pop, setPop] = useState(false)

  const done = !!state.days[day]?.done.includes(task.id)
  const amount = task.kind === 'timer' ? minutesOf(state, day, task, now) : amountOf(state, day, task.id)
  const share = done ? 1 : task.kind === 'count' || task.kind === 'timer' ? Math.min(1, amount / task.goal) : 0
  const showPhoto = task.kind === 'photo' && done && photo
  const line = [progressText(state, day, task, now), task.detail].filter(Boolean).join(' · ')

  const press = () => {
    if (task.kind === 'check') { setPop(!done); update((s) => setDone(s, day, task.id, !done)) }
    else if (task.kind === 'count' && !done) { setPop(amount + task.step >= task.goal); update((s) => setAmount(s, day, task.id, amountOf(s, day, task.id) + task.step)) }
    else onOpen()
  }
  const badge = done
    ? <span className={`grid size-9 place-items-center rounded-full bg-white ${pop ? 'pop' : ''}`} style={{ color: 'var(--c)' }}><Check className="size-5" strokeWidth={3.2} aria-hidden="true" /></span>
    : task.kind === 'count' ? (amount > 0 ? null : <Badge solid><Plus className="size-5" strokeWidth={2.8} aria-hidden="true" /></Badge>)
      : task.kind === 'timer' ? <Badge solid>{running ? <Pause className="size-[18px]" fill="currentColor" strokeWidth={0} aria-hidden="true" /> : <Play className="ml-0.5 size-[18px]" fill="currentColor" strokeWidth={0} aria-hidden="true" />}</Badge>
        : task.kind === 'photo' ? <Badge solid><Plus className="size-5" strokeWidth={2.8} aria-hidden="true" /></Badge> : <Badge>{null}</Badge>
  const label = `${task.name}${line ? `, ${line}` : ''}${task.kind === 'count' && !done ? `. Add ${task.step} ${task.unit}` : ''}`

  return (
    <div className={`tile hue tile-press ${wide ? 'col-span-2' : ''}`} data-done={done || undefined} style={hue(task)}>
      {showPhoto && <><img src={photo.url} alt="" className="absolute inset-0 size-full object-cover" /><span className="absolute inset-0 bg-black/45" /></>}
      {!showPhoto && <span className="tile-fill" style={{ height: `${share * 100}%` }} />}
      <button
        type="button" onClick={press} aria-label={label}
        {...(task.kind === 'check' ? { role: 'checkbox', 'aria-checked': done } : {})}
        className={`relative flex size-full flex-col justify-between gap-4 rounded-[24px] p-4 text-left ${wide ? 'min-h-[112px]' : 'min-h-[148px]'}`}
      >
        <span className="flex w-full items-start justify-between">
          <span className="tile-icon"><TaskIcon task={task} className="size-9" strokeWidth={1.9} /></span>
          {badge}
        </span>
        <span>
          <span className="block font-sign text-name font-bold wrap-anywhere">{task.name}</span>
          {line && <span className="under mt-0.5 block text-note font-medium tabular-nums wrap-anywhere">{line}</span>}
        </span>
      </button>
      {task.kind === 'count' && !done && amount > 0 && (
        <button type="button" aria-label={`Take back ${task.step} ${task.unit} of ${task.name}`} onClick={() => update((s) => setAmount(s, day, task.id, amountOf(s, day, task.id) - task.step))} className="absolute top-2 right-2 grid size-12 place-items-center">
          <Badge><Minus className="size-5" strokeWidth={2.8} aria-hidden="true" /></Badge>
        </button>
      )}
    </div>
  )
}

/** Every task due on a day, as tappable tiles. */
export function DayTasks({ day }: { day: string }) {
  const { state } = useStore()
  const [openId, setOpenId] = useState<string | null>(null)
  const tasks = tasksFor(state, day)
  const singles = tasks.filter((t) => !isSet(t))
  const lone = singles.length % 2 ? singles[singles.length - 1] : null
  const open = tasks.find((t) => t.id === openId)
  if (!planFor(state, day).length) return <p className="card p-5 text-item text-soft">Nothing is scheduled for this day.</p>
  return (
    <>
      <div className="grid grid-cols-2 gap-3 [grid-auto-flow:dense]">
        {tasks.map((t) => isSet(t) ? <SetTile key={t.id} task={t} day={day} /> : <TaskTile key={t.id} task={t} day={day} wide={t === lone} onOpen={() => setOpenId(t.id)} />)}
      </div>
      {open && <TaskSheet task={open} day={day} onClose={() => setOpenId(null)} />}
    </>
  )
}
