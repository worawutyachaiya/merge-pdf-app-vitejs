import { useMemo, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Collapse,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Tooltip,
  Typography
} from '@mui/material'
import type { MRT_ColumnDef } from 'material-react-table'
import { useDropzone } from 'react-dropzone'
import { useCheckPermission } from '@/_template/CheckPermission'
import { useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'
import type { ExportRecordImportResult, ExportRecordPreview } from '@/_workspace/types/merge-pdf/ExportRecord'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import Transition from '@/components/TransitionDialog'
import ExportRecordIssues from './ExportRecordIssues'
import ExportRecordTable from './ExportRecordTable'
import { droppedWorkbook } from './exportRecordDrop'

type Draft = ExportRecordPreview['drafts'][number]

function InvoiceList({ invoices }: { invoices: ExportRecordPreview['drafts'][number]['invoices'] }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Stack alignItems='flex-start'>
      <Typography variant='body2' sx={{ overflowWrap: 'anywhere' }}>
        {invoices[0]?.number}
      </Typography>
      {invoices.length > 1 && (
        <>
          <Button
            size='small'
            onClick={() => setExpanded(value => !value)}
            aria-expanded={expanded}
            sx={{ px: 0, minWidth: 0 }}
          >
            {expanded ? 'Show less' : `+${invoices.length - 1} more`}
          </Button>
          <Collapse in={expanded}>
            {invoices.slice(1).map(invoice => (
              <Typography key={invoice.number} variant='body2' sx={{ overflowWrap: 'anywhere' }}>
                {invoice.number}
              </Typography>
            ))}
          </Collapse>
        </>
      )}
    </Stack>
  )
}

const errorMessage = (error: unknown) =>
  error instanceof AxiosError && typeof error.response?.data?.Message === 'string'
    ? (error.response.data.Message as string)
    : error instanceof Error
      ? error.message
      : 'Unable to import Export Record'

