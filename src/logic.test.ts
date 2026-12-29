import { describe, expect, it } from 'vitest'
import { addDays, toKey, weekStart } from './dates'
import { freshState, PRESETS } from './defaults'
import { amountOf, averageCompletion, begin, checkTimer, climb, editTasks, endChallenge, parseState, planFor, restart, scoreFor, setAmount, setDone, setNote, settle, startTimer, stopTimer, streaks, taskStats, trackedDays, weeklyTrend } from './logic'
import type { AppState, Challenge } from './types'

const all = (s: AppState, day: string) => planFor(s, day).reduce((acc, id) => setDone(acc, day, id, true), s)

describe('dates', () => {
  it('uses the local date late in the evening', () => {
    expect(toKey(new Date(2026, 11, 28, 23, 59))).toBe('2026-12-28')
  })
  it('steps over clock changes, months, years and leap days', () => {
    expect(addDays('2026-03-07', 1)).toBe('2026-03-08')
    expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
    expect(addDays('2026-11-01', 1)).toBe('2026-11-02')
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(weekStart('2026-12-28')).toBe('2026-12-27')
  })
})

describe('scores', () => {
  it('counts the default tasks and works both ways', () => {
    let s = freshState('2026-12-28')
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 0, total: 7, percent: 0 })
    s = setDone(s, '2026-12-28', 'gym', true)
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 1, percent: 14 })
    s = setDone(s, '2026-12-28', 'gym', false)
    expect(scoreFor(s, '2026-12-28').done).toBe(0)
    expect(scoreFor(all(s, '2026-12-28'), '2026-12-28')).toMatchObject({ percent: 100, perfect: true })
  })
})

describe('day rollover', () => {
  it('starts a new day empty and keeps the old one', () => {
    let s = setDone(freshState('2026-12-28'), '2026-12-28', 'gym', true)
    s = settle(s, '2026-12-29')
    expect(scoreFor(s, '2026-12-29').done).toBe(0)
    expect(s.days['2026-12-28'].done).toEqual(['gym'])
  })
  it('keeps amounts and notes when a day closes', () => {
    let s = setNote(setAmount(freshState('2026-12-28'), '2026-12-28', 'water', 2), '2026-12-28', 'Cold out')
    s = settle(s, '2026-12-29')
    expect(s.days['2026-12-28']).toMatchObject({ amounts: { water: 2 }, note: 'Cold out' })
  })
  it('fills in days the app was never opened', () => {
    const s = settle(freshState('2026-12-28'), '2027-01-02')
    expect(Object.keys(s.days)).toHaveLength(5)
    expect(scoreFor(s, '2026-12-30')).toMatchObject({ done: 0, total: 7 })
  })
  it('does not rewrite history when tasks change or are deleted', () => {
    let s = settle(all(freshState('2026-12-28'), '2026-12-28'), '2026-12-29')
    s = { ...s, tasks: s.tasks.filter((t) => t.id !== 'gym') }
    s = { ...s, tasks: [...s.tasks, { ...s.tasks[0], id: 'new' }] }
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 7, total: 7, perfect: true })
    expect(scoreFor(s, '2026-12-29').total).toBe(7)
  })
  it('ignores a clock that moves backwards', () => {
    const s = freshState('2026-12-28')
    expect(settle(s, '2026-12-27')).toBe(s)
  })
})

describe('streaks', () => {
  const run = (pattern: string, start = '2026-12-01') => {
    let s = freshState(start)
    ;[...pattern].forEach((c, i) => {
      const d = addDays(start, i)
      s = settle(s, d)
      if (c === 'x') s = all(s, d)
    })
    return streaks(s, addDays(start, pattern.length - 1))
  }
  it('counts current and longest', () => {
    expect(run('xxx.xx')).toEqual({ current: 2, longest: 3 })
    expect(run('.')).toEqual({ current: 0, longest: 0 })
  })
  it('is not broken by an unfinished today', () => {
    expect(run('xx.')).toEqual({ current: 2, longest: 2 })
    expect(run('xx..')).toEqual({ current: 0, longest: 2 })
  })
  it('skips days with nothing due', () => {
    let s = freshState('2026-12-28') // Monday
    s = { ...s, tasks: [{ ...s.tasks[1], days: [1, 3] }] }
    s = all(s, '2026-12-28')
    s = settle(s, '2026-12-30')
    s = all(s, '2026-12-30')
    expect(streaks(s, '2026-12-30')).toEqual({ current: 2, longest: 2 })
  })
})

