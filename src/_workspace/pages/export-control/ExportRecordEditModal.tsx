import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography
} from '@mui/material'
import { AxiosError } from 'axios'
import { useMergePdfActions, useMergePdfDetail } from '@/_workspace/react-query/hooks/useMergePdf'
import type { MergePdfDetail, MergePdfJob } from '@/_workspace/types/merge-pdf/MergePdf'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import CustomTextField from '@/components/mui/TextField'
import Transition from '@/components/TransitionDialog'

interface Props {
  job: MergePdfJob
  onClose: () => void
  onSaved: () => void
}

function EditFields({
  detail,
  onClose,
  onSaved,
  onReload
}: Omit<Props, 'job'> & {
  detail: MergePdfDetail
  onReload: () => Promise<void>
}) {
  const [initial] = useState(detail)
  const record = initial.exportRecord!
  const sourceInvoices = record.SOURCE_INVOICES ?? record.INVOICES
  const sourceHawb = record.SOURCE_HAWB ?? record.HAWB
  const [hawb, setHawb] = useState(record.HAWB)
  const [invoiceText, setInvoiceText] = useState(record.INVOICES.map(invoice => invoice.number).join('\n'))
  const [resetInvoices, setResetInvoices] = useState(false)
  const [error, setError] = useState('')
  const [conflict, setConflict] = useState(false)
  const [reloading, setReloading] = useState(false)
  const { updateExportRecord } = useMergePdfActions()
  const busy = updateExportRecord.isPending || reloading
  const save = async () => {
    if (busy) return
    setError('')
    const invoices = invoiceText
      .split(/\r?\n/)
      .map(value => value.trim())
      .filter(Boolean)
    if (!hawb.trim() || hawb.trim().length > 255) return setError('Enter a HAWB up to 255 characters.')
    if (!invoices.length) return setError('Enter at least one invoice.')
    if (
      invoices.length > 1000 ||
      invoices.some(
        number =>
          number.length > 255 ||
          number.includes(',') ||
          Array.from(number).some(character => character.charCodeAt(0) < 32)
      )
    )
      return setError('Enter one invoice per line, up to 255 characters each (no commas).')
    if (new Set(invoices.map(number => number.toUpperCase())).size !== invoices.length)
      return setError('Invoice numbers must not be duplicated.')
    try {
      await updateExportRecord.mutateAsync({
        jobId: initial.job.JOB_ID,
        rowVersion: initial.job.ROW_VERSION,
        hawb: hawb.trim() === sourceHawb ? null : hawb.trim(),
        invoices,
        resetInvoices
      })
      onSaved()
      onClose()
    } catch (cause) {
      const response = cause instanceof AxiosError ? cause.response : undefined
      setConflict(response?.status === 409)
      setError(
        typeof response?.data?.Message === 'string'
          ? response.data.Message
          : cause instanceof Error
            ? cause.message
            : 'Could not save Export details.'
      )
    }
  }
  return (
    <>
      <DialogTitle>
        <Typography variant='h5' component='span'>
          Edit Export Details
        </Typography>
        <DialogCloseButton aria-label='Close Edit Export Details' onClick={onClose} disabled={busy} disableRipple>
          <i className='tabler-x' />
        </DialogCloseButton>
      </DialogTitle>
      <DialogContent>
        <Stack spacing={4}>
          {error && (
            <Alert
              severity='error'
              action={
                conflict && (
                  <Button
                    disabled={busy}
                    onClick={async () => {
                      setReloading(true)
                      try {
                        await onReload()
                      } catch (cause) {
                        setError(cause instanceof Error ? cause.message : 'Unable to reload Export details.')
                      } finally {
                        setReloading(false)
                      }
                    }}
                  >
                    Reload
                  </Button>
                )
              }
            >
              {error}
            </Alert>
          )}
          <CustomTextField label='Index' value={record.INDEX_CODE} disabled fullWidth />
          <Box>
            <CustomTextField
              autoFocus
              label='HAWB'
              value={hawb}
              disabled={busy}
              fullWidth
              slotProps={{ htmlInput: { maxLength: 255 } }}
              onChange={event => setHawb(event.target.value)}
            />
            <Button size='small' disabled={busy} onClick={() => setHawb(sourceHawb)} sx={{ mt: 1 }}>
              Use Excel value
            </Button>
          </Box>
          <Box>
            <CustomTextField
              label='Invoices'
              helperText='One invoice per line'
              value={invoiceText}
              disabled={busy}
              fullWidth
              multiline
              minRows={4}
              maxRows={8}
              onChange={event => setInvoiceText(event.target.value)}
            />
            <Button
              size='small'
              disabled={busy}
              sx={{ mt: 1 }}
              onClick={() => {
                setInvoiceText(sourceInvoices.map(invoice => invoice.number).join('\n'))
                setResetInvoices(true)
              }}
            >
              Use Excel value
            </Button>
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button variant='tonal' color='secondary' disabled={busy} onClick={onClose}>
          Close
        </Button>
        <Button
          variant='contained'
          color='success'
          loading={updateExportRecord.isPending}
          disabled={reloading}
          onClick={() => void save()}
        >
          Save
        </Button>
      </DialogActions>
    </>
  )
}

export default function ExportRecordEditModal({ job, onClose, onSaved }: Props) {
  const query = useMergePdfDetail(job.JOB_ID)
  const [version, setVersion] = useState(0)
  const detail = query.data?.data.Status ? query.data.data.ResultOnDb[0] : undefined
  return (
    <Dialog
      open
      fullWidth
      maxWidth='sm'
      TransitionComponent={Transition}
      sx={{
        '& .MuiDialog-paper': { overflow: 'visible' },
        '& .MuiDialog-container': { justifyContent: 'center', alignItems: 'flex-start' }
      }}
      PaperProps={{ sx: { top: 30, m: 0, maxHeight: 'calc(100dvh - 60px)' } }}
    >
      {detail?.exportRecord && detail.job.STATUS === 'DRAFT' ? (
        <EditFields
          key={version}
          detail={detail}
          onClose={onClose}
          onSaved={onSaved}
          onReload={async () => {
            const result = await query.refetch()
            if (result.isError || !result.data?.data.Status) throw new Error('Unable to reload Export details.')
            setVersion(value => value + 1)
          }}
        />
      ) : (
        <>
          <DialogTitle>Edit Export Details</DialogTitle>
          <DialogContent>
            {query.isFetching ? (
              <CircularProgress size={28} />
            ) : (
              <Alert severity='error'>
                {detail?.job.STATUS !== 'DRAFT' && detail
                  ? 'Only Draft Export documents can be edited.'
                  : 'Unable to load Export details.'}
              </Alert>
            )}
          </DialogContent>
          <DialogActions>
            <Button onClick={onClose}>Close</Button>
          </DialogActions>
        </>
      )}
    </Dialog>
  )
}
