import { addDays, daysApart, EVERY_DAY, weekStart, weekday } from './dates'
import { COLORS, type AppState, type Attempt, type Challenge, type Color, type DayRecord, type Kind, type Task } from './types'

export interface Score { done: number; total: number; percent: number; perfect: boolean }

const isDue = (t: Task, day: string) => t.enabled && !t.archived && t.days.includes(weekday(day))

/** Ids due on a day: the frozen plan for past days, the live task list otherwise. */
export const planFor = (s: AppState, day: string): string[] =>
  s.days[day]?.plan ?? s.tasks.filter((t) => isDue(t, day)).map((t) => t.id)

/** The tasks due on a day, in the user's order. */
export function tasksFor(s: AppState, day: string): Task[] {
  const plan = new Set(planFor(s, day))
  return s.tasks.filter((t) => plan.has(t.id))
}

export function scoreFor(s: AppState, day: string): Score {
  const plan = planFor(s, day)
  const finished = new Set(s.days[day]?.done)
  const done = plan.filter((id) => finished.has(id)).length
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
    days[d] = { ...days[d], done: days[d]?.done ?? [], plan: planFor(s, d) }
  }
  return { ...s, days, openDay: today }
}

const change = (s: AppState, day: string, part: Partial<DayRecord>): AppState => ({
  ...s, days: { ...s.days, [day]: { ...(s.days[day] ?? { done: [] }), ...part } },
})

export const setNote = (s: AppState, day: string, note: string) => change(s, day, { note: note || undefined })

export const amountOf = (s: AppState, day: string, id: string): number => s.days[day]?.amounts?.[id] ?? 0

/** Records an amount. Reaching the goal finishes the task; dropping below it reopens it. */
export function setAmount(s: AppState, day: string, id: string, amount: number): AppState {
  const task = s.tasks.find((t) => t.id === id)
  if (!task) return s
  const value = Math.max(0, Math.round(amount * 100) / 100)
  const done = (s.days[day]?.done ?? []).filter((x) => x !== id)
  if (value >= task.goal) done.push(id)
  return change(s, day, { done, amounts: { ...s.days[day]?.amounts, [id]: value } })
}

export function setDone(s: AppState, day: string, id: string, finished: boolean): AppState {
  const task = s.tasks.find((t) => t.id === id)
  if (task?.kind === 'count' || task?.kind === 'timer') {
    const next = setAmount(s, day, id, finished ? Math.max(task.goal, amountOf(s, day, id)) : 0)
    return next.timer?.id === id && next.timer.day === day ? { ...next, timer: null } : next
  }
  const done = (s.days[day]?.done ?? []).filter((x) => x !== id)
  return change(s, day, { done: finished ? [...done, id] : done })
}

/** Adding or removing a day's photo settles every photo task due that day. */
export const photoChanged = (s: AppState, day: string, has: boolean): AppState =>
  tasksFor(s, day).filter((t) => t.kind === 'photo').reduce((acc, t) => setDone(acc, day, t.id, has), s)

/** Minutes logged so far, including a running timer, and never more than the goal. */
export function minutesOf(s: AppState, day: string, task: Task, now: number): number {
  const running = s.timer?.id === task.id && s.timer.day === day ? Math.max(0, now - s.timer.since) / 60_000 : 0
  return running ? Math.min(task.goal, amountOf(s, day, task.id) + running) : amountOf(s, day, task.id)
}

export function stopTimer(s: AppState, now: number): AppState {
  const task = s.timer && s.tasks.find((t) => t.id === s.timer!.id)
  if (!s.timer || !task) return { ...s, timer: null }
  return { ...setAmount(s, s.timer.day, task.id, minutesOf(s, s.timer.day, task, now)), timer: null }
}

export const startTimer = (s: AppState, day: string, id: string, now: number): AppState =>
  ({ ...stopTimer(s, now), timer: { id, day, since: now } })

/** Stops a timer that has reached its goal, even if that happened while the app was closed. */
export function checkTimer(s: AppState, now: number): AppState {
  const task = s.timer && s.tasks.find((t) => t.id === s.timer!.id)
  if (!s.timer) return s
  return !task || minutesOf(s, s.timer.day, task, now) >= task.goal ? stopTimer(s, now) : s
}

export interface Cell {
  n: number
  /** null for days completed before tracking started here. */
  day: string | null
  state: 'done' | 'missed' | 'today' | 'ahead'
}

export interface Climb {
  challenge: Challenge
  /** Today's day number; 0 before the start. */
  day: number
  startsIn: number
  endDay: string
  cells: Cell[]
  done: number
  missedDays: string[]
  streak: number
  bestStreak: number
  /** More days missed than the rules allow. */
  broken: boolean
  finished: boolean
  /** 0 at the trailhead, 1 at the summit. Moves with every task finished today. */
  height: number
}

