import { useState } from 'react'
import { DAY_NAMES } from '../dates'
import { newTask } from '../defaults'
import { taskSummary } from '../format'
import { TaskEditor } from '../screens/TaskEditor'
import type { Task } from '../types'
import { hue } from './DayTasks'
import { TaskIcon } from './icons'
import { Switch } from './ui'

const describe = (t: Task) =>
  [taskSummary(t), t.days.length === 7 ? '' : t.days.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')].filter(Boolean).join(' · ')

/** An editable list of tasks. Deleted ones come back marked as archived. */
export function TaskList({ tasks, onChange }: { tasks: Task[]; onChange: (tasks: Task[]) => void }) {
  const [editing, setEditing] = useState<{ task: Task; isNew: boolean } | null>(null)
  const shown = tasks.filter((t) => !t.archived)
  const move = (id: string, by: -1 | 1) => {
    const next = [...tasks]
    const from = next.findIndex((t) => t.id === id)
    let to = from + by
    while (next[to]?.archived) to += by
    if (!next[to]) return
    ;[next[from], next[to]] = [next[to], next[from]]
    onChange(next)
  }
  return (
    <>
      <ul className="card divide-y divide-line overflow-hidden">
        {shown.map((t) => (
          <li key={t.id} className="flex items-center pr-3">
            <button type="button" aria-label={`Edit ${t.name}`} onClick={() => setEditing({ task: t, isNew: false })} className="flex min-h-[68px] min-w-0 flex-1 items-center gap-3.5 px-4 py-2.5 text-left active:bg-well">
              <span className={`grid size-11 shrink-0 place-items-center rounded-2xl text-white ${t.enabled ? '' : 'opacity-40'}`} style={{ ...hue(t), background: 'var(--c)' }}><TaskIcon task={t} className="size-6" /></span>
              <span className={`min-w-0 ${t.enabled ? '' : 'text-soft'}`}>
                <span className="block font-sign text-name font-semibold wrap-anywhere">{t.name}</span>
                {describe(t) && <span className="block text-note text-soft">{describe(t)}</span>}
              </span>
            </button>
            <Switch label={`Use ${t.name}`} checked={t.enabled} onChange={(enabled) => onChange(tasks.map((x) => (x.id === t.id ? { ...x, enabled } : x)))} />
          </li>
        ))}
        <li><button type="button" onClick={() => setEditing({ task: newTask(), isNew: true })} className="min-h-14 w-full text-item font-semibold active:bg-well">Add a task</button></li>
      </ul>
      {editing && (
        <TaskEditor
          {...editing} onClose={() => setEditing(null)}
          onSave={(task) => { onChange(editing.isNew ? [...tasks, task] : tasks.map((t) => (t.id === task.id ? task : t))); setEditing(null) }}
          onDelete={() => { onChange(tasks.map((t) => (t.id === editing.task.id ? { ...t, archived: true } : t))); setEditing(null) }}
          onMove={(by) => move(editing.task.id, by)}
        />
      )}
    </>
  )
}
