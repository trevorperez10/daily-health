import { useRef, useState } from 'react'
import { ChallengeForm } from '../components/ChallengeForm'
import { TaskList } from '../components/TaskList'
import { Confirm, PageTitle, Segmented, Sheet } from '../components/ui'
import { format } from '../dates'
import { freshState } from '../defaults'
import { plural } from '../format'
import { climb, editTasks, endChallenge, parseState, restart, settle } from '../logic'
import { exportPhotos, photosIn, replacePhotos } from '../photos'
import { shareFile } from '../share'
import { update, useStore } from '../store'
import type { AppState, Challenge, Theme } from '../types'

const installed = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true

function EditChallenge({ challenge, onClose }: { challenge: Challenge; onClose: () => void }) {
  const { today } = useStore()
  const [draft, setDraft] = useState(challenge)
  return (
    <Sheet title="Edit challenge" onClose={onClose}>
      <ChallengeForm value={draft} today={today < challenge.startDay ? today : challenge.startDay} onChange={setDraft} />
      <button type="button" disabled={!draft.name.trim()} className="go mt-7 w-full" onClick={() => { update((s) => ({ ...s, challenge: { ...draft, name: draft.name.trim() } })); onClose() }}>Save challenge</button>
    </Sheet>
  )
}

function ChallengeCard() {
  const { state, today } = useStore()
  const [editing, setEditing] = useState(false)
  const [asking, setAsking] = useState<'restart' | 'end' | null>(null)
  const c = climb(state, today)
  if (!c) return (
    <section className="card p-5" aria-label="Challenge">
      <h2 className="font-sign text-heading font-bold">No challenge yet</h2>
      <p className="mt-1 mb-4 text-body text-soft">Pick a set of rules and a start date.</p>
      <a href="#today" className="go grid place-items-center">Set one up</a>
    </section>
  )
  const { challenge } = c
  const rule = challenge.misses === null ? 'Missed days are marked and you keep going' : challenge.misses === 0 ? 'A missed day means starting over' : `Up to ${plural(challenge.misses, 'missed day')} allowed`
  return (
    <section aria-label="Challenge">
      <div className="card p-5">
        <h2 className="font-sign text-heading font-bold wrap-anywhere">{challenge.name}</h2>
        <p className="mt-1 text-body text-soft">{challenge.length} days, {format(challenge.startDay, { month: 'short', day: 'numeric' })} to {format(c.endDay, { month: 'short', day: 'numeric', year: 'numeric' })}<br />{rule}</p>
        <div className="mt-4 grid grid-cols-3 gap-2">
          <button type="button" className="quiet !px-2" onClick={() => setEditing(true)}>Edit</button>
          <button type="button" className="quiet !px-2" onClick={() => setAsking('restart')}>Start over</button>
          <button type="button" className="quiet !px-2" onClick={() => setAsking('end')}>End it</button>
        </div>
      </div>
      {asking === 'restart' && <Confirm text="Make today day 1 again? This attempt and all its history are kept." yes="Start over" onNo={() => setAsking(null)} onYes={() => { update((s) => restart(s, today)); setAsking(null) }} />}
      {asking === 'end' && <Confirm text="End this challenge and set up a new one? Its history is kept." yes="End it" onNo={() => setAsking(null)} onYes={() => { update((s) => endChallenge(s, today)); setAsking(null); location.hash = '#today' }} />}
      {editing && <EditChallenge challenge={challenge} onClose={() => setEditing(false)} />}
    </section>
  )
}

async function exportBackup(state: AppState) {
  const text = JSON.stringify({ ...state, photos: await exportPhotos() })
  await shareFile(new File([text], `daily-health-${state.openDay}.json`, { type: 'application/json' }))
}

