/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from 'react'
import MergePdfServices, { createMergePdfServices } from '@/_workspace/services/merge-pdf/MergePdfServices'
import * as combination from './env'
import * as general from '../general-documents/env'
import * as exportControl from '../export-control/env'
import SettingsServices, { createSettingsServices } from '@/_workspace/services/settings/SettingsServices'
import { MENU_ID as settingsMenuId } from '../settings/env'

const combinationWorkflow = {
  ...combination,
  services: MergePdfServices,
  queryKey: 'MERGE_PDF',
  isGeneral: false,
  isExport: false,
  settingsServices: SettingsServices,
  settingsMenuId,
  settingsQueryKey: 'SETTINGS'
}
const generalWorkflow = {
  ...general,
  services: createMergePdfServices('general-documents'),
  queryKey: 'GENERAL_DOCUMENTS',
  isGeneral: true,
  isExport: false,
  settingsServices: SettingsServices,
  settingsMenuId,
  settingsQueryKey: 'SETTINGS'
}
const exportWorkflow = {
  ...exportControl,
  services: createMergePdfServices('export-control/combination'),
  queryKey: 'EXPORT_COMBINATION',
  isGeneral: false,
  isExport: true,
  settingsServices: createSettingsServices('export-control/settings'),
  settingsMenuId: exportControl.SETTINGS_MENU_ID,
  settingsQueryKey: 'EXPORT_SETTINGS'
}
interface DocumentWorkflowConfig {
  MENU_ID: number
  MENU_NAME: string
  breadcrumbNavigation: { menuName: string }[]
  services: typeof MergePdfServices
  queryKey: string
  isGeneral: boolean
  isExport: boolean
  settingsServices: typeof SettingsServices
  settingsMenuId: number
  settingsQueryKey: string
}
const DocumentWorkflowContext = createContext<DocumentWorkflowConfig>(combinationWorkflow)
export const useDocumentWorkflow = () => useContext(DocumentWorkflowContext)
export const DocumentWorkflowProvider = ({
  general = false,
  exportControl = false,
  children
}: {
  general?: boolean
  exportControl?: boolean
  children: ReactNode
}) => (
  <DocumentWorkflowContext.Provider
    value={exportControl ? exportWorkflow : general ? generalWorkflow : combinationWorkflow}
  >
    {children}
  </DocumentWorkflowContext.Provider>
)
