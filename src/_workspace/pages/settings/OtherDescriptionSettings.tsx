import { useState } from 'react'
import { AxiosError } from 'axios'
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip
} from '@mui/material'

import { useCheckPermission } from '@/_template/CheckPermission'
import { useOtherDescriptions, useSaveOtherDescriptions } from '@/_workspace/react-query/hooks/useSettings'
import type { OtherDescription } from '@/_workspace/types/settings/Settings'
import { ToastMessageError, ToastMessageSuccess } from '@/components/ToastMessage'
import { useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'
import {
  OTHER_DESCRIPTION_MAX_COUNT,
  OTHER_DESCRIPTION_MAX_LENGTH,
  cleanOtherDescriptions,
  otherDescriptionIssue
} from './otherDescriptions'

const saveErrorMessage = (error: Error) =>
  error instanceof AxiosError && typeof error.response?.data?.Message === 'string'
    ? (error.response.data.Message as string)
    : error.message || 'Unable to save Other descriptions'

const OtherDescriptionForm = ({ initial, onReload }: { initial: OtherDescription[]; onReload: () => void }) => {
  const { MENU_ID } = useDocumentWorkflow()
  const checkPermission = useCheckPermission()
  const [names, setNames] = useState(() => initial.map(row => row.DESCRIPTION_NAME))
  const mutation = useSaveOtherDescriptions(error => ToastMessageError({ message: saveErrorMessage(error) }))
  const canUpdate = Boolean(checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE', false))
  const disabled = mutation.isPending || !canUpdate
  const issue = otherDescriptionIssue(names)
  const changed =
    JSON.stringify(cleanOtherDescriptions(names)) !== JSON.stringify(initial.map(row => row.DESCRIPTION_NAME))
  const move = (from: number, to: number) =>
    setNames(current => {
      const next = [...current]
      const [item] = next.splice(from, 1)
      next.splice(to, 0, item)
      return next
    })

  return (
    <Stack spacing={3}>
      {mutation.isError && (
        <Alert
          severity='error'
          action={
            <Button color='inherit' onClick={onReload}>
              Reload
            </Button>
          }
        >
          {saveErrorMessage(mutation.error)}
        </Alert>
      )}
      {names.map((name, index) => (
        <Stack key={index} direction='row' spacing={1} alignItems='center'>
          <TextField
            size='small'
            fullWidth
            value={name}
            disabled={disabled}
            placeholder='Description'
            inputProps={{ maxLength: OTHER_DESCRIPTION_MAX_LENGTH, 'aria-label': `Description ${index + 1}` }}
            onChange={event => setNames(current => current.map((item, i) => (i === index ? event.target.value : item)))}
          />
          <Tooltip title='Move up'>
            <span>
              <IconButton size='small' disabled={disabled || index === 0} onClick={() => move(index, index - 1)}>
                <i className='tabler-chevron-up' />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title='Move down'>
            <span>
              <IconButton
                size='small'
                disabled={disabled || index === names.length - 1}
                onClick={() => move(index, index + 1)}
              >
                <i className='tabler-chevron-down' />
              </IconButton>
            </span>
          </Tooltip>
          <Tooltip title='Remove'>
            <span>
              <IconButton
                size='small'
                color='error'
                disabled={disabled}
                onClick={() => setNames(current => current.filter((_, i) => i !== index))}
              >
                <i className='tabler-trash' />
              </IconButton>
            </span>
          </Tooltip>
        </Stack>
      ))}
      <Box>
        <Button
          variant='outlined'
          disabled={disabled || names.length >= OTHER_DESCRIPTION_MAX_COUNT}
          onClick={() => setNames(current => [...current, ''])}
        >
          Add description
        </Button>
      </Box>
      {issue && <Alert severity='warning'>{issue}</Alert>}
      <Stack direction='row' spacing={2}>
        <Button
          variant='contained'
          color='success'
          disabled={disabled || !changed || !!issue}
          startIcon={
            mutation.isPending ? <CircularProgress size={18} color='inherit' /> : <i className='tabler-device-floppy' />
          }
          onClick={() => {
            if (!checkPermission(Number(import.meta.env.VITE_APPLICATION_ID), MENU_ID, 'IS_UPDATE')) return
            mutation.mutate(
              { currentIds: initial.map(row => row.DESCRIPTION_ID), names: cleanOtherDescriptions(names) },
              {
                onSuccess: response => {
                  if (response.data.Status) ToastMessageSuccess({ message: 'Other descriptions saved' })
                  else ToastMessageError({ message: response.data.Message })
                }
              }
            )
          }}
        >
          {mutation.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button
          variant='tonal'
          color='secondary'
          disabled={mutation.isPending || !changed}
          onClick={() => setNames(initial.map(row => row.DESCRIPTION_NAME))}
        >
          Reset
        </Button>
      </Stack>
    </Stack>
  )
}

// UAT ข้อ 8: รายการให้เลือกในช่อง Page description ของเอกสาร Other (ทั้ง 3 เมนู Export) ผู้ใช้ยังพิมพ์เองได้
const OtherDescriptionSettings = () => {
  const { settingsQueryKey } = useDocumentWorkflow()
  const query = useOtherDescriptions()
  const rows = query.data?.data.Status ? query.data.data.ResultOnDb : undefined
  return (
    <Card>
      <CardHeader
        title='Other document descriptions'
        subheader='Choices for the page description of Other documents. Users can still type their own text.'
        titleTypographyProps={{ variant: 'h5' }}
      />
      <CardContent>
        {query.isLoading ? (
          <CircularProgress size={24} />
        ) : !query.isError && rows ? (
          <OtherDescriptionForm
            key={`${settingsQueryKey}:${rows.map(row => row.DESCRIPTION_ID).join(',')}`}
            initial={rows}
            onReload={() => void query.refetch()}
          />
        ) : (
          <Alert
            severity='error'
            action={
              <Button color='inherit' disabled={query.isFetching} onClick={() => void query.refetch()}>
                Retry
              </Button>
            }
          >
            Unable to load Other descriptions. Please try again.
          </Alert>
        )}
      </CardContent>
    </Card>
  )
}

export default OtherDescriptionSettings
