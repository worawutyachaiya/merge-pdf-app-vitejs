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
  isExportFamily: false,
  requiresEntryStatus04: true,
  codePattern: /^I\d{2}-\d{4,}$/,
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
  isExportFamily: false,
  requiresEntryStatus04: false,
  codePattern: null,
  settingsServices: SettingsServices,
  settingsMenuId,
  settingsQueryKey: 'SETTINGS'
}
// Export Documents > Oversea. isExport means Oversea only (Export Record, indexes, declaration number).
const exportWorkflow = {
  MENU_ID: exportControl.MENU_ID,
  MENU_NAME: exportControl.MENU_NAME,
  breadcrumbNavigation: exportControl.breadcrumbNavigation,
  services: createMergePdfServices('export-control/combination'),
  queryKey: 'EXPORT_COMBINATION',
  isGeneral: false,
  isExport: true,
  isExportFamily: true,
  requiresEntryStatus04: true,
  codePattern: null,
  settingsServices: createSettingsServices('export-control/settings'),
  settingsMenuId: exportControl.SETTINGS_MENU_ID,
  settingsQueryKey: 'EXPORT_SETTINGS'
}
// Export Documents > Document / Domestics: Export document types (shared with Oversea, read only here),
// numbered and edited like Import. Their required types come from the API (Document: HAWB, Domestics: none).
const exportDocumentWorkflow = {
  MENU_ID: exportControl.DOCUMENT_MENU_ID,
  MENU_NAME: exportControl.DOCUMENT_MENU_NAME,
  breadcrumbNavigation: exportControl.documentBreadcrumbNavigation,
  services: createMergePdfServices('export-control/document'),
  queryKey: 'EXPORT_DOCUMENT',
  isGeneral: false,
  isExport: false,
  isExportFamily: true,
  requiresEntryStatus04: false,
  codePattern: /^ED\d{2}-\d{4,}$/,
  settingsServices: createSettingsServices('export-control/document/settings'),
  settingsMenuId: exportControl.SETTINGS_MENU_ID,
  settingsQueryKey: 'EXPORT_DOCUMENT_SETTINGS'
}
const exportDomesticsWorkflow = {
  MENU_ID: exportControl.DOMESTICS_MENU_ID,
  MENU_NAME: exportControl.DOMESTICS_MENU_NAME,
  breadcrumbNavigation: exportControl.domesticsBreadcrumbNavigation,
  services: createMergePdfServices('export-control/domestics'),
  queryKey: 'EXPORT_DOMESTICS',
  isGeneral: false,
  isExport: false,
  isExportFamily: true,
  requiresEntryStatus04: false,
  codePattern: /^D\d{2}-\d{4,}$/,
  settingsServices: createSettingsServices('export-control/domestics/settings'),
  settingsMenuId: exportControl.SETTINGS_MENU_ID,
  settingsQueryKey: 'EXPORT_DOMESTICS_SETTINGS'
}
const workflows = {
  combination: combinationWorkflow,
  general: generalWorkflow,
  export: exportWorkflow,
  exportDocument: exportDocumentWorkflow,
  exportDomestics: exportDomesticsWorkflow
}
export type DocumentWorkflowName = keyof typeof workflows

interface DocumentWorkflowConfig {
  MENU_ID: number
  MENU_NAME: string
  breadcrumbNavigation: { menuName: string }[]
  services: typeof MergePdfServices
  queryKey: string
  isGeneral: boolean
  /** Oversea only. */
  isExport: boolean
  /** Oversea, Document and Domestics: Export document types. */
  isExportFamily: boolean
  requiresEntryStatus04: boolean
  /** Annual running code shown as the document name (I26-0001, ED26-0001, D26-0001). */
  codePattern: RegExp | null
  settingsServices: typeof SettingsServices
  settingsMenuId: number
  settingsQueryKey: string
}
const DocumentWorkflowContext = createContext<DocumentWorkflowConfig>(combinationWorkflow)
export const useDocumentWorkflow = () => useContext(DocumentWorkflowContext)
export const DocumentWorkflowProvider = ({
  general = false,
  exportControl = false,
  workflow,
  children
}: {
  general?: boolean
  exportControl?: boolean
  workflow?: DocumentWorkflowName
  children: ReactNode
}) => (
  <DocumentWorkflowContext.Provider
    value={workflows[workflow ?? (exportControl ? 'export' : general ? 'general' : 'combination')]}
  >
    {children}
  </DocumentWorkflowContext.Provider>
)
