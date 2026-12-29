import { useRef, useState } from 'react'
import { PageTitle, Segmented, Switch } from '../components/ui'
import { DAY_NAMES, EVERY_DAY } from '../dates'
import { freshState } from '../defaults'
import { byCategory, parseState, settle } from '../logic'
import { update, useStore } from '../store'
import type { AppState, Habit, Theme } from '../types'
import { HabitEditor } from './HabitEditor'

const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

/** Only what differs from the usual: a target, or days off. */
const details = (h: Habit) =>
  [h.target, h.days.length === 7 ? '' : h.days.map((d) => DAY_NAMES[d].slice(0, 3)).join(', ')].filter(Boolean).join(' · ')

function CategoryName({ name }: { name: string }) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = () => {
    const next = draft?.trim()
    if (next && next !== name) update((s) => ({ ...s, habits: s.habits.map((h) => (h.category === name ? { ...h, category: next } : h)) }))
    setDraft(null)
  }
  if (draft !== null) return (
    <form className="mb-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); save() }}>
      <input autoFocus aria-label={`Rename ${name}`} className="field" maxLength={40} value={draft} onChange={(e) => setDraft(e.target.value)} />
      <button className="min-h-12 shrink-0 px-3 text-body font-semibold">Save</button>
    </form>
  )
  return (
    <div className="flex items-center justify-between gap-3 pl-4">
      <h3 className="text-body font-semibold text-soft wrap-anywhere">{name}</h3>
      <button type="button" aria-label={`Rename ${name}`} onClick={() => setDraft(name)} className="grid size-11 shrink-0 place-items-center rounded-full text-soft active:bg-well">
        <svg viewBox="0 0 20 20" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12.8 4.2l3 3L7 16l-3.6.6L4 13zM10.8 6.2l3 3" /></svg>
      </button>
    </div>
  )
}

async function exportBackup(state: AppState) {
  const file = new File([JSON.stringify(state, null, 2)], `daily-health-${state.openDay}.json`, { type: 'application/json' })
  // The share sheet is the reliable way to save a file from an iPhone home screen app.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return }
  }
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

function DataSection() {
  const { state, today } = useStore()
  const picker = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<AppState | null>(null)
  const [resetting, setResetting] = useState(false)

  const read = async (file?: File) => {
    if (!file) return
    let next: AppState | null = null
    try { next = parseState(JSON.parse(await file.text())) } catch { /* not JSON */ }
    setPending(next)
    setMessage(next ? '' : "That file isn't a backup from this app. Nothing was changed.")
  }
  const row = 'flex min-h-[52px] w-full items-center px-4 text-left text-item'
  return (
    <section className="mt-8" aria-label="Your data">
      <h2 className="mb-1 text-heading font-semibold tracking-tight">Your data</h2>
      <p className="mb-3 text-body text-soft">Everything is stored on this device only. Save a backup now and then, or to move to a new phone.</p>
      <div className="card divide-y divide-line overflow-hidden">
        <button type="button" className={`${row} active:bg-well`} onClick={() => exportBackup(state)}>Save a backup</button>
        <button type="button" className={`${row} active:bg-well`} onClick={() => picker.current?.click()}>Restore from a backup</button>
        <button type="button" className={`${row} text-alert active:bg-well`} onClick={() => setResetting(true)}>Erase everything</button>
      </div>
      <input ref={picker} type="file" accept="application/json,.json" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      {pending && (
        <Confirm
          text={`Replace what's here with this backup? It has ${pending.habits.length} habits and starts ${pending.startDay}.`} yes="Replace"
          onYes={() => { update(() => settle(pending, today)); setPending(null); setMessage('Backup restored.') }} onNo={() => setPending(null)}
        />
      )}
      {resetting && (
        <Confirm
          text="Erase all habits, history and streaks? This can't be undone." yes="Erase"
          onYes={() => { update((s) => ({ ...freshState(today), theme: s.theme })); setResetting(false); setMessage('Everything was erased.') }} onNo={() => setResetting(false)}
        />
      )}
      <p role="status" className="mt-3 px-1 text-body text-soft">{message}</p>
    </section>
  )
}

function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alertdialog" aria-label={text} className="card mt-3 p-4">
      <p className="text-body">{text}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" onClick={onNo} className="min-h-11 rounded-xl bg-well text-body font-medium">Cancel</button>
        <button type="button" onClick={onYes} className="min-h-11 rounded-xl border border-alert text-body font-medium text-alert">{yes}</button>
      </div>
    </div>
  )
}

export function Settings() {
  const { state } = useStore()
  const [editing, setEditing] = useState<{ habit: Habit; isNew: boolean } | null>(null)
  const groups = byCategory(state.habits)
  const add = () => setEditing({
    isNew: true,
    habit: { id: `habit-${Date.now().toString(36)}`, name: '', category: groups.at(-1)?.[0] ?? 'General', target: '', enabled: true, days: [...EVERY_DAY] },
  })

  return (
    <>
      <PageTitle>Settings</PageTitle>

      {!installed() && (
        <section className="card mb-8 flex gap-4 p-5" aria-label="Install">
          <img src="./icon-192.png" alt="" width="52" height="52" className="size-[52px] shrink-0 rounded-xl" />
          <div>
            <h2 className="text-item font-semibold tracking-tight">Add to your iPhone</h2>
            <p className="mt-1 text-body text-soft">Open this page in Safari, tap Share, then Add to Home Screen. Do this before you start tracking: the installed app keeps its own data, separate from Safari's.</p>
          </div>
        </section>
      )}

      <section aria-label="Habits">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-heading font-semibold tracking-tight">Habits</h2>
            {groups.length > 0 && <p className="text-body text-soft">Tap one to edit it.</p>}
          </div>
          <button type="button" onClick={add} className="min-h-11 shrink-0 rounded-full bg-ink px-5 text-body font-semibold text-page">Add habit</button>
        </div>
        {!groups.length && <p className="px-1 text-body text-soft">No habits yet. Add one to start your checklist.</p>}
        {groups.map(([category, habits]) => (
          <div key={category} className="mb-4">
            <CategoryName name={category} />
            <ul className="card divide-y divide-line overflow-hidden">
              {habits.map((h) => (
                <li key={h.id} className="flex items-center pr-2">
                  <button type="button" aria-label={`Edit ${h.name}`} onClick={() => setEditing({ habit: h, isNew: false })} className="min-h-14 min-w-0 flex-1 px-4 py-2 text-left active:bg-well">
                    <span className={`block text-item wrap-anywhere ${h.enabled ? '' : 'text-soft'}`}>{h.name}</span>
                    {details(h) && <span className="block text-body text-soft">{details(h)}</span>}
                  </button>
                  <Switch label={`Show ${h.name}`} checked={h.enabled} onChange={(enabled) => update((s) => ({ ...s, habits: s.habits.map((x) => (x.id === h.id ? { ...x, enabled } : x)) }))} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="mt-8" aria-label="Appearance">
        <h2 className="mb-3 text-heading font-semibold tracking-tight">Appearance</h2>
        <Segmented<Theme> label="Appearance" value={state.theme} onChange={(theme) => update((s) => ({ ...s, theme }))} options={[['system', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]} />
      </section>

      <DataSection />

      {editing && <HabitEditor {...editing} categories={[...new Set([...groups.map(([c]) => c), editing.habit.category])]} onClose={() => setEditing(null)} />}
    </>
  )
}
