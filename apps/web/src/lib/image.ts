/**
 * Turn an uploaded image File into a small JPEG data URL, suitable for storing
 * inline on a product (a shop thumbnail). Keeps the result well under Firestore's
 * 1 MiB document limit by scaling down and, if needed, stepping the JPEG quality.
 */
export async function resizeToDataUrl(file: File, max = 512, quality = 0.8): Promise<string> {
  if (!file.type.startsWith('image/')) throw new Error('Choose an image file')
  if (file.size > 10 * 1024 * 1024) throw new Error('That image is too large (max 10 MB)')

  const img = await loadImage(file)
  const iw = img.naturalWidth || img.width
  const ih = img.naturalHeight || img.height
  if (!iw || !ih) throw new Error('Could not read that image')

  const scale = Math.min(1, max / Math.max(iw, ih))
  const w = Math.max(1, Math.round(iw * scale))
  const h = Math.max(1, Math.round(ih * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not process the image')
  ctx.drawImage(img, 0, 0, w, h)

  for (const q of [quality, 0.6, 0.45, 0.3]) {
    const url = canvas.toDataURL('image/jpeg', q)
    if (url.length <= 600_000) return url
  }
  throw new Error('That photo is too detailed — try a simpler one')
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('Could not read that image'))
    }
    img.src = url
  })
}
