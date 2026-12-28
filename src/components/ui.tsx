import { useEffect, useRef, type ReactNode } from 'react'

export function Tick({ pop, onPopEnd }: { pop?: boolean; onPopEnd?: () => void }) {
  return (
    <span
      className={`tick grid size-7 shrink-0 place-items-center rounded-full border-[1.5px] border-soft/50 ${pop ? 'pop' : ''}`}
      onAnimationEnd={onPopEnd}
    >
      <svg viewBox="0 0 18 18" className="size-4" fill="none" stroke="var(--on-good)" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 9.5l3.4 3.4L14 5.6" />
      </svg>
    </span>
  )
}

/** Circular progress; the caller supplies whatever sits in the middle. */
export function Ring({ percent, size, stroke, children }: { percent: number; size: number; stroke: number; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="absolute inset-0 -rotate-90" fill="none" strokeWidth={stroke} aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="var(--well)" />
        <circle
          className="arc" cx={size / 2} cy={size / 2} r={r} stroke="var(--good)" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - percent / 100)} opacity={percent ? 1 : 0}
        />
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
          className={`min-h-10 flex-1 rounded-[9px] px-3 text-[15px] font-medium transition-colors ${v === value ? 'bg-card text-ink shadow-sm' : 'text-soft'}`}
        >{text}</button>
      ))}
    </div>
  )
}

export function Switch({ checked, label, onChange }: { checked: boolean; label: string; onChange: (v: boolean) => void }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className="grid h-11 w-14 shrink-0 place-items-center">
      <span className={`flex h-[30px] w-[50px] rounded-full p-0.5 transition-colors ${checked ? 'bg-good' : 'bg-soft/40'}`}>
        <span className={`size-[26px] rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : ''}`} />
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
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 min-h-11 px-2 text-[17px] font-medium text-good">Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="mb-5 text-[32px] leading-tight font-bold tracking-tight">{children}</h1>
)
