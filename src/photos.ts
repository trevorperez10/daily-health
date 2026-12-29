import { useEffect, useSyncExternalStore } from 'react'

/** Progress photos live in this device's IndexedDB, one per day, and are never uploaded. */
export interface Photo { day: string; url: string }

let shown: Photo[] | null = null
const listeners = new Set<() => void>()
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l) } }

const finished = <T,>(request: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  request.onsuccess = () => resolve(request.result)
  request.onerror = () => reject(request.error)
})

let connection: Promise<IDBDatabase> | null = null
function database() {
  connection ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('daily-health-photos', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('photos')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => { connection = null; reject(request.error) }
  })
  return connection
}
const photos = async (mode: IDBTransactionMode) => (await database()).transaction('photos', mode).objectStore('photos')

async function readAll(): Promise<[string, Blob][]> {
  const store = await photos('readonly')
  const [days, blobs] = await Promise.all([finished(store.getAllKeys()), finished(store.getAll())])
  return days.map((day, i) => [String(day), blobs[i] as Blob])
}

async function reload() {
  const all = await readAll().catch(() => [])
  shown?.forEach((p) => URL.revokeObjectURL(p.url))
  shown = all.map(([day, blob]) => ({ day, url: URL.createObjectURL(blob) }))
  listeners.forEach((l) => l())
}

/** All photos, oldest first; null until they have loaded. */
export function usePhotos(): Photo[] | null {
  const list = useSyncExternalStore(subscribe, () => shown)
  useEffect(() => { if (!shown) reload() }, [])
  return list
}

/** Shrinks a photo so months of them fit. Redrawing also drops the location stored in the file. */
async function shrink(file: Blob): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const scale = Math.min(1, 1400 / Math.max(img.naturalWidth, img.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(img.naturalWidth * scale)
    canvas.height = Math.round(img.naturalHeight * scale)
    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/jpeg', 0.82))
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function savePhoto(day: string, file: Blob) {
  const blob = await shrink(file)
  await finished((await photos('readwrite')).put(blob, day))
  await reload()
}

export async function removePhoto(day: string) {
  await finished((await photos('readwrite')).delete(day))
  await reload()
}

export async function exportPhotos(): Promise<Record<string, string>> {
  const all = await readAll().catch(() => [])
  const entries = await Promise.all(all.map(([day, blob]) => new Promise<[string, string]>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve([day, reader.result as string])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })))
  return Object.fromEntries(entries)
}

/** Replaces every photo, e.g. with those from a backup. */
export async function replacePhotos(next: Record<string, string>) {
  const blobs = await Promise.all(Object.entries(next).map(async ([day, url]) => [day, await (await fetch(url)).blob()] as const))
  const store = await photos('readwrite')
  store.clear()
  for (const [day, blob] of blobs) store.put(blob, day)
  await new Promise<void>((resolve, reject) => {
    store.transaction.oncomplete = () => resolve()
    store.transaction.onerror = () => reject(store.transaction.error)
  })
  await reload()
}

/** The photos in a backup file: only well-formed image data under real dates. */
export function photosIn(raw: unknown): Record<string, string> {
  const list = (raw as { photos?: unknown })?.photos
  if (!list || typeof list !== 'object') return {}
  return Object.fromEntries(Object.entries(list).filter(([day, url]) =>
    /^\d{4}-\d{2}-\d{2}$/.test(day) && typeof url === 'string' && /^data:image\/jpeg;base64,/.test(url)))
}
