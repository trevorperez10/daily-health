import { useEffect, useSyncExternalStore } from 'react'
import { toKey } from './dates'
import { freshState } from './defaults'
import { parseState, settle } from './logic'
import type { AppState } from './types'

const STORAGE_KEY = 'daily-health'

export interface Snapshot { state: AppState; today: string; saveFailed: boolean }

function read(today: string): AppState {
  let text: string | null = null
  try {
    text = localStorage.getItem(STORAGE_KEY)
    if (text) {
      const saved = parseState(JSON.parse(text))
      if (saved) return saved
    }
  } catch { /* fall through to a fresh start */ }
  // Never throw away data we couldn't read: keep a copy beside the new state.
  if (text) try { localStorage.setItem(`${STORAGE_KEY}-unreadable`, text) } catch { /* storage blocked */ }
  return freshState(today)
}

function write(state: AppState): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    return true
  } catch {
    return false
  }
}

const firstDay = toKey(new Date())
const firstState = settle(read(firstDay), firstDay)
let snapshot: Snapshot = { state: firstState, today: firstDay, saveFailed: !write(firstState) }
const listeners = new Set<() => void>()

const publish = (next: Snapshot) => {
  snapshot = next
  listeners.forEach((l) => l())
}

/** Closes finished days and moves the app to the current date. */
export function refreshDay() {
  const today = toKey(new Date())
  if (today === snapshot.today) return
  const state = settle(snapshot.state, today)
  publish({ state, today, saveFailed: !write(state) })
}

export function update(change: (s: AppState) => AppState) {
  refreshDay()
  const state = change(snapshot.state)
  publish({ ...snapshot, state, saveFailed: !write(state) })
}

// Another tab or window saved: take its version so neither overwrites the other.
window.addEventListener('storage', (e) => {
  if (e.key === STORAGE_KEY && e.newValue) publish({ ...snapshot, state: read(snapshot.today) })
})

const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

export const useStore = (): Snapshot => useSyncExternalStore(subscribe, () => snapshot)

/** Keeps the date right while the app stays open past midnight or wakes up. */
export function useDayWatcher() {
  useEffect(() => {
    const timer = setInterval(refreshDay, 15_000)
    document.addEventListener('visibilitychange', refreshDay)
    window.addEventListener('focus', refreshDay)
    window.addEventListener('pageshow', refreshDay)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refreshDay)
      window.removeEventListener('focus', refreshDay)
      window.removeEventListener('pageshow', refreshDay)
    }
  }, [])
}
