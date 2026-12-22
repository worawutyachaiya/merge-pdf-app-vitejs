import assert from 'node:assert/strict'
import { test } from 'node:test'
import { initialDateRangeOpen } from '../src/_workspace/pages/merge-pdf/dateRangeFilters'

const empty = { createdBy: '', createDateFrom: null, createDateTo: null, updatedBy: '', updateDateFrom: null, updateDateTo: null }

test('Export menus start with Date range collapsed when nothing is filtered', () => {
  assert.equal(initialDateRangeOpen(true, empty), false)
  // ช่องว่างล้วนไม่นับว่ามีการกรอง
  assert.equal(initialDateRangeOpen(true, { ...empty, createdBy: '   ', updatedBy: '\t' }), false)
})

test('Export menus open Date range when a saved filter would otherwise be hidden', () => {
  assert.equal(initialDateRangeOpen(true, { ...empty, createdBy: 'S000' }), true)
  assert.equal(initialDateRangeOpen(true, { ...empty, updatedBy: 'S000' }), true)
  for (const key of ['createDateFrom', 'createDateTo', 'updateDateFrom', 'updateDateTo'] as const)
    assert.equal(initialDateRangeOpen(true, { ...empty, [key]: new Date('2026-12-01T08:00:00') }), true, key)
})

test('Import keeps Date range open as before', () => {
  assert.equal(initialDateRangeOpen(false, empty), true)
})

test('form values that are not loaded yet do not crash the page', () => {
  // หน้าขาวตอน UAT: searchFilters ยังเป็น undefined ตอน render แรก
  assert.equal(initialDateRangeOpen(true, undefined), false)
  assert.equal(initialDateRangeOpen(true, null), false)
  assert.equal(initialDateRangeOpen(true, {}), false)
  assert.equal(initialDateRangeOpen(false, undefined), true)
})
