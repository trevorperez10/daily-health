export interface Habit {
  id: string
  name: string
  category: string
  /** Free-text daily target shown under the name, e.g. "150 g" or "45 min". */
  target: string
  enabled: boolean
  /** Weekdays the habit is due, 0 = Sunday … 6 = Saturday. */
  days: number[]
}

export interface DayRecord {
  /** Ids of the habits ticked off that day. */
  done: string[]
  /**
   * Ids that were due that day. Written once the day is over, so editing
   * habits later never rewrites history. Absent while the day is current.
   */
  plan?: string[]
}

export type Theme = 'system' | 'light' | 'dark'

export interface AppState {
  version: 1
  habits: Habit[]
  days: Record<string, DayRecord>
  /** First day the app was used; statistics start here. */
  startDay: string
  /** The latest day the app was open on. Every earlier day has a frozen plan. */
  openDay: string
  theme: Theme
}
