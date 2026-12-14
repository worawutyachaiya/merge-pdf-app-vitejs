import { useState } from 'react'

import FileDownloadIcon from '@mui/icons-material/FileDownload'
import { Button, ListItemIcon, Menu, MenuItem } from '@mui/material'
import { AxiosError } from 'axios'
import dayjs from 'dayjs'

import type MergePdfServices from '@/_workspace/services/merge-pdf/MergePdfServices'
import { useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'
import { ToastMessageError } from '@/components/ToastMessage'

type ExportType = 'currentPage' | 'AllPage'
type ListParams = Parameters<typeof MergePdfServices.list>[0]

// The API answers an error with JSON, but the request asked for a blob.
const errorMessage = async (error: unknown): Promise<string> => {
  if (error instanceof AxiosError && error.response?.data instanceof Blob) {
    try {
      const body: unknown = JSON.parse(await error.response.data.text())
      if (body && typeof body === 'object' && 'Message' in body && typeof body.Message === 'string') return body.Message
    } catch {
      // not JSON: fall through to the generic message
    }
  }
  return error instanceof Error ? error.message : 'Export failed'
}

const ExportDataButton = ({ params, jobIds }: { params: ListParams; jobIds: number[] }) => {
  const { services } = useDocumentWorkflow()
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null)
  const [isExporting, setIsExporting] = useState(false)

  const exportData = async (TYPE: ExportType) => {
    setAnchorEl(null)
    setIsExporting(true)
    try {
      const response = await services.exportData({ ...params, TYPE, jobIds: TYPE === 'currentPage' ? jobIds : [] })
      const url = URL.createObjectURL(response.data)
      const link = document.createElement('a')
      link.href = url
      link.download = `Oversea_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`
      link.click()
      window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    } catch (error) {
      ToastMessageError({ message: await errorMessage(error) })
    } finally {
      setIsExporting(false)
    }
  }

  return (
    <>
      <Button
        variant='outlined'
        startIcon={<FileDownloadIcon />}
        className='rounded-3xl'
        sx={{ whiteSpace: 'nowrap' }}
        disabled={isExporting}
        onClick={event => setAnchorEl(event.currentTarget)}
      >
        {isExporting ? 'Exporting...' : 'Export Data'}
      </Button>
      <Menu anchorEl={anchorEl} open={Boolean(anchorEl)} onClose={() => setAnchorEl(null)}>
        <MenuItem disabled={isExporting || jobIds.length === 0} onClick={() => exportData('currentPage')}>
          <ListItemIcon>
            <FileDownloadIcon fontSize='small' />
          </ListItemIcon>
          Export Current Page
        </MenuItem>
        <MenuItem disabled={isExporting} onClick={() => exportData('AllPage')}>
          <ListItemIcon>
            <FileDownloadIcon fontSize='small' />
          </ListItemIcon>
          Export All
        </MenuItem>
      </Menu>
    </>
  )
}

export default ExportDataButton
