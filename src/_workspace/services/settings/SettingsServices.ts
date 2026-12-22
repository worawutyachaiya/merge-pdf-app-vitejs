import SettingsAPI from '@/_workspace/api/settings/SettingsAPI'
import type { DocumentOrderCategory, DocumentOrderItem, OtherDescription } from '@/_workspace/types/settings/Settings'
import axiosRequest from '@/libs/axios/axiosRequest'
import type { ResultDataResponseI } from '@/libs/axios/types/AxiosResponseInterface'
import { getUserData } from '@/utils/user-profile/userLoginProfile'

export const createSettingsServices = (root: string) =>
  class SettingsServices {
    static documentOrder() {
      return axiosRequest<ResultDataResponseI<DocumentOrderCategory>>({
        url: `${root}/document-order/get`,
        method: 'POST'
      })
    }

    static saveDocumentOrder(order: DocumentOrderItem[]) {
      const user = getUserData()
      const employeeCode = String(user.EMPLOYEE_CODE ?? '').trim()
      if (!String(user.USER_ID ?? '').trim() || !employeeCode || employeeCode.length > 30)
        return Promise.reject(new Error('Employee code is missing. Please sign in again.'))
      return axiosRequest<ResultDataResponseI<DocumentOrderCategory>>({
        url: `${root}/document-order/update`,
        method: 'POST',
        data: { order, CREATE_BY: employeeCode, UPDATE_BY: employeeCode }
      })
    }

    static otherDescriptions() {
      return axiosRequest<ResultDataResponseI<OtherDescription>>({
        url: `${root}/other-descriptions/get`,
        method: 'POST'
      })
    }

    static saveOtherDescriptions(currentIds: number[], names: string[]) {
      const user = getUserData()
      const employeeCode = String(user.EMPLOYEE_CODE ?? '').trim()
      if (!String(user.USER_ID ?? '').trim() || !employeeCode || employeeCode.length > 30)
        return Promise.reject(new Error('Employee code is missing. Please sign in again.'))
      return axiosRequest<ResultDataResponseI<OtherDescription>>({
        url: `${root}/other-descriptions/update`,
        method: 'POST',
        data: { currentIds, names, CREATE_BY: employeeCode, UPDATE_BY: employeeCode }
      })
    }
  }

export default createSettingsServices(SettingsAPI.API_ROOT_URL)
