import assert from 'node:assert/strict'
import { test } from 'node:test'
import { generalDocumentColumnOrder, generalDocumentLayout } from '../src/_workspace/pages/general-documents/listLayout'

test('existing General Documents preferences migrate to a document library layout', () => {
  const layout = generalDocumentLayout({
    columnOrderVersion: 1,
    columnOrder: ['mrt-row-actions', 'DOC_CATEGORY_1', 'DOC_CATEGORY_2', 'HAWB', 'JOB_TITLE'],
    columnVisibility: { DOC_CATEGORY_1: true, HAWB: true, CREATE_DATE: true },
    columnPinning: { left: ['mrt-row-actions', 'DOC_CATEGORY_1'], right: ['HAWB'] },
    columnFilters: [{ id: 'DOC_CATEGORY_1', value: 1 }],
    sorting: [{ id: 'HAWB', desc: false }]
  })
  assert.deepEqual(layout.columnOrder, generalDocumentColumnOrder)
  assert.deepEqual(layout.columnPinning, { left: ['mrt-row-actions'], right: [] })
  assert.deepEqual(layout.columnFilters, [])
  assert.deepEqual(layout.sorting, [{ id: 'UPDATE_DATE', desc: true }])
  assert.equal(layout.columnVisibility.CREATE_DATE, false)
  assert.equal(layout.columnVisibility.HAWB, undefined)
  assert.equal(layout.needsColumnOrderMigration, true)
})

test('new library layouts keep user choices while dropping stale accounting columns', () => {
  const layout = generalDocumentLayout({
    columnOrderVersion: 2,
    columnOrder: ['JOB_TITLE', 'DOC_CATEGORY_10', 'STATUS', 'HAWB'],
    columnVisibility: { PAGE_COUNT: false, REVISION_NO: true, HAWB: true },
    columnFilters: [{ id: 'JOB_TITLE', value: 'Report' }, { id: 'DOC_CATEGORY_10', value: 1 }],
    sorting: [{ id: 'JOB_TITLE', desc: false }]
  })
  assert.deepEqual(layout.columnOrder.slice(0, 2), ['JOB_TITLE', 'STATUS'])
  assert.ok(layout.columnOrder.every(id => id !== 'HAWB' && !id.startsWith('DOC_CATEGORY_')))
  assert.equal(layout.columnVisibility.PAGE_COUNT, false)
  assert.equal(layout.columnVisibility.REVISION_NO, true)
  assert.deepEqual(layout.columnFilters, [{ id: 'JOB_TITLE', value: 'Report' }])
  assert.deepEqual(layout.sorting, [{ id: 'JOB_TITLE', desc: false }])
  assert.equal(layout.needsColumnOrderMigration, false)
})

test('cleared sorting stays cleared when saved preferences are loaded again', () => {
  for (const columnOrderVersion of [1, 2]) {
    const saved = JSON.parse(JSON.stringify({ columnOrderVersion, sorting: [] }))
    const loaded = generalDocumentLayout(saved)
    assert.deepEqual(loaded.sorting, [])
    assert.deepEqual(generalDocumentLayout(JSON.parse(JSON.stringify(loaded))).sorting, [])
  }
})

test('profiles without a saved sorting choice retain the initial date order', () => {
  assert.deepEqual(generalDocumentLayout().sorting, [{ id: 'UPDATE_DATE', desc: true }])
})
