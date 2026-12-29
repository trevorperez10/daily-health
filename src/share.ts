import type { Climb } from './logic'
import { backdrop, SCENE, skyTop, trailAt, trailPath, type Hour } from './scene'

const GROUND = '#0d1617'
const GO = '#ff6b35'

/** Draws a 1080 x 1920 story picture of the climb so far. */
export async function drawCard(c: Climb, hour: Hour): Promise<File> {
  const sign = (size: number, weight = 700) => `${weight} ${size}px "Barlow Condensed", sans-serif`
  await document.fonts.load(sign(100)).catch(() => [])
  await document.fonts.load(sign(100, 600)).catch(() => [])
  const canvas = document.createElement('canvas')
  canvas.width = 1080
  canvas.height = 1920
  const g = canvas.getContext('2d')!
  g.fillStyle = skyTop(hour)
  g.fillRect(0, 0, 1080, 1920)

  const scale = 1080 / SCENE.width
  const top = 340
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="${Math.round(SCENE.height * scale)}" viewBox="0 0 ${SCENE.width} ${SCENE.height}">${backdrop(hour, GROUND)}</svg>`
  const scene = new Image()
  scene.src = `data:image/svg+xml,${encodeURIComponent(svg)}`
  await scene.decode()
  g.drawImage(scene, 0, top)

  g.save()
  g.translate(0, top)
  g.scale(scale, scale)
  g.lineCap = g.lineJoin = 'round'
  g.strokeStyle = 'rgba(255,255,255,.65)'
  g.lineWidth = 2.6
  g.setLineDash([0.1, 6.5])
  g.stroke(new Path2D(trailPath()))
  g.setLineDash([])
  if (c.height > 0) {
    g.strokeStyle = GO
    g.lineWidth = 4.4
    g.stroke(new Path2D(trailPath(c.height)))
  }
  const [fx, fy] = trailAt(1)
  g.strokeStyle = '#fff'
  g.lineWidth = 2.4
  g.stroke(new Path2D(`M${fx} ${fy}v-26`))
  g.fillStyle = GO
  g.fill(new Path2D(`M${fx + 1} ${fy - 26}l18 6-18 7z`))
  const [x, y] = trailAt(c.height)
  for (const [r, fill] of [[8, '#fff'], [5, GO]] as const) {
    g.fillStyle = fill
    g.beginPath()
    g.arc(x, y, r, 0, Math.PI * 2)
    g.fill()
  }
  g.restore()

  g.fillStyle = GROUND
  g.fillRect(0, top + SCENE.height * scale - 2, 1080, 1920)
  g.fillStyle = '#fff'
  g.font = sign(60, 600)
  g.fillText(c.challenge.name, 80, 190, 920)
  g.font = sign(330)
  g.fillText(`Day ${c.day}`, 68, 470, 940)
  g.font = sign(72, 600)
  g.fillText(`of ${c.challenge.length}`, 80, 560)

  // One dot per day.
  const columns = Math.max(10, Math.ceil(Math.sqrt(c.cells.length * 3)))
  const rows = Math.ceil(c.cells.length / columns)
  const size = Math.min(920 / columns, 330 / rows)
  const left = (1080 - size * columns) / 2
  c.cells.forEach((cell, i) => {
    g.beginPath()
    g.arc(left + size * ((i % columns) + 0.5), 1500 + size * (Math.floor(i / columns) + 0.5), size * 0.36, 0, Math.PI * 2)
    g.fillStyle = cell.state === 'done' ? GO : cell.state === 'missed' ? '#56666a' : '#223134'
    g.fill()
    if (cell.n === c.day) {
      g.strokeStyle = '#fff'
      g.lineWidth = 5
      g.stroke()
    }
  })
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No picture'))), 'image/png'))
  return new File([blob], `day-${c.day}.png`, { type: 'image/png' })
}

/** Opens the share sheet on a phone; saves the file elsewhere. */
export async function shareFile(file: File) {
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
