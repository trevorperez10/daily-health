export type Kind = 'check' | 'count' | 'timer' | 'photo'

export const COLORS = ['blue', 'ember', 'amber', 'green', 'violet', 'rose', 'teal', 'slate'] as const
export type Color = (typeof COLORS)[number]

export interface Task {
  id: string
  name: string
  /** A key of ICONS; an unknown one falls back to a plain tick. */
  icon: string
  color: Color
  kind: Kind
  /** How much makes the task done: an amount for `count`, minutes for `timer`. */
  goal: number
  unit: string
  /** How much one tap adds to a `count`. */
  step: number
  /** Free text under the name, e.g. "Outdoors" or "150 g". */
  detail: string
  /** Weekdays the task is due, 0 = Sunday … 6 = Saturday. */
  days: number[]
  enabled: boolean
  /** Deleted by the user. Kept so past days can still name it. */
  archived?: boolean
}

export interface DayRecord {
  /** Ids of the tasks finished that day. */
  done: string[]
  /** Amounts logged towards counted and timed tasks. */
  amounts?: Record<string, number>
  note?: string
  /**
   * Ids that were due that day. Written once the day is over, so editing
   * tasks later never rewrites history. Absent while the day is current.
   */
  plan?: string[]
}

export interface Challenge {
  name: string
  length: number
  /** The first day tracked here. May be in the future. */
  startDay: string
  /** Days already completed before tracking started here. */
  headStart: number
  /** Missed days allowed before starting over; null means never start over. */
  misses: number | null
}

export interface Attempt {
  name: string
  length: number
  startDay: string
  endDay: string
  /** Days completed. */
  done: number
  result: 'finished' | 'restarted' | 'ended'
}

export type Theme = 'system' | 'light' | 'dark'

export interface AppState {
  version: 2
  tasks: Task[]
  days: Record<string, DayRecord>
  /** First day the app was used. */
  startDay: string
  /** The latest day the app was open on. Every earlier day has a frozen plan. */
  openDay: string
  challenge: Challenge | null
  attempts: Attempt[]
  /** A running timer. Time is worked out from `since`, so it survives closing the app. */
  timer: { id: string; day: string; since: number } | null
  theme: Theme
}
