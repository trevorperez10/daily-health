import { useEffect, useRef, type ReactNode } from 'react'

export function Segmented<T extends string>({ label, value, options, onChange }: {
  label: string; value: T; options: [T, string][]; onChange: (v: T) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-[15px] bg-well p-1">
      {options.map(([v, text]) => (
        <button
          key={v} type="button" aria-pressed={v === value} onClick={() => onChange(v)}
          className={`min-h-11 flex-1 rounded-[11px] px-2 text-body font-medium transition-colors ${v === value ? 'bg-raised text-ink shadow-sm' : 'text-soft'}`}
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
          <h2 className="font-sign text-heading font-bold">{title}</h2>
          <button type="button" onClick={onClose} className="-mr-2 min-h-11 px-2 text-item font-medium">Close</button>
        </div>
        {children}
      </div>
    </dialog>
  )
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="mb-5 pt-5 font-sign text-title font-bold">{children}</h1>
)

export function Section({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="card mt-4 p-5" aria-label={title}>
      <h2 className="font-sign text-heading font-bold">{title}</h2>
      {note && <p className="mt-0.5 text-body text-soft">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  )
}

export function Stepper({ label, value, min, max, onChange }: { label: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const button = (text: string, name: string, next: number) => (
    <button type="button" aria-label={`${name} ${label}`} disabled={next < min || next > max} onClick={() => onChange(next)} className="grid size-11 place-items-center rounded-full bg-well text-heading font-semibold disabled:opacity-35">{text}</button>
  )
  return (
    <span className="flex items-center gap-2">
      {button('−', 'Fewer', value - 1)}
      <span className="w-9 text-center font-sign text-heading font-bold tabular-nums" aria-live="polite">{value}</span>
      {button('+', 'More', value + 1)}
    </span>
  )
}

export function Confirm({ text, yes, onYes, onNo }: { text: string; yes: string; onYes: () => void; onNo: () => void }) {
  return (
    <div role="alertdialog" aria-label={text} className="card mt-3 p-5">
      <p className="text-body">{text}</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button type="button" onClick={onNo} className="quiet">Cancel</button>
        <button type="button" onClick={onYes} className="min-h-[46px] rounded-full border-[1.5px] border-alert text-body font-semibold text-alert">{yes}</button>
      </div>
    </div>
  )
}