describe('statistics', () => {
  it('derives averages, weeks and task results from the records', () => {
    let s = all(freshState('2026-12-26'), '2026-12-26') // Saturday
    s = settle(s, '2026-12-28')
    s = setDone(s, '2026-12-28', 'read', true)
    const days = trackedDays(s, '2026-12-28')
    expect(days).toHaveLength(3)
    expect(averageCompletion(s, days)).toBe(Math.round((1 + 0 + 1 / 7) / 3 * 100))
    const weeks = weeklyTrend(s, '2026-12-28', 3)
    expect(weeks.map((w) => w.average)).toEqual([null, 100, 7])
    expect(taskStats(s, days).find((r) => r.task.id === 'read')).toMatchObject({ done: 2, due: 3, percent: 67, amount: 20 })
  })
})

describe('saved data', () => {
  it('round-trips and rejects junk', () => {
    const s = settle(setDone(freshState('2026-12-28'), '2026-12-28', 'gym', true), '2026-12-29')
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s)
    for (const bad of [null, 1, {}, { ...s, tasks: [{}] }, { ...s, days: { x: { done: [] } } }, { ...s, version: 3 }, { ...s, challenge: { name: 'x' } }])
      expect(parseState(bad)).toBeNull()
  })
})

describe('counting and timing', () => {
  const day = '2026-12-28'
  it('finishes a counted task at its goal and reopens it below', () => {
    let s = freshState(day)
    for (let i = 1; i <= 4; i++) s = setAmount(s, day, 'water', i)
    expect(s.days[day].done).toEqual(['water'])
    s = setAmount(s, day, 'water', 3)
    expect(s.days[day].done).toEqual([])
    expect(amountOf(setAmount(s, day, 'water', -2), day, 'water')).toBe(0)
  })
  it('checks today again when a goal changes', () => {
    let s = setAmount(freshState(day), day, 'read', 10)
    const goal = (n: number) => s.tasks.map((t) => (t.id === 'read' ? { ...t, goal: n } : t))
    s = editTasks(s, day, goal(20))
    expect(s.days[day].done).toEqual([])
    expect(editTasks(s, day, goal(5)).days[day].done).toEqual(['read'])
  })
  it('keeps timing while the app is closed, and stops at the goal', () => {
    const minute = 60_000
    let s = startTimer(freshState(day), day, 'stretching', 0)
    s = checkTimer(s, 4 * minute)
    expect(s.timer).not.toBeNull()
    s = stopTimer(s, 4 * minute)
    expect(amountOf(s, day, 'stretching')).toBe(4)
    s = checkTimer(startTimer(s, day, 'stretching', 0), 500 * minute)
    expect(s.timer).toBeNull()
    expect(amountOf(s, day, 'stretching')).toBe(10)
    expect(s.days[day].done).toEqual(['stretching'])
  })
  it('credits a timer that runs past midnight to the day it started', () => {
    let s = startTimer(freshState(day), day, 'stretching', 0)
    s = checkTimer(settle(s, '2026-12-29'), 60 * 60_000)
    expect(s.days[day].done).toEqual(['stretching'])
    expect(scoreFor(s, '2026-12-29').done).toBe(0)
  })
})

