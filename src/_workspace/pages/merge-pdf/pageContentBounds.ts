import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

import { contentBounds, type ContentBounds } from './pageLayout'

GlobalWorkerOptions.workerSrc = workerUrl

// เรนเดอร์ preview ความละเอียดต่ำพอให้หาขอบเนื้อหาได้เร็ว โดยไม่ต้องส่งงานไปที่ server
export const renderContentBounds = async (pdf: Blob, maxSide = 900): Promise<ContentBounds | null> => {
  const assets = `${import.meta.env.BASE_URL}pdfjs/`
  const task = getDocument({
    data: new Uint8Array(await pdf.arrayBuffer()),
    cMapUrl: assets + 'cmaps/',
    cMapPacked: true,
    standardFontDataUrl: assets + 'standard_fonts/',
    wasmUrl: assets + 'wasm/'
  })
  try {
    const page = await (await task.promise).getPage(1)
    const natural = page.getViewport({ scale: 1 })
    const viewport = page.getViewport({ scale: maxSide / Math.max(natural.width, natural.height) })
    const canvas = document.createElement('canvas')
    canvas.width = Math.ceil(viewport.width)
    canvas.height = Math.ceil(viewport.height)
    await page.render({ canvas, viewport }).promise
    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) return null
    return contentBounds(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height)
  } finally {
    await task.destroy()
  }
}
