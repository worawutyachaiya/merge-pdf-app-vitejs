import MergePdfPage from '../merge-pdf/page'
import { DocumentWorkflowProvider } from '../merge-pdf/DocumentWorkflowContext'

export default function GeneralDocumentsPage() {
  return (
    <DocumentWorkflowProvider general>
      <MergePdfPage />
    </DocumentWorkflowProvider>
  )
}
