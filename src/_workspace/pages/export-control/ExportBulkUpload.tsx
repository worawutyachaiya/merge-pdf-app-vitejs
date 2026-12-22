import { useMemo, useRef, useState } from 'react'
import { AxiosError } from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  List,
  ListItem,
  ListItemText,
  Stack,
  Typography
} from '@mui/material'
import { useDropzone } from 'react-dropzone'
import { useCheckPermission } from '@/_template/CheckPermission'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import Transition from '@/components/TransitionDialog'
import { useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'
import type { ExportBulkUploadResult } from '@/_workspace/types/merge-pdf/ExportRecord'
import { BULK_UPLOAD_LIMIT, bulkUploadIssue, bulkUploadRows, droppedFiles } from './bulkUpload'

const serverIssues = (error: unknown): { message: string; issues: string[] } => {
  if (error instanceof AxiosError) {
    const data = error.response?.data
    const issues = Array.isArray(data?.ResultOnDb)
      ? data.ResultOnDb.filter((item: unknown) => typeof item === 'string')
      : []
    if (typeof data?.Message === 'string')
      return { message: issues.length ? 'Nothing was saved. Fix these files and upload again.' : data.Message, issues }
  }
  return { message: error instanceof Error ? error.message : 'Unable to upload PDFs', issues: [] }
}

// UAT ข้อ 3: อัปโหลด PDF หลาย Index พร้อมกัน (Oversea) ไฟล์จะต่อท้ายเอกสารใน Draft และยังต้องกด Complete เอง
export default function ExportBulkUpload() {
  const { services, queryKey, MENU_ID } = useDocumentWorkflow()
  const checkPermission = useCheckPermission()
  const queryClient = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const appId = Number(import.meta.env.VITE_APPLICATION_ID)
  const [open, setOpen] = useState(false)
  const [files, setFiles] = useState<File[]>([])
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<{ message: string; issues: string[] } | null>(null)
  const [result, setResult] = useState<ExportBulkUploadResult[] | null>(null)
  const rows = useMemo(() => bulkUploadRows(files), [files])
  const issue = files.length ? bulkUploadIssue(rows) : null

  const { getRootProps, isDragActive } = useDropzone({
    noClick: true,
    noKeyboard: true,
    disabled: uploading || !!result,
    onDrop: (accepted, rejected) => {
      // แทนที่รายการเดิมเหมือนกด Choose PDFs ใหม่
      setError(null)
      setFiles(droppedFiles<File>(accepted, rejected))
    }
  })
  const reset = () => {
    setFiles([])
    setError(null)
    setResult(null)
    if (input.current) input.current.value = ''
  }
  const close = () => {
    if (uploading) return
    setOpen(false)
    reset()
  }
  const upload = async () => {
    if (issue || !files.length || !checkPermission(appId, MENU_ID, 'IS_UPDATE')) return
    setUploading(true)
    setError(null)
    try {
      const response = await services.bulkUploadExportDocuments(files)
      if (!response.data.Status) throw new Error(response.data.Message)
      setResult(response.data.ResultOnDb)
      void queryClient.invalidateQueries({ queryKey: [queryKey] })
    } catch (cause) {
      setError(serverIssues(cause))
    } finally {
      setUploading(false)
    }
  }

  return (
    <>
      <Button
        variant='outlined'
        color='success'
        startIcon={<i className='tabler-files' />}
        onClick={() => {
          if (checkPermission(appId, MENU_ID, 'IS_UPDATE')) {
            reset()
            setOpen(true)
          }
        }}
      >
        Upload PDFs by Index
      </Button>
      <Dialog
        open={open}
        fullWidth
        maxWidth='sm'
        TransitionComponent={Transition}
        disableEscapeKeyDown={uploading}
        onClose={(_, reason) => {
          if (reason !== 'backdropClick') close()
        }}
        sx={{ '& .MuiDialog-paper': { overflow: 'visible' } }}
      >
        <DialogTitle>
          <Typography variant='h5' component='span'>
            Upload PDFs by Index
          </Typography>
          <DialogCloseButton aria-label='Close PDF upload' disabled={uploading} onClick={close} disableRipple>
            <i className='tabler-x' />
          </DialogCloseButton>
        </DialogTitle>
        <DialogContent
          {...getRootProps()}
          sx={{
            outline: isDragActive ? '2px dashed var(--mui-palette-success-main)' : 'none',
            outlineOffset: -8,
            bgcolor: isDragActive ? 'action.hover' : undefined
          }}
        >
          <Stack spacing={3}>
            <Typography variant='body2' color='text.secondary'>
              Name each PDF with its index, for example E26-0001.pdf. Pages are added to that draft and sorted by
              document type. Up to {BULK_UPLOAD_LIMIT} files. If any file has a problem, nothing is saved. Complete each
              draft yourself afterwards.
            </Typography>
            <Stack direction='row' spacing={2} alignItems='center'>
              <Button variant='outlined' disabled={uploading || !!result} onClick={() => input.current?.click()}>
                Choose PDFs
              </Button>
              <Typography variant='body2' color='text.secondary'>
                {isDragActive
                  ? 'Drop the PDFs to add them'
                  : files.length > 0
                    ? `${files.length} file${files.length === 1 ? '' : 's'} selected`
                    : 'or drag PDFs into this window'}
              </Typography>
              <input
                ref={input}
                hidden
                multiple
                type='file'
                accept='.pdf,application/pdf'
                onChange={event => {
                  setError(null)
                  setFiles(Array.from(event.target.files ?? []))
                }}
              />
            </Stack>
            {issue && <Alert severity='error'>{issue}</Alert>}
            {error && (
              <Alert severity='error'>
                {error.message}
                {error.issues.length > 0 && (
                  <List dense disablePadding>
                    {error.issues.map(item => (
                      <ListItem key={item} disableGutters sx={{ py: 0 }}>
                        <ListItemText primary={item} />
                      </ListItem>
                    ))}
                  </List>
                )}
              </Alert>
            )}
            {result ? (
              <Alert severity='success'>
                Added {result.length} PDF{result.length === 1 ? '' : 's'}:{' '}
                {result
                  .map(item => `${item.index} (${item.pageCount} page${item.pageCount === 1 ? '' : 's'})`)
                  .join(', ')}
                . The drafts stay in Draft until you complete them.
              </Alert>
            ) : (
              rows.length > 0 && (
                <List dense disablePadding sx={{ maxHeight: 320, overflowY: 'auto' }} aria-label='Selected PDFs'>
                  {rows.map((row, position) => (
                    <ListItem key={`${row.name}-${position}`} disableGutters>
                      <ListItemText
                        primary={row.name}
                        secondary={row.problem ?? `Index ${row.index}`}
                        slotProps={{
                          primary: { sx: { overflowWrap: 'anywhere' } },
                          secondary: { color: row.problem ? 'error' : 'text.secondary' }
                        }}
                      />
                    </ListItem>
                  ))}
                </List>
              )
            )}
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button variant='tonal' color='secondary' disabled={uploading} onClick={close}>
            Close
          </Button>
          {!result && (
            <Button
              variant='contained'
              color='success'
              loading={uploading}
              disabled={!files.length || !!issue || uploading}
              onClick={() => void upload()}
            >
              {uploading ? 'Uploading…' : 'Upload'}
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </>
  )
}
