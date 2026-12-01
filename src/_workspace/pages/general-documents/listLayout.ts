import { resolveColumnOrder } from '../merge-pdf/columnOrder'

export const generalDocumentColumnOrder = [
  'mrt-row-actions',
  'JOB_TITLE',
  'STATUS',
  'DOCUMENT_COUNT',
  'PAGE_COUNT',
  'OUTPUT_FILE_NAME',
  'UPDATE_DATE',
  'UPDATE_BY',
  'REVISION_NO',
  'CREATE_DATE',
  'CREATE_BY'
] as const

export const generalDocumentLayoutVersion = 2

export const generalDocumentColumnVisibility = Object.fromEntries(
  generalDocumentColumnOrder.map(column => [column, !['REVISION_NO', 'CREATE_DATE', 'CREATE_BY'].includes(column)])
)

// Discard the Combination columns from older saved layouts, including hidden
// filters and pinned columns, so they cannot reappear after a profile reload.
export const generalDocumentLayout = (
  saved: {
    columnOrder?: string[]
    columnOrderVersion?: number
    columnVisibility?: Record<string, boolean>
    columnPinning?: { left?: string[]; right?: string[] }
    columnFilters?: { id: string; value: unknown }[]
    sorting?: { id: string; desc: boolean }[]
  } = {}
) => {
  const allowed = new Set<string>(generalDocumentColumnOrder)
  const migrate = (saved.columnOrderVersion ?? 0) < generalDocumentLayoutVersion
  const sorting = saved.sorting?.filter(sort => allowed.has(sort.id))
  return {
    columnOrder: resolveColumnOrder(migrate ? [] : (saved.columnOrder ?? []), generalDocumentColumnOrder, false),
    columnOrderVersion: generalDocumentLayoutVersion,
    needsColumnOrderMigration: migrate,
    columnVisibility: {
      ...generalDocumentColumnVisibility,
      ...(!migrate &&
        Object.fromEntries(Object.entries(saved.columnVisibility ?? {}).filter(([id]) => allowed.has(id))))
    },
    columnPinning: {
      left: (saved.columnPinning?.left ?? ['mrt-row-actions']).filter(id => allowed.has(id)),
      right: (saved.columnPinning?.right ?? []).filter(id => allowed.has(id))
    },
    columnFilters: (saved.columnFilters ?? []).filter(filter => allowed.has(filter.id)),
    sorting: saved.sorting?.length === 0
      ? []
      : sorting?.length ? sorting : [{ id: 'UPDATE_DATE', desc: true }]
  }
}
