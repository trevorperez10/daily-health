/** The mountain: shared by the Today screen and the picture you can share. Drawn on a 390 x 420 grid. */
export const SCENE = { width: 390, height: 420 }

interface Look { sky: [string, string, string]; sun: string; far: string; mid: string; lit: string; shade: string; snow: string; snowShade: string; near: string; tree: string; stars: boolean; sunAt: [number, number, number] }

const LOOKS: Record<'dawn' | 'day' | 'dusk' | 'night', Look> = {
  dawn: { sky: ['#33406f', '#a65c7d', '#f7b48a'], sun: '#ffe1b0', far: '#a8708c', mid: '#7a5479', lit: '#6a4a70', shade: '#47355a', snow: '#ffe9dc', snowShade: '#c9a0b3', near: '#2f3a4d', tree: '#222c3d', stars: false, sunAt: [92, 262, 26] },
  day: { sky: ['#114a75', '#2f7fa9', '#bfe0e4'], sun: '#fff4d2', far: '#7fb0c0', mid: '#5290a4', lit: '#3f7686', shade: '#285364', snow: '#ffffff', snowShade: '#bcd3dc', near: '#1f5a4e', tree: '#15443c', stars: false, sunAt: [128, 214, 22] },
  dusk: { sky: ['#241f4d', '#93395f', '#ff9a5c'], sun: '#ffd58a', far: '#a34a63', mid: '#6d3560', lit: '#552f5c', shade: '#352146', snow: '#ffd9c2', snowShade: '#b27690', near: '#251f3d', tree: '#19152c', stars: false, sunAt: [96, 276, 30] },
  night: { sky: ['#081226', '#14304f', '#3b6a80'], sun: '#f1f3e4', far: '#2c5167', mid: '#1f3f55', lit: '#1b364b', shade: '#102436', snow: '#cfe0ea', snowShade: '#7f9db1', near: '#0e2730', tree: '#091b22', stars: true, sunAt: [112, 206, 15] },
}

export type Hour = keyof typeof LOOKS
export const hourOf = (hour: number): Hour => (hour < 5 || hour >= 20 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk')
export const skyTop = (hour: Hour) => LOOKS[hour].sky[0]

const SUMMIT: [number, number] = [286, 146]

/** The trail's shape: switchbacks that tighten towards the top. */
function bend(t: number): [number, number] {
  const middle = 118 + (SUMMIT[0] - 118) * t ** 0.9
  return [middle + 64 * (1 - t) ** 1.1 * Math.sin(t * Math.PI * 5.5), 372 - (372 - SUMMIT[1]) * t]
}

const POINTS = Array.from({ length: 401 }, (_, i) => bend(i / 400))
const WALKED = POINTS.reduce<number[]>((sum, [x, y], i) => [...sum, i ? sum[i - 1] + Math.hypot(x - POINTS[i - 1][0], y - POINTS[i - 1][1]) : 0], [])

/** The point a share of the way along the trail, from 0 (trailhead) to 1 (summit). Every day covers the same distance. */
export function trailAt(share: number): [number, number] {
  const target = Math.min(1, Math.max(0, share)) * WALKED[400]
  const i = Math.max(1, WALKED.findIndex((d) => d >= target))
  const k = (target - WALKED[i - 1]) / (WALKED[i] - WALKED[i - 1])
  return [0, 1].map((n) => POINTS[i - 1][n] + (POINTS[i][n] - POINTS[i - 1][n]) * k) as [number, number]
}

export const trailPath = (to = 1): string =>
  Array.from({ length: 201 }, (_, i) => trailAt((to * i) / 200)).map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')

const TREES = [[18, 362, 20], [36, 358, 27], [54, 362, 18], [226, 366, 17], [244, 362, 25], [262, 362, 19], [326, 362, 24], [344, 360, 31], [364, 364, 22], [382, 364, 28]]
const STARS = [[24, 30], [70, 74], [118, 22], [150, 150], [176, 56], [214, 96], [236, 24], [262, 70], [300, 40], [322, 104], [352, 66], [372, 26], [360, 150], [40, 178], [196, 172]]

/** Everything behind the trail, as SVG markup. Contains only the constants above and the colour given. */
export function backdrop(hour: Hour, ground: string): string {
  const c = LOOKS[hour]
  const [sx, sy, sr] = c.sunAt
  const trees = TREES.map(([x, y, h]) => `<path d="M${x} ${y - h}l${h * 0.3} ${h * 0.55}h-${h * 0.14}l${h * 0.2} ${h * 0.5}h-${h * 0.72}l${h * 0.2}-${h * 0.5}h-${h * 0.14}z"/>`).join('')
  return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="${c.sky[0]}"/><stop offset=".5" stop-color="${c.sky[1]}"/><stop offset=".86" stop-color="${c.sky[2]}"/></linearGradient></defs>
<rect x="-600" y="-10" width="1590" height="410" fill="url(#sky)"/>
${c.stars ? `<g fill="#fff">${STARS.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 0.9 : 1.5}" opacity="${i % 2 ? 0.55 : 0.9}"/>`).join('')}</g>` : ''}
<circle cx="${sx}" cy="${sy}" r="${sr * 1.9}" fill="${c.sun}" opacity=".16"/><circle cx="${sx}" cy="${sy}" r="${sr}" fill="${c.sun}"/>
<path fill="${c.far}" d="M-10 300L34 262 62 276 108 232 140 258 176 238 214 268 330 232 362 206 400 238V410H-10z"/>
<path fill="${c.mid}" d="M-10 336L26 306 58 316 96 284 134 312 190 290 400 270V410H-10z"/>
<path fill="${c.lit}" d="M-20 410V398L38 348 80 326 132 272 160 260 206 208 228 196 268 154 286 142 304 160 330 180 352 216 384 238 440 300V410z"/>
<path fill="${c.shade}" d="M286 142L304 160 330 180 352 216 384 238 440 300V410H236L272 346 256 300 288 250 272 210 291 178z"/>
<path fill="${c.snow}" d="M286 142L304 160 330 180 341 198 323 192 312 209 299 191 286 212 272 194 256 209 246 191 233 201 228 196 268 154z"/>
<path fill="${c.snowShade}" d="M286 142L304 160 330 180 341 198 323 192 312 209 299 191 290 206 284 190 291 178z"/>
<path fill="${c.near}" d="M-10 366C50 340 110 384 190 368S320 344 400 366V412H-10z"/>
<g fill="${c.tree}">${trees}</g>
<path fill="${ground}" d="M-10 398C70 380 150 410 230 398S340 384 400 396V440H-10z"/>`
}
