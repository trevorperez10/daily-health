import { addDays, weekStart, weekday } from './dates'
import type { AppState, Habit } from './types'

export interface Score { done: number; total: number; percent: number; perfect: boolean }

const isDue = (h: Habit, day: string) => h.enabled && h.days.includes(weekday(day))

/** Ids due on a day: the frozen plan for past days, the live habit list otherwise. */
export const planFor = (s: AppState, day: string): string[] =>
  s.days[day]?.plan ?? s.habits.filter((h) => isDue(h, day)).map((h) => h.id)

export function scoreFor(s: AppState, day: string): Score {
  const plan = planFor(s, day)
  const ticked = new Set(s.days[day]?.done)
  const done = plan.filter((id) => ticked.has(id)).length
  const total = plan.length
  // Rounding must never show 100% on an unfinished day.
  const percent = total === 0 ? 0 : done === total ? 100 : Math.min(99, Math.round((done / total) * 100))
  return { done, total, percent, perfect: total > 0 && done === total }
}

/**
 * Closes every day before `today` by storing what was due on it. Habits can
 * only change while the app is open, so the current list is the right one for
 * any day that passed since it was last opened.
 */
export function settle(s: AppState, today: string): AppState {
  if (today <= s.openDay) return s
  const days = { ...s.days }
  for (let d = s.openDay; d < today; d = addDays(d, 1)) {
    days[d] = { done: days[d]?.done ?? [], plan: planFor(s, d) }
  }
  return { ...s, days, openDay: today }
}

export function toggle(s: AppState, day: string, id: string): AppState {
  const record = s.days[day] ?? { done: [] }
  const done = record.done.includes(id) ? record.done.filter((x) => x !== id) : [...record.done, id]
  return { ...s, days: { ...s.days, [day]: { ...record, done } } }
}

const daysBetween = (from: string, to: string): string[] => {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/** Every tracked day in a window, oldest first. */
export const trackedDays = (s: AppState, today: string, last?: number): string[] => {
  const from = last ? addDays(today, 1 - last) : s.startDay
  return daysBetween(from > s.startDay ? from : s.startDay, today)
}

/**
 * Runs of perfect days. A day with nothing due neither adds to a streak nor
 * breaks it, and today only counts once it is finished.
 */
export function streaks(s: AppState, today: string): { current: number; longest: number } {
  let run = 0
  let longest = 0
  for (const d of trackedDays(s, today)) {
    const score = scoreFor(s, d)
    if (score.total === 0) continue
    if (score.perfect) longest = Math.max(longest, ++run)
    else if (d !== today) run = 0
  }
  return { current: run, longest }
}

/** Mean daily completion over the given days; null when nothing was due. */
export function averageCompletion(s: AppState, days: string[]): number | null {
  const scores = days.map((d) => scoreFor(s, d)).filter((x) => x.total > 0)
  if (!scores.length) return null
  return Math.round((scores.reduce((sum, x) => sum + x.done / x.total, 0) / scores.length) * 100)
}

export const perfectDays = (s: AppState, days: string[]): number =>
  days.filter((d) => scoreFor(s, d).perfect).length

export interface Week { start: string; average: number | null }

/** The last `count` calendar weeks (Sunday first), oldest first. */
export function weeklyTrend(s: AppState, today: string, count = 8): Week[] {
  const thisWeek = weekStart(today)
  return Array.from({ length: count }, (_, i) => {
    const start = addDays(thisWeek, (i - count + 1) * 7)
    const days = daysBetween(start, addDays(start, 6)).filter((d) => d >= s.startDay && d <= today)
    return { start, average: averageCompletion(s, days) }
  })
}

export interface HabitRate { habit: Habit; done: number; due: number; percent: number }

export function habitRates(s: AppState, days: string[]): HabitRate[] {
  const tally = new Map(s.habits.map((h) => [h.id, { done: 0, due: 0 }]))
  for (const d of days) {
    const ticked = new Set(s.days[d]?.done)
    for (const id of planFor(s, d)) {
      const t = tally.get(id)
      if (!t) continue
      t.due++
      if (ticked.has(id)) t.done++
    }
  }
  return s.habits.flatMap((habit) => {
    const { done, due } = tally.get(habit.id)!
    return due ? [{ habit, done, due, percent: Math.round((done / due) * 100) }] : []
  })
}

/** Groups habits by category, in the order each category first appears. */
export function byCategory(habits: Habit[]): [string, Habit[]][] {
  const groups = new Map<string, Habit[]>()
  for (const h of habits) groups.set(h.category, [...(groups.get(h.category) ?? []), h])
  return [...groups]
}

/** Checks a stored or imported value; returns null if it isn't usable. */
export function parseState(raw: unknown): AppState | null {
  const s = raw as AppState
  const key = /^\d{4}-\d{2}-\d{2}$/
  const strings = (v: unknown) => Array.isArray(v) && v.every((x) => typeof x === 'string')
  if (!s || typeof s !== 'object' || s.version !== 1) return null
  if (!key.test(s.startDay) || !key.test(s.openDay) || !Array.isArray(s.habits)) return null
  if (!s.days || typeof s.days !== 'object') return null
  const habitsOk = s.habits.every((h) =>
    h && typeof h.id === 'string' && typeof h.name === 'string' && typeof h.category === 'string' &&
    typeof h.target === 'string' && typeof h.enabled === 'boolean' &&
    Array.isArray(h.days) && h.days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  const daysOk = Object.entries(s.days).every(([k, r]) =>
    key.test(k) && r && strings(r.done) && (r.plan === undefined || strings(r.plan)))
  if (!habitsOk || !daysOk) return null
  return { ...s, theme: ['light', 'dark'].includes(s.theme) ? s.theme : 'system' }
}
