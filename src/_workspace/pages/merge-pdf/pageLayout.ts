// ต้องตรงกับ Api/src/_workspace/services/merge-pdf/PageLayout.ts เพื่อไม่ให้บันทึกแล้วถูกปฏิเสธ
export const PAGE_SCALE_MIN = 25
export const PAGE_SCALE_MAX = 200
export const PAGE_OFFSET_LIMIT = 0.5

export interface PageLayout {
  scalePercent: number
  offsetX: number
  offsetY: number
}

export interface PageLayoutColumns {
  CONTENT_SCALE_PERCENT?: number | null
  CONTENT_OFFSET_X?: number | null
  CONTENT_OFFSET_Y?: number | null
}

export interface ContentBounds {
  left: number
  top: number
  right: number
  bottom: number
}

export const DEFAULT_PAGE_LAYOUT: PageLayout = { scalePercent: 100, offsetX: 0, offsetY: 0 }

export const pageLayout = (page: PageLayoutColumns | null | undefined): PageLayout => ({
  scalePercent: page?.CONTENT_SCALE_PERCENT ?? 100,
  offsetX: page?.CONTENT_OFFSET_X ?? 0,
  offsetY: page?.CONTENT_OFFSET_Y ?? 0
})

export const layoutColumns = (layout: PageLayout) => ({
  CONTENT_SCALE_PERCENT: layout.scalePercent,
  CONTENT_OFFSET_X: layout.offsetX,
  CONTENT_OFFSET_Y: layout.offsetY
})

export const isDefaultPageLayout = (layout: PageLayout) =>
  layout.scalePercent === 100 && layout.offsetX === 0 && layout.offsetY === 0

export const isValidScale = (value: number) =>
  Number.isFinite(value) && value >= PAGE_SCALE_MIN && value <= PAGE_SCALE_MAX

const clampOffset = (value: number) =>
  Math.round(Math.max(-PAGE_OFFSET_LIMIT, Math.min(PAGE_OFFSET_LIMIT, value)) * 10_000) / 10_000 || 0

// Offset เก็บในพิกัดหน้าก่อนหมุน (x ขวา, y ขึ้น ตาม PDF) แต่หน้าจอแสดงหลังหมุนและแกน y ชี้ลง
export const visualOffset = (rotation: number, offsetX: number, offsetY: number) => {
  switch (((rotation % 360) + 360) % 360) {
    case 90:
      return { x: offsetY, y: offsetX }
    case 180:
      return { x: -offsetX, y: offsetY }
    case 270:
      return { x: -offsetY, y: -offsetX }
    default:
      return { x: offsetX, y: -offsetY }
  }
}

export const unrotatedOffset = (rotation: number, visualX: number, visualY: number) => {
  switch (((rotation % 360) + 360) % 360) {
    case 90:
      return { x: visualY, y: visualX }
    case 180:
      return { x: -visualX, y: visualY }
    case 270:
      return { x: -visualY, y: -visualX }
    default:
      return { x: visualX, y: -visualY }
  }
}

// ขอบสแกนเนอร์มักเป็นเส้นดำบางๆ ที่ขอบกระดาษ จึงตัดขอบ 1% และไม่นับแถวที่มีจุดดำน้อยมาก (ฝุ่น)
export const contentBounds = (
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  threshold = 200
): ContentBounds | null => {
  if (width < 1 || height < 1 || pixels.length < width * height * 4) return null
  const marginX = Math.floor(width * 0.01),
    marginY = Math.floor(height * 0.01)
  const columns = new Uint32Array(width),
    rows = new Uint32Array(height)
  for (let y = marginY; y < height - marginY; y++) {
    for (let x = marginX; x < width - marginX; x++) {
      const index = (y * width + x) * 4
      if (pixels[index + 3] < 128) continue
      const luminance = 0.299 * pixels[index] + 0.587 * pixels[index + 1] + 0.114 * pixels[index + 2]
      if (luminance >= threshold) continue
      columns[x]++
      rows[y]++
    }
  }
  const minimum = (length: number) => Math.max(2, Math.ceil(length * 0.004))
  const first = (counts: Uint32Array, limit: number) => counts.findIndex(count => count >= limit)
  const last = (counts: Uint32Array, limit: number) => {
    for (let index = counts.length - 1; index >= 0; index--) if (counts[index] >= limit) return index
    return -1
  }
  const left = first(columns, minimum(height)),
    top = first(rows, minimum(width))
  if (left < 0 || top < 0) return null
  return {
    left: left / width,
    right: (last(columns, minimum(height)) + 1) / width,
    top: top / height,
    bottom: (last(rows, minimum(width)) + 1) / height
  }
}

// move เป็นสัดส่วนของหน้าบนจอ (หลังหมุน) แปลงกลับเป็นพิกัดหน้าเดิมก่อนบวกเข้า offset
export const movedLayout = (layout: PageLayout, move: { x: number; y: number }, rotation: number): PageLayout => {
  const delta = unrotatedOffset(rotation, move.x, move.y)
  return { ...layout, offsetX: clampOffset(layout.offsetX + delta.x), offsetY: clampOffset(layout.offsetY + delta.y) }
}

// bounds วัดจาก preview ที่ใช้ layout ปัจจุบันแล้ว จึงเลื่อนเพิ่มเท่าระยะที่เนื้อหายังห่างจากกลางหน้า
export const centeredLayout = (layout: PageLayout, bounds: ContentBounds, rotation: number): PageLayout =>
  movedLayout(
    layout,
    { x: 0.5 - (bounds.left + bounds.right) / 2, y: 0.5 - (bounds.top + bounds.bottom) / 2 },
    rotation
  )

// Thumbnail ใช้รูปเดิมจาก server แล้วจำลอง layout ด้วย SVG เพื่อไม่ต้องสร้างรูปใหม่ทุกครั้งที่ปรับ
export const thumbnailTransform = (input: {
  imageWidth: number
  imageHeight: number
  imageRotation: number
  pageRotation: number
  deskew: number
  layout: PageLayout
}) => {
  const turned = input.imageRotation === 90 || input.imageRotation === 270
  const width = turned ? input.imageHeight : input.imageWidth,
    height = turned ? input.imageWidth : input.imageHeight
  const offset = visualOffset(input.pageRotation, input.layout.offsetX, input.layout.offsetY)
  const centerX = width / 2 + offset.x * width,
    centerY = height / 2 + offset.y * height
  return {
    viewBox: `0 0 ${width} ${height}`,
    transform:
      `translate(${centerX} ${centerY}) scale(${input.layout.scalePercent / 100}) ` +
      `rotate(${input.imageRotation - input.deskew}) translate(${-input.imageWidth / 2} ${-input.imageHeight / 2})`
  }
}
