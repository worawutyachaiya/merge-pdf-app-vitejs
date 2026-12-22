import assert from 'node:assert/strict'
import { test } from 'node:test'
import { cleanOtherDescriptions, otherDescriptionIssue } from '../src/_workspace/pages/settings/otherDescriptions'

test('the UAT default list is valid', () => {
  assert.equal(otherDescriptionIssue(['Shipping Invoice', 'Delivery Order/Transaction Record', '2nd Packing']), null)
  assert.equal(otherDescriptionIssue([]), null)
})

test('empty, too long, duplicated or too many descriptions cannot be saved', () => {
  assert.match(otherDescriptionIssue(['A', '   '])!, /empty row/)
  assert.match(otherDescriptionIssue(['x'.repeat(201)])!, /at most 200/)
  assert.equal(otherDescriptionIssue(['x'.repeat(200)]), null)
  assert.match(otherDescriptionIssue(['2nd Packing', ' 2ND  packing '])!, /different name/)
  assert.match(otherDescriptionIssue(Array.from({ length: 51 }, (_, i) => `D${i}`))!, /at most 50/)
  assert.equal(otherDescriptionIssue(Array.from({ length: 50 }, (_, i) => `D${i}`)), null)
})

test('names are trimmed and inner spaces collapsed like the API', () => {
  assert.deepEqual(cleanOtherDescriptions(['  Shipping   Invoice ', 'MSDS']), ['Shipping Invoice', 'MSDS'])
})
