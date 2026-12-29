import { minutesOf } from './logic'
import type { AppState, Task } from './types'

export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
export const number = (n: number) => n.toLocaleString('en-US', { maximumFractionDigits: 2 })

export const clock = (minutes: number) => {
  const seconds = Math.max(0, Math.ceil(minutes * 60 - 0.001))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

/** The line under a task's name, e.g. "2 of 4 bottles". */
export function progressText(s: AppState, day: string, task: Task, now: number): string {
  if (task.kind === 'count') return `${number(s.days[day]?.amounts?.[task.id] ?? 0)} of ${number(task.goal)} ${task.unit}`
  if (task.kind === 'timer') {
    const done = minutesOf(s, day, task, now)
    if (s.timer?.id === task.id && s.timer.day === day) return `${clock(task.goal - done)} left`
    return done > 0 && done < task.goal ? `${number(Math.floor(done))} of ${number(task.goal)} min` : `${number(task.goal)} min`
  }
  return ''
}

/** What a task asks for, e.g. "128 oz" or "45 min, outdoors". */
export const taskSummary = (t: Task) =>
  [t.kind === 'count' ? `${number(t.goal)} ${t.unit}` : t.kind === 'timer' ? `${number(t.goal)} min` : t.kind === 'photo' ? 'One photo' : '', t.detail].filter(Boolean).join(' · ')
