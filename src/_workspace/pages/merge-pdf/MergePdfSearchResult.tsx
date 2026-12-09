import { useEffect, useMemo, useState } from 'react'

import AddIcon from '@mui/icons-material/Add'
import {
  Alert,
  Button,
  Card,
  CardHeader,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Tooltip,
  Stack,
  Typography
} from '@mui/material'
import { AxiosError } from 'axios'
import dayjs from 'dayjs'
import type {
  MRT_ColumnDef,
  MRT_ColumnFilterFnsState,
  MRT_ColumnFiltersState,
  MRT_ColumnOrderState,
  MRT_ColumnPinningState,
  MRT_DensityState,
  MRT_Row,
  MRT_SortingState,
  MRT_VisibilityState
} from 'material-react-table'
import { useFormContext, useWatch } from 'react-hook-form'
import { useUpdateEffect } from 'react-use'

import { useCheckPermission } from '@/_template/CheckPermission'
import { useDxContext } from '@/_template/DxContextProvider'
import { DxMRTTable } from '@/_template/DxMRTTable'
import { useMergePdfActions, useMergePdfJobs, useMergePdfNextCode } from '@/_workspace/react-query/hooks/useMergePdf'
import { useDocumentOrder } from '@/_workspace/react-query/hooks/useSettings'
import type { MergePdfJob } from '@/_workspace/types/merge-pdf/MergePdf'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import CustomTextField from '@/components/mui/TextField'
import Transition from '@/components/TransitionDialog'
import CategoryPdfPreviewModal from './CategoryPdfPreviewModal'
import MergePdfRestoreModal from './MergePdfRestoreModal'

import MergePdfDeleteModal from './MergePdfDeleteModal'
import MergePdfViewModal from './MergePdfViewModal'
import MergePdfPreviewModal from './MergePdfPreviewModal'
import { generalDocumentColumnOrder } from '../general-documents/listLayout'
import { mergePdfDefaultColumnOrder, type MergePdfListValues } from './validationSchema'
import { documentStatusColumns } from './documentStatus'
import { withDocumentColumns } from './columnOrder'
import DocumentStatusIndicator from './DocumentStatusIndicator'
import { formatMergePdfSearchDate } from './validationSchema'

import { useDocumentWorkflow } from './DocumentWorkflowContext'
import ExportRecordImport from '../export-control/ExportRecordImport'
import ExportInvoiceCell from '../export-control/ExportInvoiceCell'
import ExportRecordEditModal from '../export-control/ExportRecordEditModal'

interface Props {
  onOpen: (jobId: number) => void
  onAdd: (month: string, jobCode?: string) => Promise<boolean>
  creatingDraft: boolean
  refreshVersion: number
}

const monthPattern = /^\d{4}-(0[1-9]|1[0-2])$/

const parseDocumentNumber = (value: string, defaultMonth: string) => {
  const input = value.trim().toUpperCase()
  const year = defaultMonth.slice(2, 4)
  const code = /^\d{1,3}$/.test(input)
    ? `I${year}-${defaultMonth.slice(5, 7)}${input.padStart(2, '0')}`
    : /^\d{4,12}$/.test(input)
      ? `I${year}-${input}`
      : input
  const match = /^I(\d{2})-(\d{2})(\d{2,10})$/.exec(code)
  if (!match) return null
  const number = Number(match[3])
  if (number > 4_294_967_294) return null
  return {
    code: `I${match[1]}-${match[2]}${String(number).padStart(2, '0')}`,
    month: /^(0[1-9]|1[0-2])$/.test(match[2]) ? `${defaultMonth.slice(0, 2)}${match[1]}-${match[2]}` : defaultMonth
  }
}

