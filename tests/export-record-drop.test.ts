import assert from 'node:assert/strict'
import { test } from 'node:test'

import { droppedWorkbook } from '../src/_workspace/pages/export-control/exportRecordDrop'

// ชื่อไฟล์สมมติ
test('UAT: dropping one Excel file reads it like Choose Excel', () => {
  assert.deepEqual(droppedWorkbook(['Export Record.xlsx']), { file: 'Export Record.xlsx' })
  // ชนิดไฟล์ผิดก็ส่งต่อให้ selectFile แจ้งข้อความเดียวกับปุ่ม Choose Excel
  assert.deepEqual(droppedWorkbook(['notes.pdf']), { file: 'notes.pdf' })
})

test('UAT: dropping nothing or several files asks for a single workbook', () => {
  assert.deepEqual(droppedWorkbook([]), { error: 'Drop an .xlsx workbook' })
  assert.deepEqual(droppedWorkbook(['a.xlsx', 'b.xlsx']), { error: 'Drop one Excel file at a time' })
})
