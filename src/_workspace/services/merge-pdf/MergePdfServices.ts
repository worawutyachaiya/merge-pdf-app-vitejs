import MergePdfAPI from '@/_workspace/api/merge-pdf/MergePdfAPI'
import type {
  BatchPageAction,
  MergePdfDashboardJob,
  MergePdfDashboardSummary,
  MergePdfDetail,
  MergePdfForm,
  MergePdfJob
} from '@/_workspace/types/merge-pdf/MergePdf'
import axiosRequest from '@/libs/axios/axiosRequest'
import type { ResultDataResponseI } from '@/libs/axios/types/AxiosResponseInterface'
import type { AxiosRequestConfig, AxiosResponse } from 'axios'
import { getUserData } from '@/utils/user-profile/userLoginProfile'
import type { SystemFontInfo } from '@/_workspace/pages/merge-pdf/textFormatting'
import type { PageLayout } from '@/_workspace/pages/merge-pdf/pageLayout'
import type {
  ExportRecordEdit,
  ExportRecordImportResult,
  ExportBulkUploadResult,
  ExportRecordPreview
} from '@/_workspace/types/merge-pdf/ExportRecord'

const auditRequest = <T>(options: AxiosRequestConfig): Promise<AxiosResponse<T>> => {
  const user = getUserData()
  const employeeCode = String(user.EMPLOYEE_CODE ?? '').trim()
  if (!String(user.USER_ID ?? '').trim() || !employeeCode || employeeCode.length > 30) {
    return Promise.reject(new Error('Employee code is missing. Please sign in again.'))
  }
  if (options.data instanceof FormData) {
    options.data.set('CREATE_BY', employeeCode)
    options.data.set('UPDATE_BY', employeeCode)
    return axiosRequest<T>(options)
  }
  return axiosRequest<T>({ ...options, data: { ...options.data, CREATE_BY: employeeCode, UPDATE_BY: employeeCode } })
}

