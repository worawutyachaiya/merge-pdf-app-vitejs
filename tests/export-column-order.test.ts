import assert from 'node:assert/strict'
import { test } from 'node:test'
import { withDocumentColumns, withExportColumns } from '../src/_workspace/pages/merge-pdf/columnOrder'

test('Export shows DECLARATION NO. right after INVOICE, and document columns after it', () => {
  const saved = ['STATUS', 'JOB_TITLE', 'HAWB', 'REVISION_NO']
  assert.deepEqual(withExportColumns(saved), ['STATUS', 'JOB_TITLE', 'HAWB', 'EXPORT_INVOICE', 'DECLARATION_NO', 'REVISION_NO'])
  assert.deepEqual(
    withExportColumns(['STATUS', 'JOB_TITLE', 'HAWB', 'EXPORT_INVOICE', 'REVISION_NO']),
    ['STATUS', 'JOB_TITLE', 'HAWB', 'EXPORT_INVOICE', 'DECLARATION_NO', 'REVISION_NO']
  )
  // A position the user chose is kept.
  const moved = ['DECLARATION_NO', 'STATUS', 'HAWB', 'EXPORT_INVOICE']
  assert.deepEqual(withExportColumns(moved), moved)
  assert.deepEqual(
    withDocumentColumns(withExportColumns(saved), ['DOC_CATEGORY_1']),
    ['STATUS', 'JOB_TITLE', 'HAWB', 'EXPORT_INVOICE', 'DECLARATION_NO', 'DOC_CATEGORY_1', 'REVISION_NO']
  )
  // Import has neither Export column: document columns stay after HAWB.
  assert.deepEqual(withDocumentColumns(saved, ['DOC_CATEGORY_1']), ['STATUS', 'JOB_TITLE', 'HAWB', 'DOC_CATEGORY_1', 'REVISION_NO'])
})
