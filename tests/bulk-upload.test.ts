import assert from 'node:assert/strict'
import { test } from 'node:test'

import {
  BULK_UPLOAD_MAX_BYTES,
  bulkUploadIndex,
  bulkUploadIssue,
  bulkUploadRows,
  droppedFiles
} from '../src/_workspace/pages/export-control/bulkUpload'

// ชื่อไฟล์สมมติ
test('UAT: the PDF file name is the index', () => {
  assert.equal(bulkUploadIndex('E26-0993.pdf'), 'E26-0993')
  assert.equal(bulkUploadIndex(' e26-0993 .PDF'), 'E26-0993')
  for (const name of ['', '.pdf', 'E26-0993 (1).pdf', 'Invoice.pdf', 'E26_0993.pdf', 'E26-099.pdf'])
    assert.equal(bulkUploadIndex(name), null, name)
})

test('UAT: selected files show every problem before upload', () => {
  const rows = bulkUploadRows([
    { name: 'E26-0001.pdf', size: 10 },
    { name: 'e26-0001.pdf', size: 10 },
    { name: 'E26-0002.xlsx', size: 10 },
    { name: 'Scan.pdf', size: 10 },
    { name: 'E26-0003.pdf', size: BULK_UPLOAD_MAX_BYTES + 1 },
    { name: 'E26-0004.pdf', size: 0 },
    { name: 'E26-0005.pdf', size: BULK_UPLOAD_MAX_BYTES }
  ])
  assert.deepEqual(
    rows.map(row => row.problem),
    [
      'Another selected file uses the same index',
      'Another selected file uses the same index',
      'Only PDF files can be uploaded',
      'File name must be the index, for example E26-0001.pdf',
      'File is larger than 20 MiB',
      'File is empty',
      null
    ]
  )
  assert.equal(rows[6].index, 'E26-0005')
  assert.equal(bulkUploadIssue(rows), 'Fix the highlighted files before uploading')
  assert.equal(bulkUploadIssue([rows[6]]), null)
  assert.equal(bulkUploadIssue([]), 'Select at least one PDF')
  const many = bulkUploadRows(
    Array.from({ length: 21 }, (_, index) => ({ name: `E26-${String(index + 1).padStart(4, '0')}.pdf`, size: 1 }))
  )
  assert.equal(bulkUploadIssue(many), 'Select at most 20 PDFs at a time')
  assert.equal(bulkUploadIssue(many.slice(0, 20)), null)
})

test('UAT: dropped PDFs include files the drop zone rejected so their problem is shown', () => {
  const accepted = [{ name: 'E26-0001.pdf', size: 10 }]
  const rejected = [{ file: { name: 'E26-0002.docx', size: 10 } }]
  const files = droppedFiles(accepted, rejected)
  assert.deepEqual(
    files.map(file => file.name),
    ['E26-0001.pdf', 'E26-0002.docx']
  )
  assert.deepEqual(
    bulkUploadRows(files).map(row => row.problem),
    [null, 'Only PDF files can be uploaded']
  )
  assert.deepEqual(droppedFiles([], []), [])
})