export const createMergePdfServices = (root: string) =>
  class MergePdfServices {
    static updateExportRecord({ jobId, ...fields }: ExportRecordEdit) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/export-record`,
        method: 'POST',
        data: fields
      })
    }
    static previewExportRecord(file: File) {
      const data = new FormData()
      data.append('file', file)
      return axiosRequest<ResultDataResponseI<ExportRecordPreview>>({
        url: `${root}/export-record/preview`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static exportRecordTemplate() {
      return axiosRequest<Blob>({
        url: `${root}/export-record/template`,
        method: 'POST',
        responseType: 'blob'
      })
    }

    static bulkUploadExportDocuments(files: File[]) {
      const data = new FormData()
      for (const file of files) data.append('files', file, file.name)
      return auditRequest<ResultDataResponseI<ExportBulkUploadResult>>({
        url: `${root}/jobs/bulk-documents`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static importExportRecord(file: File, updateExistingDrafts: boolean) {
      const data = new FormData()
      data.append('file', file)
      data.append('updateExistingDrafts', String(updateExistingDrafts))
      return auditRequest<ResultDataResponseI<ExportRecordImportResult>>({
        url: `${root}/export-record/import`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }
    static async systemIndexFonts() {
      const response = await axiosRequest<ResultDataResponseI<SystemFontInfo>>({
        url: `${root}/editor/system-fonts`,
        method: 'GET'
      })
      return response.data.ResultOnDb
    }

    static prepareEStampImage(file: File) {
      const data = new FormData()
      data.append('file', file)
      return auditRequest<ResultDataResponseI<{ image: string; width: number; height: number }>>({
        url: `${root}/editor/estamp-image`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static detectDocumentType(file: File) {
      const data = new FormData()
      data.append('file', file)
      data.append('fileName', file.name)
      return auditRequest<
        ResultDataResponseI<{
          categoryId: number
          source: 'FILENAME' | 'AUTO_TEXT' | 'UNKNOWN'
          confidence: number | null
        }>
      >({
        url: `${root}/editor/detect-document-type`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static prepareFile(file: File, combined: boolean, categoryId = 10, detectExcelPages = false) {
      const data = new FormData()
      data.append('file', file)
      data.append('combined', String(combined))
      data.append('categoryId', String(categoryId))
      if (detectExcelPages) data.append('detectExcelPages', 'true')
      return auditRequest<
        ResultDataResponseI<{
          sourceType: 'PDF' | 'EXCEL' | 'IMAGE'
          pageCount: number
          pdf: string
          thumbnails: string[]
          classifications: { categoryId: number; source: 'AUTO_TEXT' | 'UNKNOWN'; confidence: number | null }[] | null
          entryStatusCode: '04' | null
          entryStatusSource: 'DOCUMENT' | null
        }>
      >({
        url: `${root}/editor/prepare`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static preparedPagePreview(
      file: Blob,
      page: number,
      rotation: number,
      deskew: number,
      signal?: AbortSignal,
      layout?: PageLayout
    ) {
      const data = new FormData()
      data.append('file', file, 'preview.pdf')
      data.append('page', String(page))
      data.append('rotation', String(rotation))
      data.append('deskew', String(deskew))
      if (layout) data.append('layout', JSON.stringify(layout))
      return auditRequest<Blob>({
        url: `${root}/editor/page-preview`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false },
        responseType: 'blob',
        signal
      })
    }

    static saveEditor(jobId: number, rowVersion: number, changes: unknown, files: File[], mode: 'draft' | 'complete') {
      const data = new FormData()
      data.append('payload', JSON.stringify({ rowVersion, changes }))
      files.forEach(file => data.append('files', file))
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/editor/${mode}`,
        method: 'POST',
        data,
        headers: { 'Content-Type': false }
      })
    }

    static nextCode(year?: string) {
      return axiosRequest<ResultDataResponseI<{ code: string }>>({
        url: `${root}/jobs/next-code`,
        data: { year },
        method: 'POST'
      })
    }

    static updateHawb({ jobId, rowVersion, hawb }: { jobId: number; rowVersion: number; hawb: string | null }) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/hawb`,
        method: 'POST',
        data: { rowVersion, hawb }
      })
    }

    // Export: blank or null returns to the number read from the ใบขน PDF.
    static updateDeclarationNo({
      jobId,
      rowVersion,
      declarationNo
    }: {
      jobId: number
      rowVersion: number
      declarationNo: string | null
    }) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/declaration-no`,
        method: 'POST',
        data: { rowVersion, declarationNo }
      })
    }

    static batchPages(jobId: number, rowVersion: number, pageIds: number[], action: BatchPageAction) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/pages/batch`,
        method: 'POST',
        data: { rowVersion, pageIds, action }
      })
    }

    /** Oversea: Export Record items as Excel, for the listed page (jobIds) or every job matching the search. */
    static exportData(
      params: Parameters<typeof MergePdfServices.list>[0] & { TYPE: 'currentPage' | 'AllPage'; jobIds: number[] }
    ) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/export-data`,
        method: 'POST',
        data: params,
        responseType: 'blob'
      })
    }

    static list(params: {
      search: string
      hawb?: string
      includingCancelled?: boolean
      status: 'ALL' | 'DRAFT' | 'COMPLETED'
      page: number
      pageSize: number
      titleFilter: string
      updateByFilter: string
      sortBy: 'JOB_TITLE' | 'STATUS' | 'DOCUMENT_COUNT' | 'PAGE_COUNT' | 'UPDATE_DATE' | 'UPDATE_BY'
      sortDesc: boolean
      createdBy: string
      createDateFrom: string | null
      createDateTo: string | null
      updatedBy: string
      updateDateFrom: string | null
      updateDateTo: string | null
      /** Export only. Calendar days, YYYY-MM-DD. */
      invoiceDateFrom?: string | null
      invoiceDateTo?: string | null
      merNo?: string
      declarationNo?: string
      /** Export only. Omitted: any. */
      declarationStatus?: 'HAS' | 'MISSING'
    }) {
      return axiosRequest<ResultDataResponseI<MergePdfJob>>({
        url: `${root}/jobs/search`,
        method: 'POST',
        data: params
      })
    }

    static dashboard(
      from: string | null,
      to: string | null,
      createdBy: string,
      updatedFrom: string | null,
      updatedTo: string | null,
      updatedBy: string
    ) {
      return axiosRequest<ResultDataResponseI<MergePdfDashboardSummary>>({
        url: `${root}/jobs/dashboard`,
        method: 'POST',
        data: { from, to, createdBy, updatedFrom, updatedTo, updatedBy }
      })
    }

    static dashboardStatusJobs(
      from: string | null,
      to: string | null,
      createdBy: string,
      updatedFrom: string | null,
      updatedTo: string | null,
      updatedBy: string,
      status: 'DRAFT' | 'COMPLETED'
    ) {
      return axiosRequest<ResultDataResponseI<MergePdfDashboardJob>>({
        url: `${root}/jobs/dashboard/status`,
        method: 'POST',
        data: { from, to, createdBy, updatedFrom, updatedTo, updatedBy, status }
      })
    }

    static detail(jobId: number) {
      return axiosRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/detail`,
        method: 'POST'
      })
    }

    static create(fields: MergePdfForm) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/create`,
        method: 'POST',
        data: fields
      })
    }

    static saveDraft(jobId: number, rowVersion: number, fields: MergePdfForm) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/save-draft`,
        method: 'POST',
        data: { ...fields, rowVersion }
      })
    }

    static deleteDraft(jobId: number, rowVersion: number) {
      return auditRequest<ResultDataResponseI<{ JOB_ID: number }>>({
        url: `${root}/jobs/${jobId}/delete-draft`,
        method: 'POST',
        data: { rowVersion }
      })
    }

    static restoreJob(jobId: number, rowVersion: number) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/restore`,
        method: 'POST',
        data: { rowVersion }
      })
    }

    static categoryPdf(jobId: number, categoryId: number, signal?: AbortSignal) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/${jobId}/categories/${categoryId}/pdf`,
        method: 'POST',
        responseType: 'blob',
        signal
      })
    }

    static deleteJob(jobId: number, rowVersion: number) {
      return auditRequest<ResultDataResponseI<{ JOB_ID: number }>>({
        url: `${root}/jobs/${jobId}/delete`,
        method: 'POST',
        data: { rowVersion }
      })
    }

    static source(jobId: number, documentId: number) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/${jobId}/documents/${documentId}/source`,
        method: 'POST',
        responseType: 'blob'
      })
    }

    static upload(
      jobId: number,
      rowVersion: number,
      categoryId: number,
      entryStatusCode: string | null,
      file: File,
      description?: string
    ) {
      const form = new FormData()
      form.append('rowVersion', String(rowVersion))
      form.append('categoryId', String(categoryId))
      if (entryStatusCode) form.append('entryStatusCode', entryStatusCode)
      if (description) form.append('description', description)
      form.append('file', file)
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/documents`,
        method: 'POST',
        data: form,
        // The shared client defaults to JSON; let the browser add the multipart boundary.
        headers: { 'Content-Type': false }
      })
    }

    static combinedUpload(jobId: number, rowVersion: number, file: File, description?: string) {
      const form = new FormData()
      form.append('rowVersion', String(rowVersion))
      if (description) form.append('description', description)
      form.append('file', file)
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/combined-documents`,
        method: 'POST',
        data: form,
        headers: { 'Content-Type': false }
      })
    }

    static updatePageCategory(jobId: number, pageId: number, rowVersion: number, categoryId: number) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/pages/${pageId}/category`,
        method: 'POST',
        data: { rowVersion, categoryId }
      })
    }

    static rotatePage(jobId: number, pageId: number, rowVersion: number, delta: 90 | 270) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/pages/${pageId}/rotation`,
        method: 'POST',
        data: { rowVersion, delta }
      })
    }

    static removePage(jobId: number, pageId: number, rowVersion: number) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/pages/${pageId}/remove`,
        method: 'POST',
        data: { rowVersion }
      })
    }

    static pagePreview(
      jobId: number,
      pageId: number,
      signal?: AbortSignal,
      rotation?: number,
      deskew?: number,
      layout?: PageLayout
    ) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/${jobId}/pages/${pageId}/preview`,
        method: 'POST',
        responseType: 'blob',
        signal,
        data: { rotation, deskew, layout }
      })
    }

    static pageThumbnail(jobId: number, pageId: number, signal?: AbortSignal, rotation?: number) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/${jobId}/pages/${pageId}/thumbnail`,
        method: 'POST',
        responseType: 'blob',
        signal,
        data: { rotation }
      })
    }

    static removeDocument(jobId: number, documentId: number, rowVersion: number) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/documents/${documentId}/remove`,
        method: 'POST',
        data: { rowVersion }
      })
    }

    static updateEntryStatus(jobId: number, documentId: number, rowVersion: number, statusCode: string | null) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/documents/${documentId}/status`,
        method: 'POST',
        data: { rowVersion, statusCode }
      })
    }

    static reorder(jobId: number, rowVersion: number, pageIds: number[]) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/pages/reorder`,
        method: 'POST',
        data: { rowVersion, pageIds }
      })
    }

    static complete(jobId: number, rowVersion: number, fields?: MergePdfForm) {
      return auditRequest<ResultDataResponseI<MergePdfDetail>>({
        url: `${root}/jobs/${jobId}/complete`,
        method: 'POST',
        data: { rowVersion, fields }
      })
    }

    static preview(documentId: number) {
      return axiosRequest<Blob>({
        url: `${root}/documents/${documentId}/preview`,
        method: 'POST',
        responseType: 'blob'
      })
    }

    static download(jobId: number, publicationId: number, signal?: AbortSignal) {
      return axiosRequest<Blob>({
        url: `${root}/jobs/${jobId}/publications/${publicationId}/pdf`,
        method: 'POST',
        responseType: 'blob',
        signal
      })
    }
  }

export default createMergePdfServices(MergePdfAPI.API_ROOT_URL)
