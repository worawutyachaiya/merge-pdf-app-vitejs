// ต้องตรงกับ Api bulkUploadIndex / BULK_EXPORT_UPLOAD_LIMIT เพื่อให้แจ้งผู้ใช้ได้ก่อนส่ง
export const BULK_UPLOAD_LIMIT = 20
export const BULK_UPLOAD_MAX_BYTES = 20 * 1024 * 1024

export interface BulkUploadRow {
  name: string
  index: string | null
  problem: string | null
}

export const bulkUploadIndex = (fileName: string): string | null => {
  const index = fileName
    .replace(/\.[^.]*$/, '')
    .trim()
    .toUpperCase()
  return /^[A-Z]+\d{2}-\d{4,}$/.test(index) ? index : null
}

export const bulkUploadRows = (files: readonly { name: string; size: number }[]): BulkUploadRow[] => {
  const rows = files.map(file => {
    const problem = !/\.pdf$/i.test(file.name)
      ? 'Only PDF files can be uploaded'
      : file.size > BULK_UPLOAD_MAX_BYTES
        ? 'File is larger than 20 MiB'
        : file.size === 0
          ? 'File is empty'
          : !bulkUploadIndex(file.name)
            ? 'File name must be the index, for example E26-0001.pdf'
            : null
    return { name: file.name, index: problem ? null : bulkUploadIndex(file.name), problem }
  })
  const counts = new Map<string, number>()
  for (const row of rows) if (row.index) counts.set(row.index, (counts.get(row.index) ?? 0) + 1)
  return rows.map(row =>
    row.index && (counts.get(row.index) ?? 0) > 1
      ? { ...row, problem: 'Another selected file uses the same index' }
      : row
  )
}

export const bulkUploadIssue = (rows: readonly BulkUploadRow[]): string | null =>
  rows.length === 0
    ? 'Select at least one PDF'
    : rows.length > BULK_UPLOAD_LIMIT
      ? `Select at most ${BULK_UPLOAD_LIMIT} PDFs at a time`
      : rows.some(row => row.problem)
        ? 'Fix the highlighted files before uploading'
        : null

// ไฟล์ที่ dropzone ปฏิเสธต้องแสดงด้วย ผู้ใช้จะได้เห็นว่าไฟล์ไหนผิด แทนที่จะหายไปเงียบๆ
export const droppedFiles = <T>(accepted: readonly T[], rejected: readonly { file: T }[]): T[] => [
  ...accepted,
  ...rejected.map(item => item.file)
]
