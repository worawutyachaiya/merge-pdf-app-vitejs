import dayjs from 'dayjs'
import { MRT_FilterFns } from 'material-react-table'
import { z } from 'zod'

import type AxiosResponseI from '@/libs/axios/types/AxiosResponseInterface'
import UserProfileSettingProgramServices from '@/services/common-system/UserProfileSettingProgramServices'
import type { UserProfileSettingProgramI } from '@/types/common-system/UserProfileSettingProgram'
import { getUserData } from '@/utils/user-profile/userLoginProfile'
import { resolveColumnOrder } from './columnOrder'
import {
  generalDocumentColumnOrder,
  generalDocumentColumnVisibility,
  generalDocumentLayout
} from '../general-documents/listLayout'

export const declarationStatusOptions = [
  { value: 'HAS' as const, label: 'มีแล้ว' },
  { value: 'MISSING' as const, label: 'ยังไม่มี' }
]

export const mergePdfStatusOptions = [
  { value: 'DRAFT' as const, label: 'Draft' },
  { value: 'COMPLETED' as const, label: 'Completed' }
]

export const mergePdfDefaultColumnOrder = [
  'mrt-row-actions',
  'STATUS',
  'OUTPUT_FILE_NAME',
  'JOB_TITLE',
  'HAWB',
  'REVISION_NO',
  'DOCUMENT_COUNT',
  'PAGE_COUNT',
  'CREATE_DATE',
  'CREATE_BY',
  'UPDATE_DATE',
  'UPDATE_BY'
] as const

const columns = mergePdfDefaultColumnOrder

export const mergePdfListSchema = z.object({
  searchFilters: z.object({
    documentName: z.string(),
    hawb: z.string().max(1000),
    includingCancelled: z.boolean(),
    status: z.object({ value: z.enum(['DRAFT', 'COMPLETED']), label: z.string() }).nullable(),
    createdBy: z.string(),
    createDateFrom: z.date().nullable(),
    createDateTo: z.date().nullable(),
    updatedBy: z.string(),
    updateDateFrom: z.date().nullable(),
    updateDateTo: z.date().nullable(),
    // Export Control only
    merNo: z.string().max(255),
    declarationNo: z.string().max(255),
    declarationStatus: z.object({ value: z.enum(['HAS', 'MISSING']), label: z.string() }).nullable(),
    invoiceDateFrom: z.date().nullable(),
    invoiceDateTo: z.date().nullable()
  }),
  searchResults: z.object({
    pageSize: z.number().min(10),
    columnFilters: z.any(),
    sorting: z.array(z.object({ id: z.string(), desc: z.boolean() })),
    density: z.enum(['comfortable', 'compact', 'spacious']),
    columnVisibility: z.record(z.string(), z.boolean()),
    columnPinning: z.object({ left: z.array(z.string()).optional(), right: z.array(z.string()).optional() }),
    columnOrder: z.array(z.string()),
    columnSizing: z.record(z.string(), z.number().positive()),
    columnOrderVersion: z.number().optional(),
    exportSortingVersion: z.number().optional(),
    needsColumnOrderMigration: z.boolean().optional(),
    columnFilterFns: z.any()
  })
})

export type MergePdfListValues = z.infer<typeof mergePdfListSchema>

// Export Documents (Oversea, Document, Domestics) open with a plain table: no sort, no pinned column.
// Oversea then lists by INDEX newest first, Document/Domestics by update date (see MergePdfSearchResult).
const EXPORT_LAYOUT_VERSION = 6

const defaultListValues = (isGeneral = false, isExportFamily = false): MergePdfListValues => ({
  searchFilters: {
    documentName: '',
    hawb: '',
    status: null,
    includingCancelled: false,
    createdBy: '',
    createDateFrom: null,
    createDateTo: null,
    updatedBy: '',
    updateDateFrom: null,
    updateDateTo: null,
    merNo: '',
    invoiceDateFrom: null,
    invoiceDateTo: null,
    declarationNo: '',
    declarationStatus: null
  },
  searchResults: {
    pageSize: 10,
    columnFilters: [],
    sorting: isExportFamily ? [] : [{ id: 'UPDATE_DATE', desc: true }],
    ...(isExportFamily ? { exportSortingVersion: EXPORT_LAYOUT_VERSION } : {}),
    density: 'compact',
    columnVisibility: isGeneral
      ? generalDocumentColumnVisibility
      : Object.fromEntries(columns.map(column => [column, true])),
    columnPinning: { left: isExportFamily ? [] : ['mrt-row-actions'], right: [] },
    columnOrder: Array.from(isGeneral ? generalDocumentColumnOrder : columns),
    columnSizing: {},
    columnOrderVersion: isGeneral ? 2 : 1,
    needsColumnOrderMigration: false,
    columnFilterFns: {
      STATUS: MRT_FilterFns.equals.name,
      JOB_TITLE: MRT_FilterFns.contains.name,
      DOCUMENT_COUNT: MRT_FilterFns.equals.name,
      PAGE_COUNT: MRT_FilterFns.equals.name,
      CREATE_DATE: MRT_FilterFns.equals.name,
      CREATE_BY: MRT_FilterFns.contains.name,
      UPDATE_DATE: MRT_FilterFns.equals.name,
      UPDATE_BY: MRT_FilterFns.contains.name
    }
  }
})

