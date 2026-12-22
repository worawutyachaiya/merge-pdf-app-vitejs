/* eslint-disable react-refresh/only-export-components */
import { lazy } from 'react'
import { Navigate, Route } from 'react-router'

const MergePdfPage = lazy(() => import('@/_workspace/pages/merge-pdf/page'))
const GeneralDocumentsPage = lazy(() => import('@/_workspace/pages/general-documents/page'))
const SettingsPage = lazy(() => import('@/_workspace/pages/settings/page'))
const ExportCombinationPage = lazy(() => import('@/_workspace/pages/export-control/page'))
const CommonSettingsPage = lazy(() => import('@/_workspace/pages/common-settings/page'))
const LandingRedirect = lazy(() => import('@/_workspace/router/LandingRedirect'))

export default (
  <>
    <Route path='/' element={<LandingRedirect />} />
    <Route path='/merge-pdf' element={<MergePdfPage key='combination' />} />
    <Route path='/general-documents' element={<GeneralDocumentsPage />} />
    <Route path='/settings' element={<SettingsPage />} />
    <Route path='/export-control/combination' element={<ExportCombinationPage key='oversea' />} />
    <Route path='/export-control/document' element={<ExportCombinationPage key='document' workflow='exportDocument' />} />
    <Route path='/export-control/domestics' element={<ExportCombinationPage key='domestics' workflow='exportDomestics' />} />
    <Route path='/export-control/settings' element={<SettingsPage exportControl />} />
    <Route path='/common-settings' element={<CommonSettingsPage />} />
    <Route path='/email-settings' element={<Navigate to='/settings' replace />} />
    <Route path='/merge-pdf/email-settings' element={<Navigate to='/settings' replace />} />
  </>
)