const MergePdfSearchResult = ({ onOpen, onAdd, creatingDraft, refreshVersion }: Props) => {
  const { MENU_ID, isGeneral, isExport } = useDocumentWorkflow()
  const { isEnableFetching, setIsEnableFetching, pagination, setPagination } = useDxContext()
  const { control, getValues, setValue } = useFormContext<MergePdfListValues>()
  const checkPermission = useCheckPermission()
  const canEditHawb =
    !isExport && Boolean(checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE', false))
  const canEditExport =
    isExport && Boolean(checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE', false))
  const [exportEdit, setExportEdit] = useState<MergePdfJob | null>(null)
  const { updateHawb } = useMergePdfActions()
  const [hawbEdit, setHawbEdit] = useState<{ job: MergePdfJob; value: string } | null>(null)
  const [hawbError, setHawbError] = useState('')
  const { data: settings } = useDocumentOrder(!isGeneral)
  const categoryColumns = useMemo(
    () => (isGeneral ? [] : documentStatusColumns(settings?.data.Status ? settings.data.ResultOnDb : [])),
    [settings, isGeneral]
  )
  const [currentMonth] = useState(() =>
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Bangkok', year: 'numeric', month: '2-digit' }).format(new Date())
  )
  const [chosenMonth, setChosenMonth] = useState<string>()
  const [manualCode, setManualCode] = useState<string | null>(null)
  const nextCode = useMergePdfNextCode(
    !isGeneral && !isExport && (chosenMonth === undefined || monthPattern.test(chosenMonth)),
    chosenMonth,
    true
  )
  const suggestedCode = nextCode.data?.data.Status ? (nextCode.data.data.ResultOnDb[0]?.code ?? '') : ''
  const monthFromSuggestion = parseDocumentNumber(suggestedCode, currentMonth)?.month
  const baseMonth = chosenMonth ?? monthFromSuggestion ?? currentMonth
  const requested = manualCode?.trim() ? parseDocumentNumber(manualCode, baseMonth || currentMonth) : null
  const documentMonth = requested?.month ?? baseMonth
  const invalidManualCode = Boolean(manualCode?.trim() && !requested)
  const [openView, setOpenView] = useState(false)
  const [openDelete, setOpenDelete] = useState(false)
  const [restoreJob, setRestoreJob] = useState<MergePdfJob | null>(null)
  const [categoryPreview, setCategoryPreview] = useState<{ job: MergePdfJob; categoryId: number; name: string } | null>(
    null
  )
  const [previewJob, setPreviewJob] = useState<MergePdfJob | null>(null)
  const [rowSelected, setRowSelected] = useState<MRT_Row<MergePdfJob> | null>(null)
  const [columnVisibility, setColumnVisibility] = useState<MRT_VisibilityState>(
    getValues('searchResults.columnVisibility')
  )
  const [columnOrder, setColumnOrder] = useState<MRT_ColumnOrderState>(getValues('searchResults.columnOrder'))
  const columnSizing = useWatch({ name: 'searchResults.columnSizing', control })
  const [columnPinning, setColumnPinning] = useState<MRT_ColumnPinningState>(getValues('searchResults.columnPinning'))
  const [density, setDensity] = useState<MRT_DensityState>(getValues('searchResults.density'))
  const [columnFilters, setColumnFilters] = useState<MRT_ColumnFiltersState>(getValues('searchResults.columnFilters'))
  const [sorting, setSorting] = useState<MRT_SortingState>(getValues('searchResults.sorting'))
  const [columnFilterFns, setColumnFilterFns] = useState<MRT_ColumnFilterFnsState>(
    getValues('searchResults.columnFilterFns')
  )

  useEffect(() => {
    setPagination(previous => ({ ...previous, pageSize: getValues('searchResults.pageSize') }))
  }, [getValues, setPagination])
  useUpdateEffect(() => setValue('searchResults.pageSize', pagination.pageSize), [pagination.pageSize, setValue])

  const filters = getValues('searchFilters')
  const titleFilter = String(columnFilters.find(filter => filter.id === 'JOB_TITLE')?.value ?? '')
  const updateByFilter = String(columnFilters.find(filter => filter.id === 'UPDATE_BY')?.value ?? '')
  const firstSort = sorting[0]
  const sortableColumns = ['JOB_TITLE', 'STATUS', 'DOCUMENT_COUNT', 'PAGE_COUNT', 'UPDATE_DATE', 'UPDATE_BY'] as const
  type SortColumn = (typeof sortableColumns)[number]
  const sortBy: SortColumn = sortableColumns.includes(firstSort?.id as SortColumn)
    ? (firstSort.id as SortColumn)
    : 'UPDATE_DATE'
  const jobs = useMergePdfJobs(
    {
      search: filters.documentName,
      hawb: isGeneral ? '' : filters.hawb.trim(),
      includingCancelled: filters.includingCancelled,
      status: filters.status?.value ?? 'ALL',
      page: pagination.pageIndex + 1,
      pageSize: pagination.pageSize,
      titleFilter,
      updateByFilter,
      sortBy,
      sortDesc: firstSort?.desc ?? true,
      createdBy: filters.createdBy.trim(),
      createDateFrom: formatMergePdfSearchDate(filters.createDateFrom),
      createDateTo: formatMergePdfSearchDate(filters.createDateTo),
      updatedBy: filters.updatedBy.trim(),
      updateDateFrom: formatMergePdfSearchDate(filters.updateDateFrom),
      updateDateTo: formatMergePdfSearchDate(filters.updateDateTo)
    },
    isEnableFetching
  )

  const saveHawb = async (hawb: string | null) => {
    if (!hawbEdit || updateHawb.isPending) return
    const { JOB_ID: jobId, ROW_VERSION: rowVersion } = hawbEdit.job
    setHawbError('')
    try {
      await updateHawb.mutateAsync({ jobId, rowVersion, hawb })
      setHawbEdit(null)
      void jobs.refetch()
    } catch (error) {
      const response = error instanceof AxiosError ? error.response : undefined
      if (response?.status === 409) {
        const refreshed = await jobs.refetch()
        const latest = refreshed.data?.data.ResultOnDb.find(job => job.JOB_ID === jobId)
        if (latest) setHawbEdit(current => (current?.job.JOB_ID === jobId ? { ...current, job: latest } : current))
      }
      const message = response?.data?.Message
      setHawbError(typeof message === 'string' ? message : 'Could not save HAWB.')
    }
  }

  useEffect(() => {
    if (!jobs.isFetching) setIsEnableFetching(false)
  }, [jobs.isFetching, setIsEnableFetching])
  useUpdateEffect(() => setIsEnableFetching(true), [JSON.stringify([columnFilters, sorting, pagination])])
  useUpdateEffect(() => setIsEnableFetching(true), [refreshVersion])
  useEffect(() => {
    setValue('searchResults.columnFilters', columnFilters)
    setValue('searchResults.sorting', sorting)
    setValue('searchResults.density', density)
    setValue('searchResults.columnVisibility', columnVisibility)
    setValue('searchResults.columnPinning', columnPinning)
    setValue('searchResults.columnOrder', columnOrder)
    setValue('searchResults.columnFilterFns', columnFilterFns)
  }, [columnFilters, sorting, density, columnVisibility, columnPinning, columnOrder, columnFilterFns, setValue])

  const columns = useMemo<MRT_ColumnDef<MergePdfJob>[]>(
    () =>
      (
        [
          {
            accessorKey: 'STATUS',
            header: 'STATUS',
            size: 140,
            enableColumnFilter: false,
            Cell: ({ row }) => (
              <Chip
                size='small'
                variant='tonal'
                color={row.original.INUSE === 0 ? 'error' : row.original.STATUS === 'COMPLETED' ? 'success' : 'warning'}
                label={
                  row.original.INUSE === 0
                    ? 'Cancelled'
                    : row.original.STATUS === 'COMPLETED'
                      ? 'Completed'
                      : row.original.STATUS === 'DRAFT'
                        ? 'Draft'
                        : 'Completing'
                }
              />
            )
          },
          {
            accessorKey: 'OUTPUT_FILE_NAME',
            header: 'PDF FILE',
            size: 180,
            enableSorting: false,
            enableColumnFilter: false,
            Cell: ({ row }) =>
              row.original.OUTPUT_FILE_NAME ? (
                <Button
                  onClick={() => {
                    setPreviewJob(row.original)
                  }}
                  size='small'
                  title={row.original.OUTPUT_FILE_NAME}
                  sx={{ maxWidth: '100%', minWidth: 0 }}
                  disabled={row.original.INUSE === 0}
                  startIcon={<i className='tabler-folder-open' />}
                >
                  <Typography component='span' variant='inherit' noWrap>
                    {row.original.OUTPUT_FILE_NAME}
                  </Typography>
                </Button>
              ) : (
                '-'
              )
          },
          {
            accessorKey: 'JOB_TITLE',
            header: isExport ? 'INDEX' : 'DOCUMENT NAME',
            size: 240,
            filterVariant: 'text',
            columnFilterModeOptions: ['contains'],
            filterFn: 'contains',
            Cell: ({ row }) =>
              !isGeneral && /^I\d{2}-\d{4,}$/.test(row.original.JOB_CODE)
                ? row.original.JOB_CODE
                : row.original.JOB_TITLE
          },
          {
            accessorKey: 'HAWB',
            header: 'HAWB',
            size: 190,
            minSize: 85,
            enableSorting: false,
            enableColumnFilter: false,
            Cell: ({ row }) => {
              const job = row.original
              return (
                <Stack direction='row' alignItems='center' spacing={1} sx={{ minWidth: 0, width: '100%' }}>
                  <Typography
                    component='span'
                    variant='inherit'
                    noWrap
                    sx={{ flex: 1, minWidth: 0 }}
                    title={job.HAWB ?? undefined}
                  >
                    {job.HAWB || '—'}
                  </Typography>
                  {canEditHawb && job.INUSE === 1 && job.STATUS !== 'COMPLETING' && (
                    <Tooltip title='Edit HAWB'>
                      <IconButton
                        size='small'
                        aria-label={`Edit HAWB for ${job.JOB_TITLE}`}
                        onClick={() => {
                          setHawbError('')
                          setHawbEdit({ job, value: job.HAWB ?? '' })
                        }}
                      >
                        <i className='tabler-edit' />
                      </IconButton>
                    </Tooltip>
                  )}
                  {canEditExport && job.INUSE === 1 && job.STATUS === 'DRAFT' && (
                    <Tooltip title='Edit HAWB / Invoice'>
                      <IconButton
                        size='small'
                        aria-label={`Edit Export details for ${job.JOB_TITLE}`}
                        onClick={() => setExportEdit(job)}
                      >
                        <i className='tabler-edit' />
                      </IconButton>
                    </Tooltip>
                  )}
                </Stack>
              )
            }
          },
          ...(isExport
            ? [
                {
                  accessorKey: 'EXPORT_INVOICE',
                  header: 'INVOICE',
                  size: 260,
                  minSize: 180,
                  maxSize: 320,
                  enableSorting: false,
                  enableColumnFilter: false,
                  Cell: ({ row }) => <ExportInvoiceCell value={row.original.EXPORT_INVOICE} />
                } as MRT_ColumnDef<MergePdfJob>
              ]
            : []),
          ...categoryColumns.map<MRT_ColumnDef<MergePdfJob>>(category => ({
            id: category.id,
            header: category.name,
            accessorFn: job => job.DOCUMENT_PAGE_COUNTS?.[category.categoryId],
            size: Math.max(75, Math.min(220, category.name.length * 8 + 24)),
            minSize: 55,
            grow: false,
            enableSorting: false,
            enableColumnFilter: false,
            enableColumnActions: false,
            enableColumnOrdering: false,
            muiTableHeadCellProps: { align: 'center' },
            muiTableBodyCellProps: { align: 'center' },
            Cell: ({ row }) => {
              const counts = row.original.DOCUMENT_PAGE_COUNTS
              const count = counts ? (counts[category.categoryId] ?? 0) : undefined
              const indicator = (
                <DocumentStatusIndicator required={category.required} name={category.name} pageCount={count} />
              )
              return (count ?? 0) > 0 && row.original.INUSE === 1 ? (
                <IconButton
                  size='small'
                  aria-label={`View ${category.name} for ${row.original.JOB_TITLE}`}
                  onClick={() =>
                    setCategoryPreview({ job: row.original, categoryId: category.categoryId, name: category.name })
                  }
                >
                  {indicator}
                </IconButton>
              ) : (
                indicator
              )
            }
          })),
          {
            accessorKey: 'REVISION_NO',
            header: 'REVISION',
            size: 150,
            enableSorting: false,
            enableColumnFilter: false,
            Cell: ({ row }) => (row.original.REVISION_NO > 0 ? row.original.REVISION_NO : '-')
          },
          { accessorKey: 'DOCUMENT_COUNT', header: 'FILES', size: 155, enableColumnFilter: false },
          { accessorKey: 'PAGE_COUNT', header: 'PAGES', size: 155, enableColumnFilter: false },
          {
            accessorKey: 'CREATE_DATE',
            header: 'CREATE DATE',
            size: 190,
            enableColumnFilter: false,
            Cell: ({ row }) =>
              row.original.CREATE_DATE ? dayjs(row.original.CREATE_DATE).format('DD-MMM-YYYY HH:mm:ss') : '-'
          },
          {
            accessorKey: 'CREATE_BY',
            header: 'CREATE BY',
            size: 160,
            filterVariant: 'text',
            columnFilterModeOptions: ['contains'],
            filterFn: 'contains',
            Cell: ({ row }) => row.original.CREATE_BY ?? '-'
          },
          {
            accessorKey: 'UPDATE_DATE',
            header: 'UPDATE DATE',
            size: 190,
            enableColumnFilter: false,
            Cell: ({ row }) => dayjs(row.original.UPDATE_DATE).format('DD-MMM-YYYY HH:mm:ss')
          },
          {
            accessorKey: 'UPDATE_BY',
            header: 'UPDATE BY',
            size: 160,
            filterVariant: 'text',
            columnFilterModeOptions: ['contains'],
            filterFn: 'contains'
          }
        ] as MRT_ColumnDef<MergePdfJob>[]
      ).filter(column => !isGeneral || column.accessorKey !== 'HAWB'),
    [canEditHawb, canEditExport, categoryColumns, isGeneral, isExport]
  )

  return (
    <>
      <Card>
        <CardHeader
          title='Search result'
          titleTypographyProps={{ variant: 'h5' }}
          sx={{ flexWrap: 'wrap', gap: 2, '& .MuiCardHeader-action': { m: 0, alignSelf: 'center' } }}
          action={
            isExport ? (
              <ExportRecordImport />
            ) : (
              <Stack direction='row' spacing={2} useFlexGap flexWrap='wrap' alignItems='flex-start'>
                {!isGeneral && (
                  <>
                    <CustomTextField
                      type='month'
                      label='Document month'
                      value={documentMonth}
                      disabled={creatingDraft}
                      onChange={event => {
                        setChosenMonth(event.target.value)
                        setManualCode(null)
                      }}
                      slotProps={{ inputLabel: { shrink: true } }}
                    />
                    <CustomTextField
                      label='Document number'
                      value={manualCode ?? suggestedCode}
                      placeholder={suggestedCode || (nextCode.isFetching ? 'Loading…' : 'IYY-NNNN')}
                      disabled={creatingDraft}
                      error={invalidManualCode}
                      helperText={
                        invalidManualCode
                          ? 'Use an IYY-NNNN code or enter the number.'
                          : nextCode.isError && !requested
                            ? 'Could not load the next number.'
                            : undefined
                      }
                      onChange={event => setManualCode(event.target.value)}
                      slotProps={{ htmlInput: { maxLength: 16, spellCheck: false } }}
                      sx={{ width: 185 }}
                    />
                  </>
                )}
                <Button
                  variant='contained'
                  startIcon={<AddIcon />}
                  color='success'
                  className='rounded-3xl'
                  sx={{ whiteSpace: 'nowrap', mt: isGeneral ? 0 : 5 }}
                  loading={creatingDraft}
                  disabled={
                    !isGeneral &&
                    (!monthPattern.test(documentMonth) || invalidManualCode || (!requested && !suggestedCode))
                  }
                  onClick={async () => {
                    if (!checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_CREATE')) return
                    if (await onAdd(documentMonth, isGeneral ? undefined : requested?.code)) {
                      if (!isGeneral && requested && requested.month !== baseMonth) setChosenMonth(requested.month)
                      setManualCode(null)
                    }
                  }}
                >
                  Add New
                </Button>
              </Stack>
            )
          }
        />
        <DxMRTTable
          columns={columns}
          data={jobs.data?.data.ResultOnDb ?? []}
          rowCount={jobs.data?.data.TotalCountOnDb ?? 0}
          onColumnFiltersChange={setColumnFilters}
          onColumnFilterFnsChange={setColumnFilterFns}
          onPaginationChange={setPagination}
          onSortingChange={setSorting}
          onColumnVisibilityChange={setColumnVisibility}
          onDensityChange={setDensity}
          onColumnPinningChange={setColumnPinning}
          onColumnOrderChange={setColumnOrder}
          onColumnSizingChange={update => {
            const current = getValues('searchResults.columnSizing')
            setValue('searchResults.columnSizing', typeof update === 'function' ? update(current) : update)
          }}
          columnResizeMode='onEnd'
          layoutMode='grid-no-grow'
          defaultColumn={{ minSize: 55 }}
          displayColumnDefOptions={{
            'mrt-row-actions': {
              header: 'Actions',
              size: 135,
              minSize: 112,
              enableResizing: true,
              grow: false,
              muiTableHeadCellProps: { align: 'center' },
              muiTableBodyCellProps: { align: 'center' }
            }
          }}
          initialState={{
            showColumnFilters: columnFilters.length > 0,
            columnOrder: [...(isGeneral ? generalDocumentColumnOrder : mergePdfDefaultColumnOrder)]
          }}
          state={{
            columnFilters,
            pagination,
            showAlertBanner: jobs.isError || jobs.data?.data.Status === false,
            isLoading: jobs.isLoading,
            showProgressBars: jobs.isRefetching,
            sorting,
            density,
            columnVisibility,
            columnSizing,
            columnPinning,
            columnOrder: isGeneral
              ? columnOrder.filter(id =>
                  generalDocumentColumnOrder.includes(id as (typeof generalDocumentColumnOrder)[number])
                )
              : withDocumentColumns(
                  isExport && !columnOrder.includes('EXPORT_INVOICE')
                    ? [
                        ...columnOrder.slice(0, columnOrder.indexOf('HAWB') + 1),
                        'EXPORT_INVOICE',
                        ...columnOrder.slice(columnOrder.indexOf('HAWB') + 1)
                      ]
                    : columnOrder,
                  categoryColumns.map(category => category.id)
                ),
            columnFilterFns
          }}
          renderRowActions={({ row }) => (
            <Stack direction='row' justifyContent='center' spacing={0.5}>
              {row.original.INUSE === 0 ? (
                <Tooltip title='Restore'>
                  <IconButton
                    color='success'
                    aria-label='Restore document'
                    onClick={() => {
                      if (checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE'))
                        setRestoreJob(row.original)
                    }}
                  >
                    <i className='tabler-restore' />
                  </IconButton>
                </Tooltip>
              ) : (
                <>
                  <Tooltip title='View'>
                    <IconButton
                      aria-label='View document'
                      onClick={() => {
                        setRowSelected(row)
                        setOpenView(true)
                      }}
                    >
                      <i className='tabler-eye' />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title='Edit'>
                    <span>
                      <IconButton
                        color='primary'
                        aria-label='Edit document'
                        disabled={row.original.STATUS === 'COMPLETING'}
                        onClick={() => {
                          if (checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE'))
                            onOpen(row.original.JOB_ID)
                        }}
                      >
                        <i className='tabler-edit' />
                      </IconButton>
                    </span>
                  </Tooltip>
                  <Tooltip title='Delete'>
                    <span>
                      <IconButton
                        color='error'
                        aria-label='Delete document'
                        disabled={row.original.STATUS === 'COMPLETING'}
                        onClick={() => {
                          if (checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_DELETE')) {
                            setRowSelected(row)
                            setOpenDelete(true)
                          }
                        }}
                      >
                        <i className='tabler-trash' />
                      </IconButton>
                    </span>
                  </Tooltip>
                </>
              )}
            </Stack>
          )}
          isError={jobs.isError}
        />
      </Card>
      <Dialog
        open={hawbEdit !== null}
        fullWidth
        maxWidth='xs'
        aria-labelledby='merge-pdf-hawb-title'
        TransitionComponent={Transition}
        disableEscapeKeyDown={updateHawb.isPending}
        onClose={(_, reason) => {
          if (!updateHawb.isPending && reason !== 'backdropClick') setHawbEdit(null)
        }}
        sx={{
          '& .MuiDialog-paper': { overflow: 'visible' },
          '& .MuiDialog-container': { justifyContent: 'center', alignItems: 'center' }
        }}
      >
        <DialogTitle id='merge-pdf-hawb-title'>
          <Typography variant='h5' component='span'>
            Edit HAWB
          </Typography>
          <DialogCloseButton
            aria-label='Close Edit HAWB'
            onClick={() => setHawbEdit(null)}
            disabled={updateHawb.isPending}
            disableRipple
          >
            <i className='tabler-x' />
          </DialogCloseButton>
        </DialogTitle>
        <DialogContent>
          {hawbError && (
            <Alert severity='error' sx={{ mb: 2 }}>
              {hawbError}
            </Alert>
          )}
          <CustomTextField
            autoFocus
            fullWidth
            label='HAWB'
            multiline
            maxRows={4}
            value={hawbEdit?.value ?? ''}
            disabled={updateHawb.isPending}
            slotProps={{ htmlInput: { maxLength: 1000 } }}
            onChange={event => setHawbEdit(current => (current ? { ...current, value: event.target.value } : current))}
          />
        </DialogContent>
        <DialogActions sx={{ flexWrap: 'wrap' }}>
          {hawbEdit?.job.HAWB_OVERRIDE != null && (
            <Button disabled={updateHawb.isPending} onClick={() => void saveHawb(null)}>
              Use detected value
            </Button>
          )}
          <Button variant='tonal' color='secondary' disabled={updateHawb.isPending} onClick={() => setHawbEdit(null)}>
            Close
          </Button>
          <Button
            variant='contained'
            color='success'
            loading={updateHawb.isPending}
            onClick={() => void saveHawb(hawbEdit?.value ?? '')}
          >
            Save &amp; Complete
          </Button>
        </DialogActions>
      </Dialog>
      {openDelete && rowSelected && (
        <MergePdfDeleteModal
          job={rowSelected.original}
          onClose={() => {
            setOpenDelete(false)
            setRowSelected(null)
          }}
          onDeleted={() => {
            setPagination(previous => ({ ...previous, pageIndex: 0 }))
            setIsEnableFetching(true)
          }}
        />
      )}
      {openView && (
        <MergePdfViewModal
          open={openView}
          job={rowSelected?.original ?? null}
          onClose={() => {
            setOpenView(false)
            setRowSelected(null)
          }}
        />
      )}
      {exportEdit && (
        <ExportRecordEditModal
          key={exportEdit.JOB_ID}
          job={exportEdit}
          onClose={() => setExportEdit(null)}
          onSaved={() => void jobs.refetch()}
        />
      )}
      {categoryPreview && (
        <CategoryPdfPreviewModal
          job={categoryPreview.job}
          categoryId={categoryPreview.categoryId}
          categoryName={categoryPreview.name}
          onClose={() => setCategoryPreview(null)}
        />
      )}
      {restoreJob && (
        <MergePdfRestoreModal
          job={restoreJob}
          onClose={() => setRestoreJob(null)}
          onRestored={() => setIsEnableFetching(true)}
        />
      )}
      {previewJob && <MergePdfPreviewModal open job={previewJob} onClose={() => setPreviewJob(null)} />}
    </>
  )
}

export default MergePdfSearchResult
