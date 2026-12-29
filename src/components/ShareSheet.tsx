import { useEffect, useState } from 'react'
import type { Climb } from '../logic'
import type { Hour } from '../scene'
import { drawCard, shareFile } from '../share'
import { Sheet } from './ui'

export function ShareSheet({ climb, hour, onClose }: { climb: Climb; hour: Hour; onClose: () => void }) {
  const [card, setCard] = useState<{ file: File; url: string } | 'failed' | null>(null)
  useEffect(() => {
    let url = ''
    let gone = false
    drawCard(climb, hour).then((file) => {
      if (gone) return
      url = URL.createObjectURL(file)
      setCard({ file, url })
    }).catch(() => setCard('failed'))
    return () => { gone = true; URL.revokeObjectURL(url) }
    // Drawn once, when the sheet opens.
  }, [])
  return (
    <Sheet title="Share your climb" onClose={onClose}>
      {card === 'failed'
        ? <p role="alert" className="text-item text-soft">The picture couldn't be made on this device.</p>
        : (
          <>
            <div className="mx-auto aspect-[9/16] h-[56dvh] overflow-hidden rounded-3xl bg-well">
              {card && <img src={card.url} alt={`Day ${climb.day} of ${climb.challenge.length}`} className="size-full" />}
            </div>
            <button type="button" disabled={!card} className="go mt-5 w-full" onClick={() => card && shareFile(card.file)}>Share picture</button>
          </>
        )}
    </Sheet>
  )
}
