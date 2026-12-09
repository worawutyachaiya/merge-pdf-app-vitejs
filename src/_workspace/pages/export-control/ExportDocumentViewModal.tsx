import { useState } from 'react'
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Grid,
  LinearProgress,
  Stack,
  Tab,
  Tabs,
  Typography
} from '@mui/material'
import dayjs from 'dayjs'
import type { MergePdfJob } from '@/_workspace/types/merge-pdf/MergePdf'
import { useMergePdfDetail } from '@/_workspace/react-query/hooks/useMergePdf'
import { useDocumentOrder } from '@/_workspace/react-query/hooks/useSettings'
import DialogCloseButton from '@/components/dialogs/DialogCloseButton'
import CustomTextField from '@/components/mui/TextField'
import Transition from '@/components/TransitionDialog'
import DocumentStatusIndicator from '../merge-pdf/DocumentStatusIndicator'
import { documentStatusColumns } from '../merge-pdf/documentStatus'
import ExportRecordDetails from './ExportRecordDetails'

type ViewTab = 'invoices' | 'source' | 'documents' | 'details'

interface Props {
  open: boolean
  job: MergePdfJob | null
  onClose: () => void
}

const dateTime = (value?: string) =>
  value && dayjs(value).isValid() ? dayjs(value).format('DD-MMM-YYYY HH:mm:ss') : '-'

function DetailValue({ label, value }: { label: string; value: string | number | undefined }) {
  return <CustomTextField fullWidth disabled label={label} value={value ?? '-'} />
}

