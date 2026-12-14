import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { VerticalMenuDataType } from '../src/types/menuTypes'
import { filterMenuByPermission } from '../src/_workspace/navigation/filterMenuByPermission'

const menu = [
  { label: 'Import Control', isSection: true, children: [] },
  { id: 714, label: 'Import Documents', href: '/merge-pdf' },
  { label: 'Export Control', isSection: true, children: [] },
  {
    id: 799,
    label: 'Export Documents',
    children: [
      { id: 802, label: 'Oversea', href: '/export-control/combination' },
      { id: 803, label: 'Document', href: '/export-control/document' },
      { id: 804, label: 'Domestics', href: '/export-control/domestics' }
    ]
  }
] as unknown as VerticalMenuDataType[]

const labels = (items: VerticalMenuDataType[]): unknown[] =>
  items.map(item => ('children' in item && item.children?.length ? [item.label, labels(item.children as VerticalMenuDataType[])] : item.label))

test('Export Documents shows only the permitted child menus', () => {
  const permissions = [{ id: 799, children: [{ id: 802 }, { id: 804 }] }]
  assert.deepEqual(labels(filterMenuByPermission(menu, permissions)), ['Export Control', ['Export Documents', ['Oversea', 'Domestics']]])
})

test('a parent without a permitted child is hidden, with its section', () => {
  assert.deepEqual(labels(filterMenuByPermission(menu, [{ id: 714 }, { id: 799 }])), ['Import Control', 'Import Documents'])
})
