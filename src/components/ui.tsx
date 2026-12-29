import { useEffect, useRef, type ReactNode } from 'react'

export function Tick({ pop, onPopEnd }: { pop?: boolean; onPopEnd?: () => void }) {
  return (
    <span
      className={`tick grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] border-(--edge) ${pop ? 'pop' : ''}`}
      onAnimationEnd={onPopEnd}
    >
      <svg viewBox="0 0 18 18" className="size-4" fill="none" stroke="var(--on-good)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path className="mark" d="M4 9.5l3.4 3.4L14 5.6" />
      </svg>
    </span>
  )
}

/**
 * A ring with one segment per habit, and a wider gap between categories, so it
 * reads as a map of the day rather than only a total. `groups` holds whether
 * each habit is done. `size` and `stroke` set the drawing's proportions and
 * `className` its width on screen. The caller supplies whatever sits in the middle.
 */
export function HabitRing({ groups, size, stroke, className, children }: { groups: boolean[][]; size: number; stroke: number; className: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const count = groups.flat().length
  const round = count <= 12
  // Everything below is in degrees. Round ends stick out past the line, so they need extra room.
  const cap = round ? (stroke / 2 / r) * (180 / Math.PI) : 0
  const gap = count > 1 ? Math.min(2.5, 90 / count) : 0
  const groupGap = groups.length > 1 ? gap * 2.5 : 0
  const length = count ? (360 - count * (gap + 2 * cap) - groups.length * groupGap) / count : 0
  let at = (gap + groupGap) / 2 + cap
  return (
    <span className={`relative grid aspect-square shrink-0 place-items-center ${className}`}>
      <svg viewBox={`0 0 ${size} ${size}`} className="absolute inset-0" fill="none" strokeWidth={stroke} strokeLinecap={round ? 'round' : 'butt'} aria-hidden="true">
        {count === 0 && <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--panel-line)" />}
        {groups.map((group, g) => {
          const segments = group.map((done, i) => {
            const turn = at - 90
            at += length + gap + 2 * cap
            const line = { cx: size / 2, cy: size / 2, r, pathLength: 360, strokeDasharray: `${length} 360`, transform: `rotate(${turn} ${size / 2} ${size / 2})` }
            return (
              <g key={i}>
                <circle {...line} stroke="var(--panel-line)" />
                <circle {...line} className="arc" stroke="var(--panel-good)" strokeDashoffset={done ? 0 : length} opacity={done ? 1 : 0} />
              </g>
            )
          })
          at += groupGap
          return <g key={g}>{segments}</g>
        })}
      </svg>
      <span className="relative">{children}</span>
    </span>
  )
}

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-well p-1">
      {options.map(([v, text]) => (
        <button
          key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={`min-h-10 flex-1 rounded-[9px] px-3 text-body font-medium transition-colors ${v === value ? 'bg-(--raised) text-ink shadow-sm' : 'text-soft'}`}
        >{text}</button>
      ))}
    </div>
  )
}

export function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="grid h-11 w-14 shrink-0 place-items-center">
      <span className={`flex h-[30px] w-[50px] rounded-full p-0.5 transition-colors ${checked ? 'bg-ink' : 'bg-(--edge)'}`}>
        <span className={`size-[26px] rounded-full bg-card transition-transform ${checked ? 'translate-x-5' : ''}`} />
      </span>
    </button>
  )
}

/** A bottom sheet on phones, a centred dialog on larger screens. */
export function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const el = ref.current!
    if (!el.open) el.showModal()
    return () => el.close()
  }, [])
  return (
    <dialog
      ref={ref} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose() }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="px-5 pt-4 pb-[max(24px,env(safe-area-inset-bottom))]">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-heading font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 min-h-11 px-2 text-item font-medium">Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="mb-5 text-title font-bold tracking-tight">{children}</h1>
)