export default function ExportDocumentViewModal({ open, job, onClose }: Props) {
  const [tab, setTab] = useState<ViewTab>('invoices')
  const detailQuery = useMergePdfDetail(open ? (job?.JOB_ID ?? null) : null)
  const settings = useDocumentOrder(open)
  const detail = detailQuery.data?.data.ResultOnDb[0]
  const currentJob = detail?.job ?? job
  const record = detail?.exportRecord
  const categories = documentStatusColumns(settings.data?.data.Status ? settings.data.data.ResultOnDb : [])
  const status =
    currentJob?.STATUS === 'COMPLETED' ? 'Completed' : currentJob?.STATUS === 'COMPLETING' ? 'Completing' : 'Draft'
  const close = () => {
    setTab('invoices')
    onClose()
  }
  const panelId = (value: ViewTab) => `export-document-${job?.JOB_ID ?? 'view'}-${value}`
  const recordContent = (view: 'invoices' | 'source') => {
    if (record) return <ExportRecordDetails record={record} view={view} />
    if (detailQuery.isFetching)
      return (
        <Box sx={{ m: 'auto' }}>
          <CircularProgress size={28} />
        </Box>
      )
    if (detailQuery.isError || detailQuery.data?.data.Status === false)
      return (
        <Alert severity='error' action={<Button onClick={() => void detailQuery.refetch()}>Retry</Button>}>
          Unable to load Export Record details.
        </Alert>
      )
    return <Alert severity='warning'>No Export Record is linked to this document.</Alert>
  }
  return (
    <Dialog
      maxWidth={false}
      fullWidth
      open={open}
      TransitionComponent={Transition}
      onClose={(_, reason) => reason !== 'backdropClick' && close()}
      aria-labelledby='export-document-view-title'
      sx={{
        '& .MuiDialog-paper': { overflow: 'visible' },
        '& .MuiDialog-container': { justifyContent: 'center', alignItems: 'flex-start' }
      }}
      PaperProps={{ sx: { top: 30, m: 0, height: 'calc(100dvh - 60px)', maxHeight: 'calc(100dvh - 60px)' } }}
    >
      <DialogTitle id='export-document-view-title' sx={{ pr: 14 }}>
        <Typography variant='h5' component='span'>
          View Export Documents
        </Typography>
        <DialogCloseButton onClick={close} aria-label='Close document details' disableRipple>
          <i className='tabler-x' />
        </DialogCloseButton>
      </DialogTitle>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        useFlexGap
        flexWrap='wrap'
        spacing={5}
        sx={{ px: 4, py: 3, flexShrink: 0, alignItems: { sm: 'center' }, borderBottom: 1, borderColor: 'divider' }}
      >
        <Box sx={{ width: { xs: '100%', sm: 180 } }}>
          <DetailValue
            label='Reserved Index'
            value={record?.INDEX_CODE ?? currentJob?.EXPORT_INDEX ?? currentJob?.JOB_TITLE}
          />
        </Box>
        <Box sx={{ width: { xs: '100%', sm: 300 } }}>
          <DetailValue label='HAWB' value={record?.HAWB ?? currentJob?.EXPORT_HAWB ?? currentJob?.HAWB ?? '-'} />
        </Box>
        <Box sx={{ ml: { sm: 'auto' } }}>
          <Stack direction='row' spacing={2} alignItems='center' sx={{ mb: 1 }}>
            <Chip
              size='small'
              label={status}
              color={status === 'Completed' ? 'success' : 'warning'}
              variant='outlined'
            />
            <Typography variant='body2'>Revision {currentJob?.REVISION_NO || '-'}</Typography>
          </Stack>
          <Typography variant='body2' color='text.secondary'>
            {currentJob?.DOCUMENT_COUNT ?? 0} files · {currentJob?.PAGE_COUNT ?? 0} pages
          </Typography>
        </Box>
      </Stack>
      {detailQuery.isFetching && <LinearProgress sx={{ flexShrink: 0 }} />}
      <DialogContent sx={{ p: 4, minHeight: 0, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        <Tabs
          value={tab}
          onChange={(_, value: ViewTab) => setTab(value)}
          variant='scrollable'
          scrollButtons='auto'
          aria-label='Export document sections'
          sx={{ flexShrink: 0, borderBottom: 1, borderColor: 'divider', mb: 3 }}
        >
          <Tab
            value='invoices'
            label={`Invoices${record ? ` (${record.INVOICES.length})` : ''}`}
            id={`${panelId('invoices')}-tab`}
            aria-controls={panelId('invoices')}
          />
          <Tab value='source' label='Excel data' id={`${panelId('source')}-tab`} aria-controls={panelId('source')} />
          <Tab
            value='documents'
            label='Document status'
            id={`${panelId('documents')}-tab`}
            aria-controls={panelId('documents')}
          />
          <Tab value='details' label='Details' id={`${panelId('details')}-tab`} aria-controls={panelId('details')} />
        </Tabs>
        {(['invoices', 'source'] as const).map(view => (
          <Box
            key={view}
            role='tabpanel'
            id={panelId(view)}
            aria-labelledby={`${panelId(view)}-tab`}
            hidden={tab !== view}
            sx={{ display: tab === view ? 'flex' : 'none', flexDirection: 'column', flex: 1, minHeight: 0 }}
          >
            {recordContent(view)}
          </Box>
        ))}
        <Box
          role='tabpanel'
          id={panelId('documents')}
          aria-labelledby={`${panelId('documents')}-tab`}
          hidden={tab !== 'documents'}
          sx={{ display: tab === 'documents' ? 'block' : 'none', flex: 1, minHeight: 0, overflow: 'auto' }}
        >
          {settings.isLoading ? (
            <CircularProgress size={28} />
          ) : settings.isError || settings.data?.data.Status === false ? (
            <Alert severity='error' action={<Button onClick={() => void settings.refetch()}>Retry</Button>}>
              Unable to load document types.
            </Alert>
          ) : (
            <Grid container spacing={3}>
              {categories.map(category => {
                const count = currentJob?.DOCUMENT_PAGE_COUNTS?.[category.categoryId] ?? 0
                return (
                  <Grid key={category.id} size={{ xs: 12, sm: 6, lg: 4 }}>
                    <Stack
                      direction='row'
                      spacing={2}
                      alignItems='center'
                      sx={{ p: 3, border: 1, borderColor: 'divider', borderRadius: 1 }}
                    >
                      <DocumentStatusIndicator
                        required={category.required}
                        name={category.name}
                        pageCount={currentJob?.DOCUMENT_PAGE_COUNTS ? count : undefined}
                      />
                      <Typography variant='body2' sx={{ flex: 1 }}>
                        {category.name}
                      </Typography>
                      <Typography variant='caption' color='text.secondary'>
                        {currentJob?.DOCUMENT_PAGE_COUNTS ? (count > 0 ? `${count} pages` : 'Not added') : '…'}
                      </Typography>
                    </Stack>
                  </Grid>
                )
              })}
            </Grid>
          )}
          {!!currentJob?.UNCLASSIFIED_PAGE_COUNT && (
            <Alert severity='warning' sx={{ mt: 3 }}>
              {currentJob.UNCLASSIFIED_PAGE_COUNT} unclassified pages
            </Alert>
          )}
        </Box>
        <Box
          role='tabpanel'
          id={panelId('details')}
          aria-labelledby={`${panelId('details')}-tab`}
          hidden={tab !== 'details'}
          sx={{ display: tab === 'details' ? 'block' : 'none', flex: 1, minHeight: 0, overflow: 'auto' }}
        >
          <Grid container spacing={5}>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <DetailValue label='Created By' value={currentJob?.CREATE_BY} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <DetailValue label='Created' value={dateTime(currentJob?.CREATE_DATE)} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <DetailValue label='Updated By' value={currentJob?.UPDATE_BY} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
              <DetailValue label='Last Updated' value={dateTime(currentJob?.UPDATE_DATE)} />
            </Grid>
            <Grid size={12}>
              <DetailValue label='Source file' value={record?.SOURCE_FILE_NAME} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailValue label='Sheet' value={record?.SOURCE_SHEET_NAME} />
            </Grid>
            <Grid size={{ xs: 12, sm: 6 }}>
              <DetailValue label='Source revision' value={record?.REVISION_NO} />
            </Grid>
          </Grid>
        </Box>
      </DialogContent>
      <DialogActions sx={{ px: 4, py: 2, borderTop: 1, borderColor: 'divider' }}>
        <Button variant='tonal' color='secondary' onClick={close}>
          Close
        </Button>
      </DialogActions>
    </Dialog>
  )
}
