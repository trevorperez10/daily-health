import { describe, expect, it } from 'vitest'
import { addDays, toKey, weekStart } from './dates'
import { freshState } from './defaults'
import { averageCompletion, habitRates, parseState, planFor, scoreFor, settle, streaks, toggle, trackedDays, weeklyTrend } from './logic'
import type { AppState } from './types'

const all = (s: AppState, day: string) => planFor(s, day).reduce((acc, id) => toggle(acc, day, id), s)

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
  it('counts nine default habits and toggles both ways', () => {
    let s = freshState('2026-12-28')
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 0, total: 9, percent: 0 })
    s = toggle(s, '2026-12-28', 'gym')
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 1, percent: 11 })
    s = toggle(s, '2026-12-28', 'gym')
    expect(scoreFor(s, '2026-12-28').done).toBe(0)
    expect(scoreFor(all(s, '2026-12-28'), '2026-12-28')).toMatchObject({ percent: 100, perfect: true })
  })
})

describe('day rollover', () => {
  it('starts a new day empty and keeps the old one', () => {
    let s = toggle(freshState('2026-12-28'), '2026-12-28', 'gym')
    s = settle(s, '2026-12-29')
    expect(scoreFor(s, '2026-12-29').done).toBe(0)
    expect(s.days['2026-12-28'].done).toEqual(['gym'])
  })
  it('fills in days the app was never opened', () => {
    const s = settle(freshState('2026-12-28'), '2027-01-02')
    expect(Object.keys(s.days)).toHaveLength(5)
    expect(scoreFor(s, '2026-12-30')).toMatchObject({ done: 0, total: 9 })
  })
  it('does not rewrite history when habits change or are deleted', () => {
    let s = settle(all(freshState('2026-12-28'), '2026-12-28'), '2026-12-29')
    s = { ...s, habits: s.habits.filter((h) => h.id !== 'gym') }
    s = { ...s, habits: [...s.habits, { ...s.habits[0], id: 'new' }] }
    expect(scoreFor(s, '2026-12-28')).toMatchObject({ done: 9, total: 9, perfect: true })
    expect(scoreFor(s, '2026-12-29').total).toBe(9)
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
    s = { ...s, habits: [{ ...s.habits[4], days: [1, 3] }] }
    s = all(s, '2026-12-28')
    s = settle(s, '2026-12-30')
    s = all(s, '2026-12-30')
    expect(streaks(s, '2026-12-30')).toEqual({ current: 2, longest: 2 })
  })
})

describe('statistics', () => {
  it('derives averages, weeks and habit rates from the records', () => {
    let s = all(freshState('2026-12-26'), '2026-12-26') // Saturday
    s = settle(s, '2026-12-28')
    s = toggle(s, '2026-12-28', 'read')
    const days = trackedDays(s, '2026-12-28')
    expect(days).toHaveLength(3)
    expect(averageCompletion(s, days)).toBe(Math.round((1 + 0 + 1 / 9) / 3 * 100))
    const weeks = weeklyTrend(s, '2026-12-28', 3)
    expect(weeks.map((w) => w.average)).toEqual([null, 100, 6])
    expect(habitRates(s, days).find((r) => r.habit.id === 'read')).toMatchObject({ done: 2, due: 3, percent: 67 })
  })
})

describe('saved data', () => {
  it('round-trips and rejects junk', () => {
    const s = settle(toggle(freshState('2026-12-28'), '2026-12-28', 'gym'), '2026-12-29')
    expect(parseState(JSON.parse(JSON.stringify(s)))).toEqual(s)
    for (const bad of [null, 1, {}, { ...s, habits: [{}] }, { ...s, days: { x: { done: [] } } }, { ...s, version: 2 }])
      expect(parseState(bad)).toBeNull()
  })
})
