import { Navigate } from 'react-router'
import { Box, CircularProgress } from '@mui/material'

import { useMyTeam } from '@/_workspace/react-query/hooks/useUserTeams'
import { landingPath } from '@/_workspace/pages/common-settings/userTeams'
import { getUserData } from '@/utils/user-profile/userLoginProfile'

// ใช้เฉพาะหน้าแรกหลัง login (/, /home) ลิงก์ตรงไปหน้าอื่นไม่ผ่านตรงนี้
const LandingRedirect = () => {
  const employeeCode = String(getUserData().EMPLOYEE_CODE ?? '').trim()
  const query = useMyTeam(employeeCode)
  if (employeeCode && query.isLoading)
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', p: 10 }}>
        <CircularProgress />
      </Box>
    )
  const team = query.data?.data.Status ? query.data.data.ResultOnDb[0]?.team : null
  return <Navigate to={landingPath(team)} replace />
}

export default LandingRedirect
