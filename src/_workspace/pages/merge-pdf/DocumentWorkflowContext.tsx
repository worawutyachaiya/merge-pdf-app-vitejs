/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, type ReactNode } from 'react'
import MergePdfServices, { createMergePdfServices } from '@/_workspace/services/merge-pdf/MergePdfServices'
import * as combination from './env'
import * as general from '../general-documents/env'

const combinationWorkflow = { ...combination, services: MergePdfServices, queryKey: 'MERGE_PDF', isGeneral: false }
const generalWorkflow = {
  ...general,
  services: createMergePdfServices('general-documents'),
  queryKey: 'GENERAL_DOCUMENTS',
  isGeneral: true
}
interface DocumentWorkflowConfig {
  MENU_ID: number
  MENU_NAME: string
  breadcrumbNavigation: { menuName: string }[]
  services: typeof MergePdfServices
  queryKey: string
  isGeneral: boolean
}
const DocumentWorkflowContext = createContext<DocumentWorkflowConfig>(combinationWorkflow)
export const useDocumentWorkflow = () => useContext(DocumentWorkflowContext)
export const DocumentWorkflowProvider = ({ general = false, children }: { general?: boolean; children: ReactNode }) => (
  <DocumentWorkflowContext.Provider value={general ? generalWorkflow : combinationWorkflow}>
    {children}
  </DocumentWorkflowContext.Provider>
)
