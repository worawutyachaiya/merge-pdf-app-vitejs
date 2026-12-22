import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  centeredLayout,
  movedLayout,
  contentBounds,
  isValidScale,
  pageLayout,
  thumbnailTransform,
  unrotatedOffset,
  visualOffset
} from '../src/_workspace/pages/merge-pdf/pageLayout'

// หน้าขาวขนาด width x height แล้ววาดกล่องดำตามสัดส่วน
const page = (width: number, height: number, boxes: [number, number, number, number][] = []) => {
  const pixels = new Uint8ClampedArray(width * height * 4).fill(255)
  for (const [left, top, right, bottom] of boxes)
    for (let y = top; y < bottom; y++)
      for (let x = left; x < right; x++) pixels.set([0, 0, 0, 255], (y * width + x) * 4)
  return pixels
}

test('UAT: offsets convert between the unrotated page and the screen for every rotation', () => {
  assert.deepEqual(visualOffset(0, 0.1, 0.2), { x: 0.1, y: -0.2 })
  assert.deepEqual(visualOffset(90, 0.1, 0.2), { x: 0.2, y: 0.1 })
  for (const rotation of [0, 90, 180, 270, 360, -90]) {
    const visual = visualOffset(rotation, 0.1, -0.3)
    const back = unrotatedOffset(rotation, visual.x, visual.y)
    assert.ok(Math.abs(back.x - 0.1) < 1e-12 && Math.abs(back.y + 0.3) < 1e-12, `rotation ${rotation}`)
  }
})

test('UAT: content bounds find the printed area and ignore blank pages, specks and scanner edges', () => {
  assert.equal(contentBounds(page(100, 100), 100, 100), null)
  assert.equal(contentBounds(new Uint8ClampedArray(0), 0, 0), null)
  assert.equal(contentBounds(page(10, 10), 100, 100), null)
  assert.deepEqual(contentBounds(page(100, 200, [[10, 20, 50, 60]]), 100, 200), {
    left: 0.1,
    right: 0.5,
    top: 0.1,
    bottom: 0.3
  })
  // เส้นดำที่ขอบสุด (ภายใน 1%) และจุดฝุ่น 1 px ไม่นับเป็นเนื้อหา
  const scanned = page(200, 200, [
    [0, 0, 2, 200],
    [150, 10, 151, 11],
    [40, 40, 120, 160]
  ])
  assert.deepEqual(contentBounds(scanned, 200, 200), { left: 0.2, right: 0.6, top: 0.2, bottom: 0.8 })
  // สีเทาอ่อนกว่า threshold ถือเป็นพื้นหลัง
  const grey = page(50, 50)
  grey.fill(230)
  assert.equal(contentBounds(grey, 50, 50), null)
})

test('UAT: center moves the content middle to the page middle and keeps the scale', () => {
  const layout = { scalePercent: 80, offsetX: 0, offsetY: 0 }
  // เนื้อหาอยู่มุมซ้ายบนบนจอ: ต้องเลื่อนไปขวาและลง (y ของ PDF ติดลบ)
  assert.deepEqual(centeredLayout(layout, { left: 0.1, right: 0.3, top: 0.1, bottom: 0.5 }, 0), {
    scalePercent: 80,
    offsetX: 0.3,
    offsetY: -0.2
  })
  // กดซ้ำเมื่ออยู่กลางแล้วไม่เปลี่ยน
  assert.deepEqual(centeredLayout({ ...layout, offsetX: 0.3 }, { left: 0.4, right: 0.6, top: 0.3, bottom: 0.7 }, 0), {
    scalePercent: 80,
    offsetX: 0.3,
    offsetY: 0
  })
  // หน้าหมุน 90: เลื่อนขวาบนจอ = เลื่อนขึ้นในหน้าเดิม
  assert.deepEqual(centeredLayout(layout, { left: 0.1, right: 0.3, top: 0.4, bottom: 0.6 }, 90), {
    scalePercent: 80,
    offsetX: 0,
    offsetY: 0.3
  })
  // ไม่เกินขอบเขตที่ API รับ
  assert.deepEqual(centeredLayout({ ...layout, offsetX: 0.45 }, { left: 0, right: 0.2, top: 0.4, bottom: 0.6 }, 0), {
    scalePercent: 80,
    offsetX: 0.5,
    offsetY: 0
  })
})

test('UAT: scale limits match the API and missing columns mean the original page', () => {
  assert.ok(isValidScale(25) && isValidScale(200) && isValidScale(100))
  assert.ok(
    !isValidScale(24.9) && !isValidScale(201) && !isValidScale(0) && !isValidScale(-10) && !isValidScale(Number.NaN)
  )
  assert.deepEqual(pageLayout(undefined), { scalePercent: 100, offsetX: 0, offsetY: 0 })
  assert.deepEqual(pageLayout({ CONTENT_SCALE_PERCENT: null }), { scalePercent: 100, offsetX: 0, offsetY: 0 })
})

test('UAT: thumbnails draw the scaled page inside the original paper size', () => {
  assert.deepEqual(
    thumbnailTransform({
      imageWidth: 100,
      imageHeight: 200,
      imageRotation: 0,
      pageRotation: 0,
      deskew: 0,
      layout: { scalePercent: 50, offsetX: 0.1, offsetY: 0.1 }
    }),
    { viewBox: '0 0 100 200', transform: 'translate(60 80) scale(0.5) rotate(0) translate(-50 -100)' }
  )
  // รูปจาก upload ยังไม่หมุน: กล่องกระดาษสลับกว้าง/สูง
  assert.equal(
    thumbnailTransform({
      imageWidth: 100,
      imageHeight: 200,
      imageRotation: 90,
      pageRotation: 90,
      deskew: 2,
      layout: { scalePercent: 100, offsetX: 0, offsetY: 0 }
    }).viewBox,
    '0 0 200 100'
  )
})

test('UAT: dragging content on screen moves the saved offset in the unrotated page', () => {
  const layout = { scalePercent: 90, offsetX: 0.1, offsetY: 0 }
  // ลากไปขวา 10% และลง 20% บนหน้าไม่หมุน: x เพิ่ม, y ของ PDF ลด
  assert.deepEqual(movedLayout(layout, { x: 0.1, y: 0.2 }, 0), { scalePercent: 90, offsetX: 0.2, offsetY: -0.2 })
  // หน้าหมุน 90: ลากไปขวาบนจอ = เลื่อนขึ้นในหน้าเดิม
  assert.deepEqual(movedLayout(layout, { x: 0.1, y: 0 }, 90), { scalePercent: 90, offsetX: 0.1, offsetY: 0.1 })
  assert.deepEqual(movedLayout(layout, { x: 0, y: 0.1 }, 270), { scalePercent: 90, offsetX: 0, offsetY: 0 })
  // ลากเกินขอบเขตจะหยุดที่ ±0.5 และลากไม่ขยับคงค่าเดิม
  assert.deepEqual(movedLayout(layout, { x: 5, y: -5 }, 0), { scalePercent: 90, offsetX: 0.5, offsetY: 0.5 })
  assert.deepEqual(movedLayout(layout, { x: 0, y: 0 }, 180), layout)
})
