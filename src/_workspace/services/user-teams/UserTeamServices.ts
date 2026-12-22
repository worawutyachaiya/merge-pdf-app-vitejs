import UserTeamAPI from '@/_workspace/api/user-teams/UserTeamAPI'
import type { UserTeam, UserTeamMember } from '@/_workspace/types/user-teams/UserTeam'
import axiosRequest from '@/libs/axios/axiosRequest'
import type { ResultDataResponseI } from '@/libs/axios/types/AxiosResponseInterface'
import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import { getUserData } from '@/utils/user-profile/userLoginProfile'

const root = UserTeamAPI.API_ROOT_URL

const auditRequest = <T>(options: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
  const user = getUserData()
  const employeeCode = String(user.EMPLOYEE_CODE ?? '').trim()
  if (!String(user.USER_ID ?? '').trim() || !employeeCode || employeeCode.length > 30)
    return Promise.reject(new Error('Employee code is missing. Please sign in again.'))
  return axiosRequest<T>({ ...options, data: { ...options.data, CREATE_BY: employeeCode, UPDATE_BY: employeeCode } })
}

export default class UserTeamServices {
  static members() {
    return axiosRequest<ResultDataResponseI<UserTeamMember>>({ url: `${root}/get`, method: 'POST' })
  }

  static save(teams: { employeeCode: string; team: UserTeam | null }[]) {
    return auditRequest<ResultDataResponseI<UserTeamMember>>({ url: `${root}/update`, method: 'POST', data: { teams } })
  }

  static mine(employeeCode: string) {
    return axiosRequest<ResultDataResponseI<{ team: UserTeam | null }>>({
      url: `${root}/mine`,
      method: 'POST',
      data: { employeeCode }
    })
  }
}
