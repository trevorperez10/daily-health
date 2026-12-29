import { useState } from 'react'
import { hue } from '../components/DayTasks'
import { ICONS, TaskIcon } from '../components/icons'
import { Segmented, Sheet } from '../components/ui'
import { DAY_LETTERS, DAY_NAMES, EVERY_DAY } from '../dates'
import { COLORS, type Kind, type Task } from '../types'

const KINDS: [Kind, string, string][] = [
  ['check', 'Tick', 'Tap once when it\'s done.'],
  ['count', 'Count', 'Add up to a goal, such as water or pages.'],
  ['timer', 'Timer', 'Time it, and it finishes by itself.'],
  ['photo', 'Photo', 'Take one photo a day.'],
]

interface Props { task: Task; isNew: boolean; onSave: (t: Task) => void; onDelete: () => void; onMove: (by: -1 | 1) => void; onClose: () => void }

export function TaskEditor({ task, isNew, onSave, onDelete, onMove, onClose }: Props) {
  const [draft, setDraft] = useState(task)
  const [goal, setGoal] = useState(task.kind === 'count' || task.kind === 'timer' ? String(task.goal) : '')
  const [step, setStep] = useState(String(task.step))
  const [confirm, setConfirm] = useState(false)
  const [specific, setSpecific] = useState(task.days.length < 7)
  const set = (part: Partial<Task>) => setDraft((d) => ({ ...d, ...part }))

  const measured = draft.kind === 'count' || draft.kind === 'timer'
  const amount = (text: string) => { const n = Number(text); return text.trim() && n >= 0.01 && n <= 1e6 ? n : null }
  const problem = !draft.name.trim() ? 'Give the task a name.'
    : measured && amount(goal) === null ? 'Set a goal above zero.'
      : draft.kind === 'count' && !draft.unit.trim() ? 'Say what you\'re counting, such as pages.'
        : draft.kind === 'count' && amount(step) === null ? 'Say how much one tap adds.'
          : !draft.days.length ? 'Pick at least one day.' : ''
  const save = () => onSave({
    ...draft, name: draft.name.trim(), detail: draft.detail.trim(),
    goal: measured ? amount(goal)! : 1, step: draft.kind === 'count' ? amount(step)! : 1,
    unit: draft.kind === 'count' ? draft.unit.trim() : draft.kind === 'timer' ? 'min' : '',
  })
  const label = 'mb-1.5 block text-body font-semibold'

  return (
    <Sheet title={isNew ? 'New task' : 'Edit task'} onClose={onClose}>
      <form noValidate className="grid gap-6" onSubmit={(e) => { e.preventDefault(); if (!problem) save() }}>
        <div className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-[18px] text-white" style={{ ...hue(draft), background: 'var(--c)' }}><TaskIcon task={draft} className="size-8" /></span>
          <input aria-label="Name" placeholder="Name" className="field !min-h-14 font-semibold" maxLength={40} autoComplete="off" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div>
          <p className={label}>How you track it</p>
          <Segmented<Kind>
            label="How you track it" value={draft.kind} options={KINDS.map(([k, text]) => [k, text])}
            onChange={(kind) => { set({ kind, unit: kind === 'count' && draft.unit === 'min' ? '' : draft.unit }); if (kind === 'timer' && !goal) setGoal('30') }}
          />
          <p className="mt-2 text-body text-soft">{KINDS.find(([k]) => k === draft.kind)![2]}</p>
          {measured && (
            <div className={`mt-3 grid gap-2 ${draft.kind === 'count' ? 'grid-cols-3' : ''}`}>
              <label className="text-note font-medium text-soft">{draft.kind === 'timer' ? 'Minutes' : 'Goal'}<input className="field mt-1 text-ink" inputMode="decimal" maxLength={7} value={goal} onChange={(e) => setGoal(e.target.value)} /></label>
              {draft.kind === 'count' && <>
                <label className="text-note font-medium text-soft">Unit<input className="field mt-1 text-ink" maxLength={12} autoComplete="off" autoCapitalize="none" placeholder="pages" value={draft.unit} onChange={(e) => set({ unit: e.target.value })} /></label>
                <label className="text-note font-medium text-soft">One tap adds<input className="field mt-1 text-ink" inputMode="decimal" maxLength={7} value={step} onChange={(e) => setStep(e.target.value)} /></label>
              </>}
            </div>
          )}
        </div>
        <div>
          <label className={label} htmlFor="task-detail">Detail <span className="font-normal text-soft">(optional)</span></label>
          <input id="task-detail" className="field" maxLength={40} autoComplete="off" placeholder="Outdoors, 150 g, no phone" value={draft.detail} onChange={(e) => set({ detail: e.target.value })} />
        </div>
        <div>
          <p className={label}>Color</p>
          <div className="grid grid-cols-8 gap-1.5">
            {COLORS.map((c) => (
              <button key={c} type="button" aria-label={c} aria-pressed={draft.color === c} onClick={() => set({ color: c })} className="grid aspect-square place-items-center rounded-full" style={{ boxShadow: draft.color === c ? 'inset 0 0 0 3px var(--ink)' : undefined }}>
                <span className="size-[72%] rounded-full" style={{ background: `var(--c-${c})` }} />
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className={label}>Icon</p>
          <div className="grid grid-cols-6 gap-1.5">
            {Object.entries(ICONS).map(([key, [, name]]) => (
              <button key={key} type="button" aria-label={name} aria-pressed={draft.icon === key} onClick={() => set({ icon: key })} className={`grid h-12 place-items-center rounded-[14px] ${draft.icon === key ? 'bg-ink text-page' : 'bg-well'}`}><TaskIcon task={{ icon: key }} className="size-6" /></button>
            ))}
          </div>
        </div>
        <div>
          <p className={label}>Repeats</p>
          <Segmented
            label="Repeats" value={specific ? 'some' : 'daily'} options={[['daily', 'Every day'], ['some', 'Specific days']]}
            onChange={(v) => { setSpecific(v === 'some'); if (v === 'daily') set({ days: [...EVERY_DAY] }) }}
          />
          {specific && (
            <div className="mt-3 grid grid-cols-7 gap-1.5">
              {EVERY_DAY.map((d) => {
                const on = draft.days.includes(d)
                return (
                  <button
                    key={d} type="button" aria-pressed={on} aria-label={DAY_NAMES[d]}
                    onClick={() => set({ days: on ? draft.days.filter((x) => x !== d) : [...draft.days, d].sort() })}
                    className={`h-11 rounded-xl text-body font-semibold ${on ? 'bg-ink text-page' : 'bg-well text-soft'}`}
                  >{DAY_LETTERS[d]}</button>
                )
              })}
            </div>
          )}
        </div>
        <div>
          {problem && <p role="status" className="mb-2 text-body text-soft">{problem}</p>}
          <button disabled={!!problem} className="go w-full">{isNew ? 'Add task' : 'Save task'}</button>
        </div>
      </form>
      {!isNew && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => onMove(-1)} className="quiet">Move up</button>
            <button type="button" onClick={() => onMove(1)} className="quiet">Move down</button>
          </div>
          {confirm && <p className="mt-4 text-body text-soft">It goes from today on. Past days keep it. To pause a task instead, switch it off.</p>}
          <button type="button" onClick={() => (confirm ? onDelete() : setConfirm(true))} className="mt-2 min-h-11 w-full text-body font-semibold text-alert">{confirm ? 'Yes, delete this task' : 'Delete task'}</button>
        </>
      )}
    </Sheet>
  )
}