/** Everything about the challenge is worked out from the day records, so correcting a day corrects it all. */
export function climb(s: AppState, today: string): Climb | null {
  const c = s.challenge
  if (!c) return null
  const past = daysApart(c.startDay, today)
  const cells = Array.from({ length: c.length }, (_, i): Cell => {
    const n = i + 1
    if (n <= c.headStart) return { n, day: null, state: 'done' }
    const day = addDays(c.startDay, i - c.headStart)
    if (day > today) return { n, day, state: 'ahead' }
    const score = scoreFor(s, day)
    const complete = score.perfect || (score.total === 0 && day < today)
    return { n, day, state: complete ? 'done' : day === today ? 'today' : 'missed' }
  })
  let streak = 0
  let bestStreak = 0
  for (const cell of cells) {
    if (cell.state === 'done') bestStreak = Math.max(bestStreak, ++streak)
    else if (cell.state === 'missed') streak = 0
  }
  const done = cells.filter((x) => x.state === 'done').length
  const missedDays = cells.flatMap((x) => (x.state === 'missed' && x.day ? [x.day] : []))
  const broken = c.misses !== null && missedDays.length > c.misses
  const last = cells[cells.length - 1]
  const day = past < 0 ? 0 : Math.min(c.length, c.headStart + past + 1)
  const todayShare = scoreFor(s, today).percent / 100
  const over = last.day !== null && last.day < today
  return {
    challenge: c, day, startsIn: Math.max(0, -past), endDay: addDays(c.startDay, c.length - c.headStart - 1),
    cells, done, missedDays, streak, bestStreak, broken,
    finished: !broken && (last.state === 'done' || last.state === 'missed'),
    height: day === 0 ? 0 : over ? 1 : (day - 1 + todayShare) / c.length,
  }
}

const archive = (s: AppState, today: string, result: Attempt['result']): Attempt[] => {
  const c = climb(s, today)
  // A challenge that never began isn't an attempt.
  if (!c || c.day === 0) return s.attempts
  const { name, length, startDay } = c.challenge
  // Starting over hands today to the new attempt.
  const last = result === 'restarted' && today > startDay ? addDays(today, -1) : today
  return [...s.attempts, { name, length, startDay, endDay: c.endDay < last ? c.endDay : last, done: c.done, result }]
}

/** Back to day 1 with the same rules. Every past day stays in the history. */
export const restart = (s: AppState, today: string): AppState =>
  s.challenge ? { ...s, attempts: archive(s, today, 'restarted'), challenge: { ...s.challenge, startDay: today, headStart: 0 } } : s

export const endChallenge = (s: AppState, today: string): AppState =>
  ({ ...s, attempts: archive(s, today, climb(s, today)?.finished ? 'finished' : 'ended'), challenge: null })

/** Saves an edited task list, and checks what was already logged today against any new goals. */
export const editTasks = (s: AppState, today: string, tasks: Task[]): AppState =>
  tasks.filter((t) => (t.kind === 'count' || t.kind === 'timer') && amountOf(s, today, t.id) > 0)
    .reduce((acc, t) => setAmount(acc, today, t.id, amountOf(s, today, t.id)), { ...s, tasks })

/** Begins a challenge with a task list. Tasks left out are archived, so old days keep their names. */
export function begin(s: AppState, challenge: Challenge, tasks: Task[]): AppState {
  const kept = new Set(tasks.map((t) => t.id))
  const rest = s.tasks.filter((t) => !kept.has(t.id)).map((t) => ({ ...t, archived: true }))
  return { ...s, challenge, tasks: [...tasks.map((t) => ({ ...t, archived: undefined })), ...rest] }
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

export interface TaskStat { task: Task; done: number; due: number; percent: number; amount: number }

/** Per-task results over some days. Tasks that were never due are left out. */
export function taskStats(s: AppState, days: string[]): TaskStat[] {
  const tally = new Map(s.tasks.map((t) => [t.id, { done: 0, due: 0, amount: 0 }]))
  for (const d of days) {
    const finished = new Set(s.days[d]?.done)
    for (const id of planFor(s, d)) {
      const t = tally.get(id)
      if (!t) continue
      t.due++
      if (finished.has(id)) t.done++
      t.amount += amountOf(s, d, id)
    }
  }
  return s.tasks.flatMap((task) => {
    const t = tally.get(task.id)!
    return t.due ? [{ task, ...t, percent: Math.round((t.done / t.due) * 100) }] : []
  })
}

const DAY_KEY = /^\d{4}-\d{2}-\d{2}$/
const isDay = (v: unknown): v is string => typeof v === 'string' && DAY_KEY.test(v)
const isObject = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v)
const strings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string')
const count = (v: unknown, min: number, max: number): v is number => Number.isFinite(v) && (v as number) >= min && (v as number) <= max
const weekdays = (v: unknown) => Array.isArray(v) && v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)

interface OldHabit { id: string; name: string; category: string; target: string; enabled: boolean; days: number[] }

const OLD_LOOKS: Record<string, [string, Color]> = {
  gym: ['dumbbell', 'ember'], cardio: ['heart', 'rose'], stretching: ['stretch', 'teal'], protein: ['food', 'green'], read: ['book', 'violet'],
}

