import { ChartColumn, Images, MountainSnow, SlidersHorizontal, type LucideIcon } from 'lucide-react'
import { useEffect, useState, type ComponentType } from 'react'
import { Photos } from './screens/Photos'
import { Plan } from './screens/Plan'
import { Progress } from './screens/Progress'
import { Today } from './screens/Today'
import { useDayWatcher, useStore, useTimerWatcher } from './store'
import type { Theme } from './types'

const TABS: { id: string; label: string; Screen: ComponentType; Icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', Screen: Today, Icon: MountainSnow },
  { id: 'progress', label: 'Progress', Screen: Progress, Icon: ChartColumn },
  { id: 'photos', label: 'Photos', Screen: Photos, Icon: Images },
  { id: 'plan', label: 'Plan', Screen: Plan, Icon: SlidersHorizontal },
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
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', mode === 'dark' ? '#0d1617' : '#e9efee')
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
  useTimerWatcher()
  useTheme(state.theme)
  // Today's picture runs to the top edge; the other screens stay clear of the status bar.
  return (
    <div className="font-sans text-ink">
      <main className={`mx-auto max-w-[560px] px-4 pb-[calc(env(safe-area-inset-bottom)+120px)] ${tab.id === 'today' ? '' : 'pt-[env(safe-area-inset-top)]'}`}>
        {saveFailed && <p role="alert" className="card my-4 p-4 text-body text-alert">This browser isn't letting the app save, so changes will be lost when you close it. Turn off Private Browsing or free up some storage.</p>}
        <tab.Screen />
      </main>
      <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-10 px-4 pb-[max(12px,env(safe-area-inset-bottom))]">
        <ul className="mx-auto flex max-w-[420px] rounded-[26px] bg-(--nav) p-1.5 text-[#eef4f2] shadow-[0_8px_30px_rgb(0_0_0/.28)]">
          {TABS.map(({ id, label, Icon }) => (
            <li key={id} className="flex-1">
              <a href={`#${id}`} aria-current={id === tab.id ? 'page' : undefined} className={`flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-[20px] text-[12px] font-semibold transition-colors ${id === tab.id ? 'bg-go text-on-go' : 'opacity-75'}`}>
                <Icon className="size-[22px]" strokeWidth={2.1} aria-hidden="true" />
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