describe('the challenge', () => {
  const start = '2026-12-01'
  /** x = finished day, . = missed or unfinished day; the last character is today. */
  const run = (pattern: string, part: Partial<Challenge> = {}) => {
    let s = begin(freshState(start), { name: 'Test', length: 75, startDay: start, headStart: 0, misses: 0, ...part }, freshState(start).tasks)
    let day = start
    ;[...pattern].forEach((c, i) => {
      day = addDays(start, i)
      s = settle(s, day)
      if (c === 'x') s = all(s, day)
    })
    return { s, today: day, c: climb(s, day)! }
  }
  it('counts days and doesn\'t punish an unfinished today', () => {
    expect(run('xxx.').c).toMatchObject({ day: 4, done: 3, streak: 3, broken: false, finished: false, endDay: '2027-02-13' })
    expect(run('xxx.').c.cells).toHaveLength(75)
  })
  it('breaks only when more days are missed than the rules allow', () => {
    expect(run('x.x').c.broken).toBe(true)
    expect(run('x.x', { misses: 1 }).c.broken).toBe(false)
    expect(run('x..x', { misses: 1 }).c.broken).toBe(true)
    expect(run('x...x', { misses: null }).c).toMatchObject({ broken: false, streak: 1, bestStreak: 1 })
  })
  it('is repaired by finishing the missed day', () => {
    const { s, today } = run('x..')
    expect(climb(all(s, '2026-12-02'), today)).toMatchObject({ broken: false, day: 3, done: 2, streak: 2 })
  })
  it('restarts at day 1, keeping history and today\'s ticks', () => {
    const { s, today } = run('xx.x')
    const next = restart(s, today)
    expect(climb(next, today)).toMatchObject({ day: 1, done: 1, broken: false })
    expect(next.attempts).toMatchObject([{ done: 3, result: 'restarted', startDay: start }])
    expect(scoreFor(next, start).perfect).toBe(true)
  })
  it('counts days done before tracking started', () => {
    expect(run('x.', { headStart: 20 }).c).toMatchObject({ day: 22, done: 21, streak: 21, endDay: '2027-01-24' })
  })
  it('waits for a start date in the future', () => {
    const { s } = run('.', { startDay: '2027-01-01' })
    expect(climb(s, start)).toMatchObject({ day: 0, startsIn: 31, broken: false, height: 0 })
    expect(endChallenge(s, start).attempts).toEqual([])
  })
  it('finishes on the last day, or once it has passed', () => {
    expect(run('xx.', { length: 3 }).c).toMatchObject({ finished: false })
    const { s, today, c } = run('xxx', { length: 3 })
    expect(c).toMatchObject({ finished: true, height: 1, done: 3 })
    expect(endChallenge(s, today)).toMatchObject({ challenge: null, attempts: [{ result: 'finished', done: 3 }] })
    expect(run('xxx..', { length: 3 }).c).toMatchObject({ finished: true, day: 3, height: 1 })
    expect(run('xx..', { length: 3 }).c).toMatchObject({ finished: false, broken: true })
    expect(run('xx..', { length: 3, misses: null }).c).toMatchObject({ finished: true, done: 2 })
  })
  it('keeps the names of tasks a new list leaves out', () => {
    const { s } = run('x')
    const next = begin(s, s.challenge!, PRESETS[1].tasks())
    expect(next.tasks.find((t) => t.id === 'gym')).toMatchObject({ archived: true })
    expect(planFor(next, '2026-12-02')).not.toContain('gym')
  })
  it('gives every preset valid tasks', () => {
    for (const p of PRESETS) expect(parseState({ ...freshState(start), tasks: p.tasks() })).not.toBeNull()
  })
})

describe('upgrading version 1', () => {
  const habit = (id: string, name: string, enabled = true) => ({ id, name, category: 'x', target: id === 'gym' ? '45 min' : '', enabled, days: [0, 1, 2, 3, 4, 5, 6] })
  const old = {
    version: 1, theme: 'dark', startDay: '2026-12-26', openDay: '2026-12-28',
    habits: [...[1, 2, 3, 4].map((n) => habit(`water-${n}`, `Drink water bottle #${n}`)), habit('gym', 'Gym / Strength Training'), habit('mine', 'Floss')],
    days: {
      '2026-12-26': { done: ['water-1', 'water-2', 'water-3', 'water-4', 'gym', 'mine'], plan: ['water-1', 'water-2', 'water-3', 'water-4', 'gym', 'mine'] },
      '2026-12-27': { done: ['water-2', 'mine'], plan: ['water-1', 'water-2', 'water-3', 'water-4', 'gym', 'mine'] },
      '2026-12-28': { done: ['water-1', 'water-2', 'gym'] },
    },
  }
  it('keeps every day, tick and custom habit', () => {
    const s = parseState(old)!
    expect(s.tasks.map((t) => t.id)).toEqual(['water', 'gym', 'mine'])
    expect(s.tasks[0]).toMatchObject({ kind: 'count', goal: 4 })
    expect(s.tasks[1]).toMatchObject({ name: 'Gym / Strength Training', detail: '45 min' })
    expect(scoreFor(s, '2026-12-26')).toMatchObject({ perfect: true, total: 3 })
    expect(scoreFor(s, '2026-12-27')).toMatchObject({ done: 1, total: 3 })
    expect(amountOf(s, '2026-12-28', 'water')).toBe(2)
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 1, total: 3 })
    expect(s.theme).toBe('dark')
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })
})