export const fetchMergePdfListValues = async (
  menuId: number,
  isGeneral = false,
  isExportFamily = false
): Promise<MergePdfListValues> => {
  const defaults = defaultListValues(isGeneral, isExportFamily)
  if (menuId <= 0) return defaults

  try {
    const data = JSON.stringify({
      USER_ID: Number(getUserData().USER_ID),
      APPLICATION_ID: Number(import.meta.env.VITE_APPLICATION_ID),
      MENU_ID: menuId
    })
    const response =
      await UserProfileSettingProgramServices.getByUserIdAndApplicationIdAndMenuId<
        AxiosResponseI<UserProfileSettingProgramI<MergePdfListValues>>
      >(data)
    const saved = response.data.ResultOnDb?.[0]?.USER_PROFILE_SETTING_PROGRAM_DATA
    if (!saved) return defaults

    const currentColumns = new Set<string>(columns)
    const needsColumnOrderMigration = (saved.searchResults?.columnOrderVersion ?? 0) < 1
    const columnOrder = resolveColumnOrder(saved.searchResults?.columnOrder ?? [], columns, needsColumnOrderMigration)
    return {
      searchFilters: {
        ...defaults.searchFilters,
        ...saved.searchFilters,
        createDateFrom: restoreMergePdfSearchDate(saved.searchFilters?.createDateFrom),
        createDateTo: restoreMergePdfSearchDate(saved.searchFilters?.createDateTo),
        updateDateFrom: restoreMergePdfSearchDate(saved.searchFilters?.updateDateFrom),
        updateDateTo: restoreMergePdfSearchDate(saved.searchFilters?.updateDateTo),
        invoiceDateFrom: restoreMergePdfSearchDate(saved.searchFilters?.invoiceDateFrom),
        invoiceDateTo: restoreMergePdfSearchDate(saved.searchFilters?.invoiceDateTo),
        merNo: typeof saved.searchFilters?.merNo === 'string' ? saved.searchFilters.merNo : '',
        declarationNo: typeof saved.searchFilters?.declarationNo === 'string' ? saved.searchFilters.declarationNo : '',
        declarationStatus:
          declarationStatusOptions.find(option => option.value === saved.searchFilters?.declarationStatus?.value) ??
          null,
        ...(isGeneral ? { hawb: '' } : {})
      },
      searchResults: {
        ...defaults.searchResults,
        ...saved.searchResults,
        columnFilters: (saved.searchResults?.columnFilters ?? []).filter((filter: { id: string }) =>
          currentColumns.has(filter.id)
        ),
        columnOrder,
        columnSizing: Object.fromEntries(
          Object.entries(saved.searchResults?.columnSizing ?? {}).filter(
            ([, width]) => typeof width === 'number' && Number.isFinite(width) && width > 0
          )
        ),
        columnOrderVersion: 1,
        // Export: reset sort, pinning and widths once on saved profiles; users may change them afterwards.
        ...(isExportFamily && (saved.searchResults?.exportSortingVersion ?? 0) < EXPORT_LAYOUT_VERSION
          ? {
              sorting: defaults.searchResults.sorting,
              columnPinning: defaults.searchResults.columnPinning,
              columnSizing: {},
              exportSortingVersion: EXPORT_LAYOUT_VERSION
            }
          : {}),
        needsColumnOrderMigration,
        columnVisibility: { ...defaults.searchResults.columnVisibility, ...saved.searchResults?.columnVisibility },
        columnFilterFns: {
          ...defaults.searchResults.columnFilterFns,
          ...saved.searchResults?.columnFilterFns
        },
        ...(isGeneral ? generalDocumentLayout(saved.searchResults) : {})
      }
    }
  } catch {
    return defaults
  }
}

export const restoreMergePdfSearchDate = (value: Date | string | null | undefined): Date | null =>
  value && dayjs(value).isValid() ? dayjs(value).toDate() : null

export const formatMergePdfSearchDate = (value: Date | string | null | undefined): string | null =>
  value && dayjs(value).isValid() ? dayjs(value).format('YYYY-MM-DD HH:mm:ss') : null

// Invoice dates are calendar days without a time.
export const formatMergePdfSearchDay = (value: Date | string | null | undefined): string | null =>
  value && dayjs(value).isValid() ? dayjs(value).format('YYYY-MM-DD') : null
