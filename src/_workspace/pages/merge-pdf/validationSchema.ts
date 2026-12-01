import dayjs from 'dayjs'
import { MRT_FilterFns } from 'material-react-table'
import { z } from 'zod'

import type AxiosResponseI from '@/libs/axios/types/AxiosResponseInterface'
import UserProfileSettingProgramServices from '@/services/common-system/UserProfileSettingProgramServices'
import type { UserProfileSettingProgramI } from '@/types/common-system/UserProfileSettingProgram'
import { getUserData } from '@/utils/user-profile/userLoginProfile'
import { resolveColumnOrder } from './columnOrder'
import { generalDocumentColumnOrder, generalDocumentColumnVisibility, generalDocumentLayout } from '../general-documents/listLayout'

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
    updateDateTo: z.date().nullable()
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
    needsColumnOrderMigration: z.boolean().optional(),
    columnFilterFns: z.any()
  })
})

export type MergePdfListValues = z.infer<typeof mergePdfListSchema>

const defaultListValues = (isGeneral = false): MergePdfListValues => ({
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
    updateDateTo: null
  },
  searchResults: {
    pageSize: 10,
    columnFilters: [],
    sorting: [{ id: 'UPDATE_DATE', desc: true }],
    density: 'compact',
    columnVisibility: isGeneral ? generalDocumentColumnVisibility : Object.fromEntries(columns.map(column => [column, true])),
    columnPinning: { left: ['mrt-row-actions'], right: [] },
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

export const fetchMergePdfListValues = async (menuId: number, isGeneral = false): Promise<MergePdfListValues> => {
  const defaults = defaultListValues(isGeneral)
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
    const columnOrder = resolveColumnOrder(
      saved.searchResults?.columnOrder ?? [],
      columns,
      needsColumnOrderMigration
    )
    return {
      searchFilters: {
        ...defaults.searchFilters,
        ...saved.searchFilters,
        createDateFrom: restoreMergePdfSearchDate(saved.searchFilters?.createDateFrom),
        createDateTo: restoreMergePdfSearchDate(saved.searchFilters?.createDateTo),
        updateDateFrom: restoreMergePdfSearchDate(saved.searchFilters?.updateDateFrom),
        updateDateTo: restoreMergePdfSearchDate(saved.searchFilters?.updateDateTo),
        ...(isGeneral ? { hawb: '' } : {})
      },
      searchResults: {
        ...defaults.searchResults,
        ...saved.searchResults,
        columnFilters: (saved.searchResults?.columnFilters ?? []).filter((filter: { id: string }) =>
          currentColumns.has(filter.id)
        ),
        columnOrder,
        columnSizing: Object.fromEntries(Object.entries(saved.searchResults?.columnSizing ?? {}).filter(
          ([, width]) => typeof width === 'number' && Number.isFinite(width) && width > 0
        )),
        columnOrderVersion: 1,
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
