import { useMemo } from 'react'
import { backdrop, SCENE, trailAt, trailPath, type Hour } from '../scene'

/** `height` runs from 0 at the trailhead to 1 at the summit. */
export function Mountain({ height, hour, label }: { height: number; hour: Hour; label: string }) {
  const scene = useMemo(() => ({ __html: backdrop(hour, 'var(--page)') }), [hour])
  const path = useMemo(() => trailPath(), [])
  const [x, y] = trailAt(height)
  const [fx, fy] = trailAt(1)
  return (
    <svg viewBox={`0 0 ${SCENE.width} ${SCENE.height}`} preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 top-0 h-[calc(100%+1px)] w-full" role="img" aria-label={label}>
      <g dangerouslySetInnerHTML={scene} />
      <path d={path} fill="none" stroke="#fff" strokeOpacity=".62" strokeWidth="2.6" strokeLinecap="round" strokeDasharray=".1 6.5" />
      <path d={path} fill="none" stroke="var(--go)" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray="1 1" className="walked" style={{ strokeDashoffset: 1 - height, opacity: height > 0 ? 1 : 0 }} />
      <g transform={`translate(${fx} ${fy})`}>
        <path d="M0 0V-26" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M1-26L19-20 1-13z" fill="var(--go)" />
      </g>
      <g className="hiker" style={{ transform: `translate(${x}px, ${y}px)` }}>
        <circle r="13" fill="var(--go)" opacity=".3" className="pulse" />
        <circle r="7" fill="#fff" />
        <circle r="4.2" fill="var(--go)" />
      </g>
    </svg>
  )
}