export default function ExportRecordImport() {
  const { services, queryKey, MENU_ID } = useDocumentWorkflow()
  const checkPermission = useCheckPermission()
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<ExportRecordPreview | null>(null)
  const [result, setResult] = useState<ExportRecordImportResult | null>(null)
  const [operation, setOperation] = useState<'preview' | 'reserve' | null>(null)
  const busy = operation !== null
  const [error, setError] = useState('')
  const [updateDrafts, setUpdateDrafts] = useState(false)
  const [showIssues, setShowIssues] = useState(false)
  const appId = Number(import.meta.env.VITE_APPLICATION_ID)
  const canUpdate = Boolean(checkPermission(appId, MENU_ID, 'IS_UPDATE', false))
  const hasExistingDrafts = preview?.drafts.some(draft => draft.duplicate && draft.existingStatus === 'DRAFT') ?? false
  const columns = useMemo<MRT_ColumnDef<Draft>[]>(
    () => [
      { accessorKey: 'index', header: 'Index', size: 150 },
      { accessorKey: 'hawb', header: 'HAWB', size: 200 },
      {
        id: 'invoices',
        header: 'Invoices',
        size: 280,
        enableSorting: false,
        Cell: ({ row }) => <InvoiceList invoices={row.original.invoices} />
      },
      { accessorKey: 'invoiceDate', header: 'Inv Date', size: 160 },
      {
        id: 'action',
        header: 'Action',
        size: 180,
        enableSorting: false,
        Cell: ({ row: { original: draft } }) => (
          <Chip
            size='small'
            color={draft.duplicate ? 'default' : 'primary'}
            variant='outlined'
            label={
              !draft.duplicate
                ? 'Create draft'
                : draft.existingStatus === 'DRAFT'
                  ? updateDrafts
                    ? 'Update draft'
                    : 'Keep draft'
                  : draft.existingStatus === 'COMPLETED'
                    ? 'Skip completed'
                    : draft.existingStatus === 'CANCELLED'
                      ? 'Skip cancelled'
                      : 'Keep existing'
            }
          />
        )
      }
    ],
    [updateDrafts]
  )
  const reset = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError('')
    setUpdateDrafts(false)
    setShowIssues(false)
    if (input.current) input.current.value = ''
  }
  const selectFile = async (selected: File | undefined) => {
    reset()
    if (!selected) return
    setFile(selected)
    if (!/\.xlsx$/i.test(selected.name) || selected.size > 20 * 1024 * 1024) {
      setError('Select an .xlsx workbook up to 20 MiB')
      return
    }
    setOperation('preview')
    try {
      const response = await services.previewExportRecord(selected)
      if (!response.data.Status || !response.data.ResultOnDb[0]) throw new Error(response.data.Message)
      setPreview(response.data.ResultOnDb[0])
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOperation(null)
    }
  }
  const reserve = async () => {
    if (
      !file ||
      !preview ||
      !checkPermission(appId, MENU_ID, 'IS_CREATE') ||
      (updateDrafts && !checkPermission(appId, MENU_ID, 'IS_UPDATE'))
    )
      return
    setOperation('reserve')
    setError('')
    try {
      const response = await services.importExportRecord(file, updateDrafts)
      if (!response.data.Status || !response.data.ResultOnDb[0]) throw new Error(response.data.Message)
      setResult(response.data.ResultOnDb[0])
      void queryClient.invalidateQueries({ queryKey: [queryKey] })
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setOperation(null)
    }
  }
  const [downloadingTemplate, setDownloadingTemplate] = useState(false)
  const downloadTemplate = async () => {
    setDownloadingTemplate(true)
    try {
      const response = await services.exportRecordTemplate()
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = 'Export_Record_Template.xlsx'
      link.click()
      // หน่วงก่อน revoke เพราะบาง browser ยังอ่าน blob ไม่เสร็จตอน click() คืนค่า
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch {
      setError('Unable to download the Export Record template')
    } finally {
      setDownloadingTemplate(false)
    }
  }
  const { getRootProps, isDragActive } = useDropzone({
    noClick: true,
    noKeyboard: true,
    disabled: busy || !!result,
    onDrop: (accepted, rejected) => {
      const picked = droppedWorkbook([...accepted, ...rejected.map(item => item.file)])
      if ('error' in picked) {
        reset()
        setError(picked.error)
        return
      }
      void selectFile(picked.file)
    }
  })
  const close = () => {
    if (!busy) {
      setOpen(false)
      reset()
    }
  }
  return (
    <>
      <Button
        variant='contained'
        color='success'
        startIcon={<i className='tabler-file-import' />}
        onClick={() => {
          if (checkPermission(appId, MENU_ID, 'IS_CREATE')) {
            reset()
            setOpen(true)
          }
        }}
      >
        Import Export Record
      </Button>
      <Dialog
        open={open}
        fullWidth
        maxWidth='lg'
        TransitionComponent={Transition}
        disableEscapeKeyDown={busy}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') close()
        }}
        sx={{
          '& .MuiDialog-paper': { overflow: 'visible' },
          '& .MuiDialog-container': { justifyContent: 'center', alignItems: 'flex-start' }
        }}
        PaperProps={{
          sx: {
            top: 30,
            m: 0,
            maxHeight: 'calc(100dvh - 60px)',
            height: preview && !result ? 'min(820px, calc(100dvh - 60px))' : undefined
          }
        }}
      >
        <DialogTitle>
          <Typography variant='h5' component='span'>
            Import Export Record
          </Typography>
          <DialogCloseButton aria-label='Close Export Record import' disabled={busy} onClick={close} disableRipple>
            <i className='tabler-x' />
          </DialogCloseButton>
        </DialogTitle>
        <DialogContent
          {...getRootProps()}
          sx={{
            overflowX: 'hidden',
            minHeight: 0,
            position: 'relative',
            outline: isDragActive ? '2px dashed var(--mui-palette-success-main)' : 'none',
            outlineOffset: -8,
            bgcolor: isDragActive ? 'action.hover' : undefined
          }}
        >
          <Stack spacing={3} sx={{ minWidth: 0, minHeight: 0, height: preview && !result ? '100%' : undefined }}>
            <Stack direction='row' alignItems='center' useFlexGap flexWrap='wrap' spacing={2} sx={{ flexShrink: 0 }}>
              <Button variant='outlined' disabled={busy || !!result} onClick={() => input.current?.click()}>
                {operation === 'preview' ? 'Reading file…' : 'Choose Excel'}
              </Button>
              <Button
                variant='text'
                startIcon={<i className='tabler-download' />}
                disabled={downloadingTemplate}
                onClick={() => void downloadTemplate()}
              >
                {downloadingTemplate ? 'Downloading…' : 'Download template'}
              </Button>
              <input
                ref={input}
                hidden
                type='file'
                accept='.xlsx'
                disabled={busy || !!result}
                onChange={event => void selectFile(event.target.files?.[0])}
              />
              {file ? (
                <Typography variant='body2' color='text.secondary' sx={{ overflowWrap: 'anywhere' }}>
                  {file.name}
                </Typography>
              ) : (
                <Typography variant='body2' color='text.secondary'>
                  {isDragActive ? 'Drop the Excel file to read it' : 'or drag an .xlsx file into this window'}
                </Typography>
              )}
            </Stack>
            {error && <Alert severity='error'>{error}</Alert>}
            {result ? (
              <Alert severity='success'>
                Created: {result.created} · Updated: {result.updated} · Skipped:{' '}
                {result.unchanged + result.existing + result.completed + result.cancelled}
              </Alert>
            ) : (
              preview && (
                <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3, flex: 1, minHeight: 0 }}>
                  <Stack direction='row' spacing={2} useFlexGap flexWrap='wrap' sx={{ flexShrink: 0 }}>
                    <Chip size='small' label={`To create: ${preview.newCount}`} variant='outlined' />
                    <Chip size='small' label={`Already saved: ${preview.duplicateCount}`} variant='outlined' />
                  </Stack>
                  {preview.issues.length > 0 && (
                    <Alert
                      severity='error'
                      sx={{
                        flexShrink: 0,
                        alignItems: 'center',
                        py: 0.5,
                        '& .MuiAlert-action': { py: 0, alignItems: 'center' }
                      }}
                      action={
                        <Button
                          color='inherit'
                          size='small'
                          onClick={() => setShowIssues(value => !value)}
                          aria-pressed={showIssues}
                          aria-controls='export-record-issues-panel'
                        >
                          {showIssues ? 'Back to records' : 'View issues'}
                        </Button>
                      }
                    >
                      Fix {preview.issues.length} {preview.issues.length === 1 ? 'issue' : 'issues'}
                    </Alert>
                  )}
                  {!showIssues && hasExistingDrafts && canUpdate && (
                    <Tooltip title='Replace Excel details in saved drafts. PDFs and edits are kept.'>
                      <FormControlLabel
                        sx={{ flexShrink: 0, alignSelf: 'flex-start' }}
                        label='Update saved draft data'
                        control={
                          <Checkbox
                            checked={updateDrafts}
                            disabled={busy}
                            onChange={event => setUpdateDrafts(event.target.checked)}
                          />
                        }
                      />
                    </Tooltip>
                  )}
                  <Box sx={{ display: showIssues ? 'none' : 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
                    <ExportRecordTable
                      columns={columns}
                      data={preview.drafts}
                      maxHeight='100%'
                      getRowId={draft => `${draft.index}-${draft.hawb}`}
                      muiTableProps={{ 'aria-label': 'Export Record drafts to reserve' }}
                    />
                  </Box>
                  {preview.issues.length > 0 && (
                    <Box
                      id='export-record-issues-panel'
                      sx={{ display: showIssues ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0 }}
                    >
                      <ExportRecordIssues issues={preview.issues} />
                    </Box>
                  )}
                </Box>
              )
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant='tonal' color='secondary' disabled={busy} onClick={close}>
            Close
          </Button>
          {!result && (
            <Button
              variant='contained'
              color='success'
              loading={operation === 'reserve'}
              disabled={!preview?.draftCount || !!preview.issues.length || busy}
              onClick={() => void reserve()}
            >
              {operation === 'reserve' ? 'Reserving drafts…' : 'Reserve drafts'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}
