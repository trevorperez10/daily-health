import { useState } from 'react'
import { clock, number, progressText, taskSummary } from '../format'
import { amountOf, minutesOf, photoChanged, setAmount, setDone, startTimer, stopTimer } from '../logic'
import { removePhoto, savePhoto, usePhotos } from '../photos'
import { update, useNow, useStore } from '../store'
import type { Task } from '../types'
import { hue } from './DayTasks'
import { Sheet } from './ui'

function Dial({ share, children }: { share: number; children: React.ReactNode }) {
  return (
    <div className="relative mx-auto grid size-60 place-items-center">
      <svg viewBox="0 0 240 240" className="absolute inset-0 -rotate-90" fill="none" strokeWidth="18" aria-hidden="true">
        <circle cx="120" cy="120" r="108" stroke="var(--well)" />
        <circle cx="120" cy="120" r="108" stroke="var(--glyph-color)" strokeLinecap="round" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - share} opacity={share > 0 ? 1 : 0} style={{ transition: 'stroke-dashoffset .4s' }} />
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}

function Timer({ task, day }: { task: Task; day: string }) {
  const { state, today } = useStore()
  const running = state.timer?.id === task.id && state.timer.day === day
  const now = useNow(running)
  const minutes = minutesOf(state, day, task, now)
  const done = !!state.days[day]?.done.includes(task.id)
  return (
    <>
      <Dial share={Math.min(1, minutes / task.goal)}>
        <p className="font-sign text-[68px] leading-none font-bold tabular-nums">{done ? 'Done' : clock(task.goal - minutes)}</p>
        <p className="mt-1 text-body text-soft">{done ? `${number(Math.floor(minutes))} min logged` : `of ${number(task.goal)} min`}</p>
      </Dial>
      {!done && day === today && (
        <button type="button" className="go mt-6 w-full" onClick={() => update((s) => (running ? stopTimer(s, Date.now()) : startTimer(s, day, task.id, Date.now())))}>
          {running ? 'Pause' : minutes > 0 ? 'Resume' : 'Start'}
        </button>
      )}
      {running && <p className="mt-3 text-center text-body text-soft">It keeps counting if you lock your phone or leave the app.</p>}
    </>
  )
}

function Counter({ task, day }: { task: Task; day: string }) {
  const { state } = useStore()
  const amount = amountOf(state, day, task.id)
  const [draft, setDraft] = useState<string | null>(null)
  const add = (n: number) => { setDraft(null); update((s) => setAmount(s, day, task.id, amountOf(s, day, task.id) + n)) }
  return (
    <>
      <Dial share={Math.min(1, amount / task.goal)}>
        <p className="font-sign text-[68px] leading-none font-bold tabular-nums">{number(amount)}</p>
        <p className="mt-1 text-body text-soft">of {number(task.goal)} {task.unit}</p>
      </Dial>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <button type="button" className="quiet" disabled={!amount} onClick={() => add(-task.step)}>− {number(task.step)}</button>
        <button type="button" className="quiet" onClick={() => add(task.step)}>+ {number(task.step)}</button>
      </div>
      <label className="mt-4 block text-body font-medium">
        Exact amount
        <input
          className="field mt-1.5" inputMode="decimal" value={draft ?? String(amount)}
          onChange={(e) => { setDraft(e.target.value); const n = Number(e.target.value); if (e.target.value.trim() && Number.isFinite(n) && n >= 0 && n <= 1e6) update((s) => setAmount(s, day, task.id, n)) }}
          onBlur={() => setDraft(null)}
        />
      </label>
    </>
  )
}

export function PhotoPicker({ day, label, className }: { day: string; label: string; className: string }) {
  const [state, setState] = useState<'' | 'busy' | 'failed'>('')
  const pick = async (file?: File) => {
    if (!file) return
    setState('busy')
    try {
      await savePhoto(day, file)
      update((s) => photoChanged(s, day, true))
      setState('')
    } catch { setState('failed') }
  }
  return (
    <>
      <label className={`${className} grid place-items-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink`}>
        {state === 'busy' ? 'Saving…' : label}
        <input type="file" accept="image/*" className="sr-only" disabled={state === 'busy'} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
      </label>
      {state === 'failed' && <p role="alert" className="mt-2 text-center text-body text-alert">That photo couldn't be saved. Try another one, or free up some space.</p>}
    </>
  )
}

function PhotoDay({ day }: { day: string }) {
  const photo = usePhotos()?.find((p) => p.day === day)
  return (
    <>
      {photo && <img src={photo.url} alt="Progress photo" className="mx-auto mb-4 max-h-[52dvh] rounded-3xl object-contain" />}
      {!photo && <p className="mb-5 text-item text-soft">Same spot, same light, same pose makes changes easiest to see. Photos stay on this phone.</p>}
      <PhotoPicker day={day} label={photo ? 'Replace photo' : 'Take or choose a photo'} className={photo ? 'quiet' : 'go'} />
      {photo && <button type="button" className="mt-2 min-h-11 w-full text-body font-semibold text-alert" onClick={async () => { await removePhoto(day); update((s) => photoChanged(s, day, false)) }}>Remove photo</button>}
    </>
  )
}

/** The larger view of a task: a timer, an exact amount or a photo. */
export function TaskSheet({ task, day, onClose }: { task: Task; day: string; onClose: () => void }) {
  const { state } = useStore()
  const done = !!state.days[day]?.done.includes(task.id)
  const hasPhoto = usePhotos()?.some((p) => p.day === day)
  const started = done || !!progressText(state, day, task, 0) && amountOf(state, day, task.id) > 0
  return (
    <Sheet title={task.name} onClose={onClose}>
      <div className="hue" style={hue(task)}>
        {task.detail && <p className="-mt-2 mb-4 text-body text-soft">{taskSummary(task)}</p>}
        {task.kind === 'timer' && <Timer task={task} day={day} />}
        {task.kind === 'count' && <Counter task={task} day={day} />}
        {task.kind === 'photo' && <PhotoDay day={day} />}
        {!(task.kind === 'photo' && hasPhoto) && (
          <div className="mt-3 flex gap-2">
            {!done && <button type="button" className="quiet flex-1" onClick={() => { update((s) => setDone(s, day, task.id, true)); onClose() }}>{task.kind === 'photo' ? 'Tick off without a photo' : 'Mark as done'}</button>}
            {started && <button type="button" className="quiet flex-1" onClick={() => update((s) => setDone(s, day, task.id, false))}>Clear</button>}
          </div>
        )}
      </div>
    </Sheet>
  )
}
