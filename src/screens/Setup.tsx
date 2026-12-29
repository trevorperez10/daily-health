import { useState } from 'react'
import { ChallengeForm } from '../components/ChallengeForm'
import { hue } from '../components/DayTasks'
import { TaskIcon } from '../components/icons'
import { Mountain } from '../components/Mountain'
import { TaskList } from '../components/TaskList'
import { myTasks, PRESETS } from '../defaults'
import { begin } from '../logic'
import { hourOf } from '../scene'
import { update, useStore } from '../store'
import type { Challenge, Task } from '../types'

export function Setup() {
  const { state, today } = useStore()
  // "My 75" is whatever list you already have, with a photo task offered if it lacks one.
  const [mine] = useState((): Task[] => {
    const own = state.tasks.filter((t) => !t.archived)
    if (!own.length) return myTasks()
    return own.some((t) => t.kind === 'photo') ? own : [...own, myTasks().find((t) => t.kind === 'photo')!]
  })
  const listFor = (id: string) => (id === 'mine' ? mine : PRESETS.find((p) => p.id === id)!.tasks())
  const [picked, setPicked] = useState('mine')
  const [tasks, setTasks] = useState(mine)
  const [challenge, setChallenge] = useState<Challenge>({ name: PRESETS[0].name, length: 75, startDay: today, headStart: 0, misses: 0 })
  const pick = (id: string) => {
    const p = PRESETS.find((x) => x.id === id)!
    setPicked(id)
    setTasks(listFor(id))
    setChallenge((c) => ({ ...c, name: p.name, misses: p.misses, length: 75, headStart: Math.min(c.headStart, 74) }))
  }
  const active = tasks.filter((t) => t.enabled && !t.archived)
  const problem = !challenge.name.trim() ? 'Give the challenge a name.' : !active.length ? 'Switch on at least one task.' : ''

  return (
    <>
      <header className="relative -mx-4 h-[360px] overflow-hidden text-white sm:mt-4 sm:h-[480px] sm:rounded-t-[32px]">
        <Mountain height={0} hour={hourOf(new Date().getHours())} label="A mountain with a trail to the summit" />
        <h1 className="relative max-w-[230px] px-5 pt-[calc(env(safe-area-inset-top)+20px)] font-sign text-title font-bold">Pick your mountain</h1>
      </header>
      <p className="mb-4 px-1 pt-2 text-item text-soft">Start from a set of rules, then change anything you like.</p>

      <div className="grid gap-3" role="group" aria-label="Rules">
        {PRESETS.map((p) => (
          <button key={p.id} type="button" aria-pressed={picked === p.id} onClick={() => pick(p.id)} className={`card p-5 text-left ${picked === p.id ? 'outline-3 -outline-offset-3 outline-go' : ''}`}>
            <span className="block font-sign text-heading font-bold">{p.name}</span>
            <span className="mt-0.5 block text-body text-soft">{p.id === 'mine' ? `Your list: ${mine.map((t) => t.name).join(', ')}.` : p.summary}</span>
            <span className="mt-3.5 flex flex-wrap gap-1.5" aria-hidden="true">
              {listFor(p.id).map((t) => <span key={t.id} className="grid size-9 place-items-center rounded-xl text-white" style={{ ...hue(t), background: 'var(--c)' }}><TaskIcon task={t} className="size-5" /></span>)}
            </span>
          </button>
        ))}
      </div>
      {picked === 'hard' && <p className="mt-3 px-1 text-body text-soft">Two workouts and a gallon of water a day is a lot. If you have a health condition, ask a doctor first.</p>}

      <h2 className="mt-9 mb-3 px-1 font-sign text-heading font-bold">Your rules</h2>
      <div className="card p-5"><ChallengeForm value={challenge} today={today} onChange={setChallenge} /></div>

      <h2 className="mt-9 mb-1 px-1 font-sign text-heading font-bold">Daily tasks</h2>
      <p className="mb-3 px-1 text-body text-soft">Tap one to change its goal, color or days.</p>
      <TaskList tasks={tasks} onChange={setTasks} />

      <button type="button" disabled={!!problem} className="go mt-7 w-full" onClick={() => { update((s) => begin(s, { ...challenge, name: challenge.name.trim() }, tasks.filter((t) => !t.archived))); window.scrollTo(0, 0) }}>
        {challenge.startDay > today ? 'Set my start date' : challenge.headStart ? `Continue from day ${challenge.headStart + 1}` : 'Start day 1'}
      </button>
      {problem && <p role="status" className="mt-2 text-center text-body text-soft">{problem}</p>}
    </>
  )
}
