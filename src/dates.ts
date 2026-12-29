/** Days are local calendar dates written as YYYY-MM-DD, never UTC timestamps. */
export const toKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`

export const fromKey = (key: string): Date => {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(y, m - 1, d)
}

/** Moves by calendar days, so 23- and 25-hour days (clock changes) are safe. */
export const addDays = (key: string, n: number): string => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

export const weekday = (key: string): number => fromKey(key).getDay()
export const weekStart = (key: string): string => addDays(key, -weekday(key))

export const format = (key: string, options: Intl.DateTimeFormatOptions): string =>
  fromKey(key).toLocaleDateString('en-US', options)

export const DAY_LETTERS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']
export const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
export const EVERY_DAY = [0, 1, 2, 3, 4, 5, 6]

/** Whole calendar days from `a` to `b`. Rounding absorbs clock changes. */
export const daysApart = (a: string, b: string): number =>
  Math.round((fromKey(b).getTime() - fromKey(a).getTime()) / 86_400_000)
