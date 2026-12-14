import { useState } from 'react'

import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle, Typography } from '@mui/material'
import { AxiosError } from 'axios'

import { useMergePdfActions } from '@/_workspace/react-query/hooks/useMergePdf'
import type { MergePdfJob } from '@/_workspace/types/merge-pdf/MergePdf'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import CustomTextField from '@/components/mui/TextField'
import Transition from '@/components/TransitionDialog'

interface Props {
  job: MergePdfJob | null
  onClose: () => void
  onSaved: () => void
}

// เลขที่ใบขนสินค้า is free text. A typed value replaces the number read from the ใบขน PDF;
// "Use value from PDF" removes it again. It is shown in the search result only.
const DeclarationNoEditModal = ({ job, onClose, onSaved }: Props) => {
  const { updateDeclarationNo } = useMergePdfActions()
  // Mounted per job (see the key at the call site), so state starts from that job.
  const [value, setValue] = useState(job?.DECLARATION_NO ?? '')
  const [error, setError] = useState('')

  const save = async (declarationNo: string | null) => {
    if (!job || updateDeclarationNo.isPending) return
    setError('')
    try {
      await updateDeclarationNo.mutateAsync({ jobId: job.JOB_ID, rowVersion: job.ROW_VERSION, declarationNo })
      onSaved()
      onClose()
    } catch (caught) {
      const response = caught instanceof AxiosError ? caught.response : undefined
      const message = response?.data?.Message
      setError(
        response?.status === 409
          ? 'This document was changed by someone else. Close, refresh the list and try again.'
          : typeof message === 'string'
            ? message
            : 'Could not save Declaration No.'
      )
    }
  }

  return (
    <Dialog
      open={!!job}
      fullWidth
      maxWidth='xs'
      TransitionComponent={Transition}
      disableEscapeKeyDown={updateDeclarationNo.isPending}
      onClose={(_, reason) => {
        if (!updateDeclarationNo.isPending && reason !== 'backdropClick') onClose()
      }}
      sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
    >
      <DialogTitle>
        Edit Declaration No.
        <DialogCloseButton onClick={onClose} disableRipple aria-label='Close Edit Declaration No.'>
          <i className='tabler-x' />
        </DialogCloseButton>
      </DialogTitle>
      <DialogContent>
        {error && (
          <Alert severity='error' sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}
        {job?.DECLARATION_NO_SOURCE === null && (
          <Alert severity='info' sx={{ mb: 2 }}>
            No declaration number was found in the ใบขน Status04 PDF (for example, a scanned PDF). Enter it here.
          </Alert>
        )}
        <CustomTextField
          autoFocus
          fullWidth
          label='Declaration No. (เลขที่ใบขนสินค้า)'
          value={value}
          disabled={updateDeclarationNo.isPending}
          slotProps={{ htmlInput: { maxLength: 255 } }}
          onChange={event => setValue(event.target.value)}
          onKeyDown={event => {
            if (event.key === 'Enter') void save(value)
          }}
        />
        <Typography variant='caption' color='text.secondary'>
          Leave blank to use the number read from the PDF.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ flexWrap: 'wrap' }}>
        {job?.DECLARATION_NO_SOURCE === 'MANUAL' && (
          <Button disabled={updateDeclarationNo.isPending} onClick={() => void save(null)}>
            Use value from PDF
          </Button>
        )}
        <Button variant='tonal' color='secondary' disabled={updateDeclarationNo.isPending} onClick={onClose}>
          Close
        </Button>
        <Button
          variant='contained'
          color='success'
          loading={updateDeclarationNo.isPending}
          onClick={() => void save(value)}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default DeclarationNoEditModal
