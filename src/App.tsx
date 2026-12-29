import { useEffect, useState } from 'react'
import { Dashboard } from './screens/Dashboard'
import { Settings } from './screens/Settings'
import { Statistics } from './screens/Statistics'
import { useDayWatcher, useStore } from './store'
import type { Theme } from './types'

const TABS = [
  { id: 'dashboard', label: 'Dashboard', Screen: Dashboard, icon: <><circle cx="12" cy="12" r="8.5" /><path d="M8.3 12.3l2.6 2.6 4.9-5.6" /></> },
  { id: 'statistics', label: 'Statistics', Screen: Statistics, icon: <path d="M5 20v-7M12 20V4M19 20v-10" /> },
  { id: 'settings', label: 'Settings', Screen: Settings, icon: <><path d="M4 7.5h9M19 7.5h1M4 16.5h1M11 16.5h9" /><circle cx="16" cy="7.5" r="2.6" /><circle cx="8" cy="16.5" r="2.6" /></> },
]

const currentTab = () => TABS.find((t) => `#${t.id}` === location.hash) ?? TABS[0]

function useTab() {
  const [tab, setTab] = useState(currentTab)
  useEffect(() => {
    const change = () => { setTab(currentTab()); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return tab
}

function useTheme(theme: Theme) {
  useEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)')
    const apply = () => {
      const mode = theme === 'system' ? (dark.matches ? 'dark' : 'light') : theme
      document.documentElement.dataset.theme = mode
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', mode === 'dark' ? '#151617' : '#f6f6f3')
    }
    apply()
    dark.addEventListener('change', apply)
    return () => dark.removeEventListener('change', apply)
  }, [theme])
}

export default function App() {
  const { state, saveFailed } = useStore()
  const tab = useTab()
  useDayWatcher()
  useTheme(state.theme)
  return (
    <div className="font-sans text-ink">
      <main className="mx-auto max-w-[560px] px-4 pt-[calc(env(safe-area-inset-top)+20px)] pb-[calc(env(safe-area-inset-bottom)+104px)]">
        {saveFailed && <p role="alert" className="card mb-4 p-4 text-body text-alert">This browser isn't letting the app save, so changes will be lost when you close it. Turn off Private Browsing or free up some storage.</p>}
        <tab.Screen />
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 border-t border-line bg-card/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl">
        <ul className="mx-auto flex max-w-[560px]">
          {TABS.map((t) => (
            <li key={t.id} className="flex-1">
              <a href={`#${t.id}`} aria-current={t === tab ? 'page' : undefined} className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-note ${t === tab ? 'font-semibold text-ink' : 'font-medium text-soft'}`}>
                <svg viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth={t === tab ? 2.3 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{t.icon}</svg>
                {t.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
