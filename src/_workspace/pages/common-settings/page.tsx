import { useMemo, useState } from 'react'
import { AxiosError } from 'axios'
import {
  Alert,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  Grid,
  MenuItem,
  Stack,
  Typography
} from '@mui/material'
import type { MRT_ColumnDef } from 'material-react-table'

import DxBreadCrumbs from '@/_template/DxBreadCrumbs'
import { useCheckPermission } from '@/_template/CheckPermission'
import { useSaveUserTeams, useUserTeams } from '@/_workspace/react-query/hooks/useUserTeams'
import { USER_TEAMS, type UserTeamMember } from '@/_workspace/types/user-teams/UserTeam'
import { ToastMessageError, ToastMessageSuccess } from '@/components/ToastMessage'
import CustomTextField from '@/components/mui/TextField'
import ExportRecordTable from '../export-control/ExportRecordTable'
import { breadcrumbNavigation, MENU_ID, MENU_NAME } from './env'
import { changedCount, draftOf, parseTeam, savePayload, teamLabel, type TeamDraft } from './userTeams'

const errorMessage = (error: Error, fallback: string) =>
  error instanceof AxiosError && typeof error.response?.data?.Message === 'string'
    ? (error.response.data.Message as string)
    : error.message || fallback

const UserTeamForm = ({ members }: { members: UserTeamMember[] }) => {
  const checkPermission = useCheckPermission()
  const appId = Number(import.meta.env.VITE_APPLICATION_ID)
  const [draft, setDraft] = useState<TeamDraft>(() => draftOf(members))
  const mutation = useSaveUserTeams(error =>
    ToastMessageError({ message: errorMessage(error, 'Unable to save teams') })
  )
  const canUpdate = Boolean(checkPermission(appId, MENU_ID, 'IS_UPDATE', false))
  const disabled = mutation.isPending || !canUpdate
  const changed = changedCount(members, draft)
  const columns = useMemo<MRT_ColumnDef<UserTeamMember>[]>(
    () => [
      { accessorKey: 'employeeCode', header: 'Employee code', size: 160 },
      { accessorKey: 'name', header: 'Name', size: 320 },
      {
        id: 'team',
        header: 'Team',
        size: 240,
        enableSorting: false,
        accessorFn: member => teamLabel(draft[member.employeeCode] ?? null),
        Cell: ({ row }) => (
          <CustomTextField
            select
            fullWidth
            disabled={disabled}
            value={draft[row.original.employeeCode] ?? ''}
            slotProps={{
              select: { displayEmpty: true },
              htmlInput: { 'aria-label': `Team of ${row.original.employeeCode}` }
            }}
            onChange={event =>
              setDraft(current => ({ ...current, [row.original.employeeCode]: parseTeam(event.target.value) }))
            }
          >
            <MenuItem value=''>
              <em>{teamLabel(null)}</em>
            </MenuItem>
            {USER_TEAMS.map(team => (
              <MenuItem key={team} value={team}>
                {teamLabel(team)}
              </MenuItem>
            ))}
          </CustomTextField>
        )
      }
    ],
    [draft, disabled]
  )

  return (
    <Stack spacing={3}>
      {/* ใช้ตารางกลางของบริษัท (DxMRTTable) ให้หน้าตาเหมือนหน้าอื่น ค้นหาด้วยช่อง search ของตาราง */}
      <ExportRecordTable
        columns={columns}
        data={members}
        maxHeight={560}
        enableGlobalFilter
        getRowId={member => member.employeeCode}
        initialState={{ showGlobalFilter: true, pagination: { pageIndex: 0, pageSize: 50 } }}
      />
      <Stack direction='row' spacing={2} alignItems='center'>
        <Button
          variant='contained'
          color='success'
          disabled={disabled || changed === 0}
          startIcon={
            mutation.isPending ? <CircularProgress size={18} color='inherit' /> : <i className='tabler-device-floppy' />
          }
          onClick={() => {
            if (!checkPermission(appId, MENU_ID, 'IS_UPDATE')) return
            mutation.mutate(savePayload(members, draft), {
              onSuccess: response => {
                if (response.data.Status) ToastMessageSuccess({ message: 'Teams saved' })
                else ToastMessageError({ message: response.data.Message })
              }
            })
          }}
        >
          {mutation.isPending ? 'Saving...' : 'Save'}
        </Button>
        <Button
          variant='tonal'
          color='secondary'
          disabled={mutation.isPending || changed === 0}
          onClick={() => setDraft(draftOf(members))}
        >
          Reset
        </Button>
        {changed > 0 && <Typography variant='body2'>{changed} unsaved change(s)</Typography>}
      </Stack>
    </Stack>
  )
}

const CommonSettingsPage = () => {
  const query = useUserTeams()
  const members = query.data?.data.Status ? query.data.data.ResultOnDb : undefined
  const loadError = query.error ? errorMessage(query.error, '') : ''
  return (
    <Grid container spacing={6}>
      <Grid size={12} sx={{ display: 'flex', alignItems: 'center' }}>
        <DxBreadCrumbs menuName={MENU_NAME} breadcrumbNavigation={breadcrumbNavigation} />
      </Grid>
      <Grid size={{ xs: 12, lg: 8 }}>
        <Card>
          <CardHeader
            title='User teams'
            // subheader='Choose who works on Import or Export. Export staff open the Oversea page after signing in.'
            titleTypographyProps={{ variant: 'h5' }}
          />
          <CardContent>
            {query.isLoading ? (
              <CircularProgress size={24} />
            ) : members ? (
              // key ผูกกับข้อมูลล่าสุด เพื่อให้ฟอร์มรีเซ็ตหลังบันทึกหรือโหลดใหม่
              <UserTeamForm
                key={members.map(member => `${member.employeeCode}:${member.team ?? ''}`).join(',')}
                members={members}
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
                {loadError || 'Unable to load user teams. Please try again.'}
              </Alert>
            )}
          </CardContent>
        </Card>
      </Grid>
    </Grid>
  )
}

export default CommonSettingsPage
