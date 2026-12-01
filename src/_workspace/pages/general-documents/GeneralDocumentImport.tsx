import { Box, Button, Card, CardContent, CardHeader, IconButton, Stack, Typography } from '@mui/material'
import type { DropzoneState } from 'react-dropzone'
import CustomTextField from '@/components/mui/TextField'

interface QueuedFile {
  id: number
  file: File
  description: string
}

interface Props {
  files: QueuedFile[]
  busy: boolean
  dropzone: Pick<DropzoneState, 'getRootProps' | 'getInputProps' | 'isDragActive'>
  onRemove: (id: number) => void
  onNoteChange: (id: number, note: string) => void
  onClear: () => void
  onAdd: () => void
}

export default function GeneralDocumentImport({
  files,
  busy,
  dropzone,
  onRemove,
  onNoteChange,
  onClear,
  onAdd
}: Props) {
  const { getRootProps, getInputProps, isDragActive } = dropzone
  return (
    <Card>
      <CardHeader
        title='Import documents'
        subheader='Import PDF, Excel or images and arrange the pages before saving.'
        titleTypographyProps={{ variant: 'h5' }}
      />
      <CardContent>
        <Stack spacing={4}>
          <Box
            {...getRootProps()}
            sx={{
              p: 5,
              minHeight: 148,
              display: 'grid',
              placeItems: 'center',
              textAlign: 'center',
              border: '2px dashed',
              borderRadius: 2,
              borderColor: isDragActive ? 'primary.main' : 'divider',
              bgcolor: isDragActive ? 'action.hover' : 'background.default',
              cursor: busy ? 'default' : 'pointer',
              '&:hover': { borderColor: busy ? 'divider' : 'primary.main' },
              '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: 2 }
            }}
          >
            <input {...getInputProps({ id: 'merge-pdf-file-input' })} />
            <Stack spacing={1} alignItems='center'>
              <i className='tabler-cloud-upload' style={{ fontSize: 36 }} />
              <Typography variant='subtitle1'>
                {isDragActive ? 'Drop files here' : 'Drop files here or click to browse'}
              </Typography>
              <Typography variant='body2' color='text.secondary'>
                PDF, Excel and images · Up to 20 MB per file
              </Typography>
              <Typography variant='caption' color='text.secondary'>
                Pages are added in file order. You can rearrange them below.
              </Typography>
            </Stack>
          </Box>
          {files.length > 0 && (
            <>
              <Stack direction='row' alignItems='center' justifyContent='space-between'>
                <Typography variant='subtitle2'>{files.length} file(s) to import</Typography>
                <Button color='secondary' size='small' disabled={busy} onClick={onClear}>
                  Clear all
                </Button>
              </Stack>
              <Stack spacing={2}>
                {files.map((upload, index) => (
                  <Box key={upload.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 3 }}>
                    <Stack direction='row' spacing={2} alignItems='center'>
                      <Typography variant='body2' color='text.secondary'>
                        {index + 1}.
                      </Typography>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography variant='body2' noWrap title={upload.file.name}>
                          {upload.file.name}
                        </Typography>
                        <Typography variant='caption' color='text.secondary'>
                          {(upload.file.size / 1024 / 1024).toFixed(2)} MB
                        </Typography>
                      </Box>
                      <IconButton
                        disabled={busy}
                        aria-label={`Remove ${upload.file.name}`}
                        onClick={() => onRemove(upload.id)}
                      >
                        <i className='tabler-x' />
                      </IconButton>
                    </Stack>
                    <CustomTextField
                      fullWidth
                      label='Description (optional)'
                      value={upload.description}
                      disabled={busy}
                      inputProps={{ maxLength: 1000 }}
                      sx={{ mt: 2 }}
                      onChange={event => onNoteChange(upload.id, event.target.value)}
                    />
                  </Box>
                ))}
              </Stack>
              <Box>
                <Button variant='contained' disabled={busy} onClick={onAdd}>
                  {busy ? 'Importing ...' : 'Import'}
                </Button>
              </Box>
            </>
          )}
        </Stack>
      </CardContent>
    </Card>
  )
}