/** Version 1 was a plain habit list. The four water bottles become one counted task. */
function upgrade(raw: Record<string, unknown>): unknown {
  const habits = raw.habits as OldHabit[]
  const ok = Array.isArray(habits) && habits.every((h) =>
    isObject(h) && typeof h.id === 'string' && typeof h.name === 'string' && typeof h.enabled === 'boolean' && typeof h.target === 'string' && weekdays(h.days))
  if (!ok || !isObject(raw.days)) return null
  const isWater = (id: string) => /^water-\d$/.test(id)
  const bottles = habits.filter((h) => isWater(h.id))
  const inUse = bottles.filter((h) => h.enabled)
  const tasks: Task[] = []
  for (const h of habits) {
    if (isWater(h.id)) {
      if (h !== bottles[0]) continue
      const lead = inUse[0] ?? h
      tasks.push({ id: 'water', name: 'Water', icon: 'water', color: 'blue', kind: 'count', goal: inUse.length || bottles.length, unit: 'bottles', step: 1, detail: '', days: lead.days, enabled: inUse.length > 0 })
    } else {
      const [icon, color] = OLD_LOOKS[h.id] ?? ['star', 'slate']
      tasks.push({ id: h.id, name: h.name, icon, color, kind: 'check', goal: 1, unit: '', step: 1, detail: h.target, days: h.days, enabled: h.enabled })
    }
  }
  const days: Record<string, DayRecord> = {}
  for (const [day, r] of Object.entries(raw.days)) {
    if (!isObject(r) || !strings(r.done) || (r.plan !== undefined && !strings(r.plan))) return null
    const drunk = r.done.filter(isWater).length
    const wanted = r.plan ? r.plan.filter(isWater).length : inUse.length
    const done = r.done.filter((id) => !isWater(id))
    if (wanted && drunk >= wanted) done.push('water')
    days[day] = { done, ...(drunk ? { amounts: { water: drunk } } : {}) }
    if (r.plan) days[day].plan = [...(wanted ? ['water'] : []), ...r.plan.filter((id) => !isWater(id))]
  }
  return { ...raw, version: 2, tasks, days, challenge: null, attempts: [], timer: null }
}

/** Checks a stored or imported value, upgrading an older one; returns null if it isn't usable. */
export function parseState(input: unknown): AppState | null {
  if (!isObject(input)) return null
  const raw = input.version === 1 ? upgrade(input) : input
  if (!isObject(raw) || raw.version !== 2 || !isDay(raw.startDay) || !isDay(raw.openDay)) return null
  const { tasks, days, challenge: c, attempts, timer } = raw
  const kinds: Kind[] = ['check', 'count', 'timer', 'photo']
  const tasksOk = Array.isArray(tasks) && tasks.every((t) =>
    isObject(t) && ['id', 'name', 'icon', 'unit', 'detail'].every((k) => typeof t[k] === 'string') &&
    COLORS.includes(t.color as Color) && kinds.includes(t.kind as Kind) && typeof t.enabled === 'boolean' &&
    count(t.goal, 0.01, 1e6) && count(t.step, 0.01, 1e6) && weekdays(t.days))
  const daysOk = isObject(days) && Object.entries(days).every(([k, r]) =>
    isDay(k) && isObject(r) && strings(r.done) && (r.plan === undefined || strings(r.plan)) && (r.note === undefined || typeof r.note === 'string') &&
    (r.amounts === undefined || (isObject(r.amounts) && Object.values(r.amounts).every((n) => count(n, 0, 1e9)))))
  const challengeOk = c === null || (isObject(c) && typeof c.name === 'string' && isDay(c.startDay) && Number.isInteger(c.length) && count(c.length, 1, 999) &&
    Number.isInteger(c.headStart) && count(c.headStart, 0, (c.length as number) - 1) && (c.misses === null || count(c.misses, 0, 999)))
  const attemptsOk = Array.isArray(attempts) && attempts.every((a) =>
    isObject(a) && typeof a.name === 'string' && isDay(a.startDay) && isDay(a.endDay) && count(a.length, 1, 999) && count(a.done, 0, 999) &&
    ['finished', 'restarted', 'ended'].includes(a.result as string))
  if (!tasksOk || !daysOk || !challengeOk || !attemptsOk) return null
  const timerOk = isObject(timer) && typeof timer.id === 'string' && isDay(timer.day) && Number.isFinite(timer.since)
  const s = raw as unknown as AppState
  return {
    version: 2, tasks: s.tasks.map((t) => ({ ...t, days: t.days.length ? t.days : [...EVERY_DAY] })), days: s.days, startDay: s.startDay, openDay: s.openDay,
    challenge: s.challenge, attempts: s.attempts, timer: timerOk ? s.timer : null, theme: s.theme === 'light' || s.theme === 'dark' ? s.theme : 'system',
  }
}
