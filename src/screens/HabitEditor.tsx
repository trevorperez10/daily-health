import { useState } from 'react'
import { Segmented, Sheet, Switch } from '../components/ui'
import { DAY_LETTERS, DAY_NAMES, EVERY_DAY } from '../dates'
import { update } from '../store'
import type { AppState, Habit } from '../types'

const NEW = '__new__'

/** Moves a habit past its neighbour within the same category. */
function move(s: AppState, id: string, step: -1 | 1): AppState {
  const habits = [...s.habits]
  const from = habits.findIndex((h) => h.id === id)
  let to = from + step
  while (habits[to] && habits[to].category !== habits[from].category) to += step
  if (!habits[to]) return s
  ;[habits[from], habits[to]] = [habits[to], habits[from]]
  return { ...s, habits }
}

export function HabitEditor({ habit, isNew, categories, onClose }: { habit: Habit; isNew: boolean; categories: string[]; onClose: () => void }) {
  const [draft, setDraft] = useState(habit)
  const [newCategory, setNewCategory] = useState('')
  const [confirm, setConfirm] = useState(false)
  const [specific, setSpecific] = useState(habit.days.length < 7)
  const set = (part: Partial<Habit>) => setDraft({ ...draft, ...part })

  const category = (draft.category === NEW ? newCategory : draft.category).trim()
  const problem = !draft.name.trim() ? 'Give the habit a name.' : !category ? 'Name the new category.' : !draft.days.length ? 'Pick at least one day.' : ''

  const save = () => {
    const next: Habit = { ...draft, name: draft.name.trim(), target: draft.target.trim(), category }
    update((s) => ({ ...s, habits: isNew ? [...s.habits, next] : s.habits.map((h) => (h.id === next.id ? next : h)) }))
    onClose()
  }
  const remove = () => {
    update((s) => ({ ...s, habits: s.habits.filter((h) => h.id !== habit.id) }))
    onClose()
  }
  const label = 'mb-1.5 block text-[15px] font-medium'

  return (
    <Sheet title={isNew ? 'New habit' : 'Edit habit'} onClose={onClose}>
      <form noValidate className="grid gap-5" onSubmit={(e) => { e.preventDefault(); if (!problem) save() }}>
        <div>
          <label className={label} htmlFor="habit-name">Name</label>
          <input id="habit-name" className="field" maxLength={60} autoComplete="off" value={draft.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div>
          <label className={label} htmlFor="habit-target">Daily target <span className="font-normal text-soft">(optional)</span></label>
          <input id="habit-target" className="field" maxLength={40} autoComplete="off" placeholder="150 g, 45 min, 20 pages" value={draft.target} onChange={(e) => set({ target: e.target.value })} />
        </div>
        <div>
          <label className={label} htmlFor="habit-category">Category</label>
          <select id="habit-category" className="field" value={draft.category} onChange={(e) => set({ category: e.target.value })}>
            {categories.map((c) => <option key={c}>{c}</option>)}
            <option value={NEW}>New category…</option>
          </select>
          {draft.category === NEW && <input aria-label="New category name" className="field mt-2" maxLength={40} placeholder="Category name" value={newCategory} onChange={(e) => setNewCategory(e.target.value)} />}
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
                    className={`h-11 rounded-xl text-[15px] font-medium ${on ? 'bg-good text-on-good' : 'bg-well text-soft'}`}
                  >{DAY_LETTERS[d]}</button>
                )
              })}
            </div>
          )}
        </div>
        {!isNew && (
          <div className="flex items-center justify-between border-t border-line pt-3">
            <span className="text-[15px] font-medium">Show on the checklist</span>
            <Switch label="Show on the checklist" checked={draft.enabled} onChange={(enabled) => set({ enabled })} />
          </div>
        )}
        {problem && <p role="status" className="text-[15px] text-soft">{problem}</p>}
        <button disabled={!!problem} className="min-h-[52px] rounded-2xl bg-ink text-[17px] font-semibold text-page disabled:opacity-40">{isNew ? 'Add habit' : 'Save changes'}</button>
      </form>
      {!isNew && (
        <>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => update((s) => move(s, habit.id, -1))} className="min-h-11 rounded-xl bg-well text-[15px] font-medium">Move up</button>
            <button type="button" onClick={() => update((s) => move(s, habit.id, 1))} className="min-h-11 rounded-xl bg-well text-[15px] font-medium">Move down</button>
          </div>
          {confirm && <p className="mt-4 text-[15px] text-soft">Its own statistics will go. Past daily percentages stay the same. To pause a habit instead, turn it off.</p>}
          <button type="button" onClick={() => (confirm ? remove() : setConfirm(true))} className="mt-2 min-h-11 w-full text-[15px] font-medium text-alert">{confirm ? 'Yes, delete this habit' : 'Delete habit'}</button>
        </>
      )}
    </Sheet>
  )
}
