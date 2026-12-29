import { useState } from 'react'
import { DaySheet } from '../components/DaySheet'
import { PhotoPicker } from '../components/TaskSheet'
import { PageTitle } from '../components/ui'
import { format } from '../dates'
import { climb } from '../logic'
import { usePhotos, type Photo } from '../photos'
import { useStore } from '../store'

function Compare({ photos, name }: { photos: Photo[]; name: (day: string) => string }) {
  const [a, setA] = useState(photos[0].day)
  const [b, setB] = useState(photos[photos.length - 1].day)
  const [split, setSplit] = useState(50)
  const before = photos.find((p) => p.day === a) ?? photos[0]
  const after = photos.find((p) => p.day === b) ?? photos[photos.length - 1]
  const choose = (label: string, value: string, set: (v: string) => void) => (
    <label className="min-w-0 text-note font-medium text-soft">{label}
      <select className="field mt-1 text-ink" value={value} onChange={(e) => set(e.target.value)}>{photos.map((p) => <option key={p.day} value={p.day}>{name(p.day)}</option>)}</select>
    </label>
  )
  return (
    <section className="card mb-4 p-3" aria-label="Before and after">
      <div className="relative aspect-[3/4] touch-pan-y overflow-hidden rounded-[18px] bg-well select-none">
        <img src={after.url} alt={`After, ${name(after.day)}`} className="absolute inset-0 size-full object-cover" />
        <img src={before.url} alt={`Before, ${name(before.day)}`} className="absolute inset-0 size-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />
        <span className="absolute bottom-3 left-3 rounded-full bg-black/60 px-3 py-1 font-sign text-item font-bold text-white">{name(before.day)}</span>
        <span className="absolute right-3 bottom-3 rounded-full bg-black/60 px-3 py-1 font-sign text-item font-bold text-white">{name(after.day)}</span>
        <span className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-white" style={{ left: `${split}%` }}>
          <span className="absolute top-1/2 left-1/2 grid size-11 -translate-1/2 place-items-center rounded-full bg-white text-black shadow-lg">
            <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M7 5l-5 5 5 5M13 5l5 5-5 5" /></svg>
          </span>
        </span>
        <input type="range" min={0} max={100} value={split} aria-label="Slide between before and after" onChange={(e) => setSplit(Number(e.target.value))} className="absolute inset-0 size-full cursor-ew-resize opacity-0" />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 px-1 pb-1">{choose('Before', before.day, setA)}{choose('After', after.day, setB)}</div>
    </section>
  )
}

export function Photos() {
  const { state, today } = useStore()
  const photos = usePhotos()
  const [open, setOpen] = useState<string | null>(null)
  const cells = climb(state, today)?.cells
  const name = (day: string) => {
    const n = cells?.find((c) => c.day === day)?.n
    return n ? `Day ${n}` : format(day, { month: 'short', day: 'numeric' })
  }
  if (!photos) return <PageTitle>Photos</PageTitle>
  const hasToday = photos.some((p) => p.day === today)
  return (
    <>
      <PageTitle>Photos</PageTitle>
      {photos.length === 0 && (
        <section className="card overflow-hidden text-center">
          <div className="grid grid-cols-2 gap-1" aria-hidden="true">
            {['Day 1', 'Last day'].map((text, i) => (
              <div key={text} className={`relative grid h-56 place-items-end justify-center ${i ? 'bg-go/25' : 'bg-well'}`}>
                <svg viewBox="0 0 120 150" className="h-44" fill={i ? 'var(--go)' : 'var(--edge)'}><circle cx="60" cy="34" r="20" /><path d="M16 150v-38c0-28 14-44 44-44s44 16 44 44v38z" /></svg>
                <span className="absolute top-3 left-1/2 -translate-x-1/2 font-sign text-item font-bold whitespace-nowrap">{text}</span>
              </div>
            ))}
          </div>
          <div className="p-5">
            <h2 className="font-sign text-heading font-bold">You'll want this later</h2>
            <p className="mt-1 mb-5 text-body text-soft">Take one a day, and compare any two side by side. Photos stay on this phone.</p>
            <PhotoPicker day={today} label="Add today's photo" className="go" />
          </div>
        </section>
      )}
      {photos.length > 1 && <Compare photos={photos} name={name} />}
      {photos.length > 0 && (
        <>
          <ul className="grid grid-cols-3 gap-2">
            {[...photos].reverse().map((p) => (
              <li key={p.day}>
                <button type="button" onClick={() => setOpen(p.day)} aria-label={`Open ${name(p.day)}`} className="relative block aspect-[3/4] w-full overflow-hidden rounded-[18px] bg-well">
                  <img src={p.url} alt="" loading="lazy" className="size-full object-cover" />
                  <span className="absolute bottom-2 left-2 rounded-full bg-black/60 px-2.5 py-0.5 font-sign text-body font-bold text-white">{name(p.day)}</span>
                </button>
              </li>
            ))}
          </ul>
          {!hasToday && <div className="mt-5"><PhotoPicker day={today} label="Add today's photo" className="go" /></div>}
        </>
      )}
      {open && <DaySheet day={open} onClose={() => setOpen(null)} />}
    </>
  )
}
