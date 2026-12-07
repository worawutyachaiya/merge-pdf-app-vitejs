import { useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography
} from '@mui/material'
import { useCheckPermission } from '@/_template/CheckPermission'
import { useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'
import type { ExportRecordImportResult, ExportRecordPreview } from '@/_workspace/types/merge-pdf/ExportRecord'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import Transition from '@/components/TransitionDialog'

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
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [updateDrafts, setUpdateDrafts] = useState(false)
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const appId = Number(import.meta.env.VITE_APPLICATION_ID)
  const canUpdate = Boolean(checkPermission(appId, MENU_ID, 'IS_UPDATE', false))
  const reset = () => {
    setFile(null)
    setPreview(null)
    setResult(null)
    setError('')
    setUpdateDrafts(false)
    setPage(0)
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
    setBusy(true)
    try {
      const response = await services.previewExportRecord(selected)
      if (!response.data.Status || !response.data.ResultOnDb[0]) throw new Error(response.data.Message)
      setPreview(response.data.ResultOnDb[0])
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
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
    setBusy(true)
    setError('')
    try {
      const response = await services.importExportRecord(file, updateDrafts)
      if (!response.data.Status || !response.data.ResultOnDb[0]) throw new Error(response.data.Message)
      setResult(response.data.ResultOnDb[0])
      await queryClient.invalidateQueries({ queryKey: [queryKey] })
    } catch (error) {
      setError(errorMessage(error))
    } finally {
      setBusy(false)
    }
  }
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
        PaperProps={{ sx: { top: 30, m: 0, maxHeight: 'calc(100dvh - 60px)' } }}
      >
        <DialogTitle>
          <Typography variant='h5' component='span'>
            Import Export Record
          </Typography>
          <DialogCloseButton aria-label='Close Export Record import' disabled={busy} onClick={close} disableRipple>
            <i className='tabler-x' />
          </DialogCloseButton>
        </DialogTitle>
        <DialogContent sx={{ overflowX: 'hidden' }}>
          <Stack spacing={3} sx={{ minWidth: 0 }}>
            <Typography>Reserve a draft for each index + HAWB + Invoice. Add PDFs to these drafts later.</Typography>
            <Typography variant='body2' color='text.secondary'>
              Index format: EYY-MM + No. Year and month come from Ship Date in the workbook. For example, January 2026 /
              No. 1 = E26-011; December 2026 / No. 879 = E26-12879.
            </Typography>
            <Box>
              <Button variant='outlined' disabled={busy || !!result} onClick={() => input.current?.click()}>
                {busy ? 'Processing workbook…' : 'Select .xlsx workbook'}
              </Button>
              <input
                ref={input}
                hidden
                type='file'
                accept='.xlsx'
                disabled={busy || !!result}
                onChange={event => void selectFile(event.target.files?.[0])}
              />
              {file && (
                <Typography variant='body2' sx={{ mt: 1, overflowWrap: 'anywhere' }}>
                  {file.name}
                </Typography>
              )}
            </Box>
            {error && <Alert severity='error'>{error}</Alert>}
            {result ? (
              <Alert severity='success'>
                Reserved {result.created} new drafts; updated {result.updated}; unchanged {result.unchanged}. Skipped{' '}
                {result.existing} existing drafts, {result.completed} completed documents and {result.cancelled}{' '}
                cancelled documents.
              </Alert>
            ) : (
              preview && (
                <>
                  <Alert severity={preview.issues.length ? 'error' : 'info'}>
                    {preview.draftCount} draft identities from {preview.rowCount} source rows. Check Ship Date and No.
                    against each reserved index below. Existing identities will not be duplicated.
                  </Alert>
                  {preview.issues.length > 0 && (
                    <Alert severity='error'>
                      Correct {preview.issues.length} workbook issues before importing.
                      {preview.issues.slice(0, 50).map((issue, index) => (
                        <Typography key={index} variant='body2'>
                          Row {issue.rowNumber}: {issue.message}
                        </Typography>
                      ))}
                    </Alert>
                  )}
                  <FormControlLabel
                    label='Update details of existing drafts'
                    control={
                      <Checkbox
                        checked={updateDrafts}
                        disabled={busy || !canUpdate}
                        onChange={event => setUpdateDrafts(event.target.checked)}
                      />
                    }
                  />
                  <Typography variant='body2' color='text.secondary'>
                    Completed and cancelled documents stay unchanged. PDF edits in existing drafts are preserved.
                  </Typography>
                  <TableContainer sx={{ maxHeight: 440 }}>
                    <Table
                      size='small'
                      stickyHeader
                      aria-label='Export Record drafts to reserve'
                      sx={{ minWidth: 800 }}
                    >
                      <TableHead>
                        <TableRow>
                          {['Index', 'Ship Date', 'No.', 'HAWB', 'Invoice', 'Source row', 'Rows'].map(label => (
                            <TableCell key={label}>{label}</TableCell>
                          ))}
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {preview.drafts.slice(page * pageSize, (page + 1) * pageSize).map((draft, index) => (
                          <TableRow key={index}>
                            <TableCell>{draft.index}</TableCell>
                            <TableCell sx={{ whiteSpace: 'nowrap' }}>{draft.shipDate ?? '-'}</TableCell>
                            <TableCell>{draft.number ?? '-'}</TableCell>
                            <TableCell>{draft.hawb}</TableCell>
                            <TableCell>{draft.invoice}</TableCell>
                            <TableCell>{draft.firstRow}</TableCell>
                            <TableCell>{draft.rowCount}</TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                  <TablePagination
                    component='div'
                    count={preview.drafts.length}
                    page={page}
                    rowsPerPage={pageSize}
                    rowsPerPageOptions={[10, 25, 50]}
                    sx={{
                      '& .MuiTablePagination-toolbar': { flexWrap: 'wrap', justifyContent: 'flex-end', px: 0 },
                      '& .MuiTablePagination-spacer': { display: 'none' }
                    }}
                    onPageChange={(_, next) => setPage(next)}
                    onRowsPerPageChange={event => {
                      setPageSize(Number(event.target.value))
                      setPage(0)
                    }}
                  />
                </>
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
              loading={busy}
              disabled={!preview?.draftCount || !!preview.issues.length || busy}
              onClick={() => void reserve()}
            >
              Reserve drafts
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}