function DataSection() {
  const { state, today } = useStore()
  const picker = useRef<HTMLInputElement>(null)
  const [message, setMessage] = useState('')
  const [pending, setPending] = useState<{ state: AppState; photos: Record<string, string> } | null>(null)
  const [resetting, setResetting] = useState(false)

  const read = async (file?: File) => {
    if (!file) return
    let next: typeof pending = null
    try {
      const raw = JSON.parse(await file.text())
      const saved = parseState(raw)
      next = saved && { state: saved, photos: photosIn(raw) }
    } catch { /* not JSON */ }
    setPending(next)
    setMessage(next ? '' : "That file isn't a backup from this app. Nothing was changed.")
  }
  const row = 'flex min-h-[52px] w-full items-center px-4 text-left text-item'
  return (
    <section className="mt-8" aria-label="Your data">
      <h2 className="mb-1 px-1 font-sign text-heading font-bold">Your data</h2>
      <p className="mb-3 px-1 text-body text-soft">Everything, photos included, is stored on this device only. Save a backup now and then, or to move to a new phone.</p>
      <div className="card divide-y divide-line overflow-hidden">
        <button type="button" className={`${row} active:bg-well`} onClick={() => exportBackup(state)}>Save a backup</button>
        <button type="button" className={`${row} active:bg-well`} onClick={() => picker.current?.click()}>Restore from a backup</button>
        <button type="button" className={`${row} text-alert active:bg-well`} onClick={() => setResetting(true)}>Erase everything</button>
      </div>
      <input ref={picker} type="file" accept="application/json,.json" hidden onChange={(e) => { read(e.target.files?.[0]); e.target.value = '' }} />
      {pending && (
        <Confirm
          text={`Replace what's here with this backup? It has ${plural(Object.keys(pending.state.days).length, 'day')} and ${plural(Object.keys(pending.photos).length, 'photo')}.`} yes="Replace"
          onYes={async () => {
            setPending(null)
            try { await replacePhotos(pending.photos) } catch { setMessage("The photos in that backup couldn't be saved, so nothing was changed."); return }
            update(() => settle(pending.state, today))
            setMessage('Backup restored.')
          }} onNo={() => setPending(null)}
        />
      )}
      {resetting && (
        <Confirm
          text="Erase your challenge, history, notes and photos? This can't be undone." yes="Erase"
          onYes={() => { replacePhotos({}).catch(() => {}); update((s) => ({ ...freshState(today), theme: s.theme })); setResetting(false); setMessage('Everything was erased.') }} onNo={() => setResetting(false)}
        />
      )}
      <p role="status" className="mt-3 px-1 text-body text-soft">{message}</p>
    </section>
  )
}

export function Plan() {
  const { state, today } = useStore()
  return (
    <>
      <PageTitle>Plan</PageTitle>
      <ChallengeCard />

      <section className="mt-8" aria-label="Daily tasks">
        <h2 className="mb-1 px-1 font-sign text-heading font-bold">Daily tasks</h2>
        <p className="mb-3 px-1 text-body text-soft">Tap one to edit it. Changes apply from today, never to past days.</p>
        <TaskList tasks={state.tasks} onChange={(tasks) => update((s) => editTasks(s, today, tasks))} />
      </section>

      <section className="mt-8" aria-label="Appearance">
        <h2 className="mb-3 px-1 font-sign text-heading font-bold">Appearance</h2>
        <Segmented<Theme> label="Appearance" value={state.theme} onChange={(theme) => update((s) => ({ ...s, theme }))} options={[['system', 'Automatic'], ['light', 'Light'], ['dark', 'Dark']]} />
      </section>

      <DataSection />

      {!installed() && (
        <section className="card mt-8 flex gap-4 p-5" aria-label="Install">
          <img src="./icon-192.png" alt="" width="52" height="52" className="size-[52px] shrink-0 rounded-xl" />
          <div>
            <h2 className="font-sign text-name font-bold">Add to your iPhone</h2>
            <p className="mt-1 text-body text-soft">Open this page in Safari, tap Share, then Add to Home Screen. Do this before you start tracking: the installed app keeps its own data, separate from Safari's.</p>
          </div>
        </section>
      )}
    </>
  )
}
