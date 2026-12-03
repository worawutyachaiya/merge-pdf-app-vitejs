import MergePdfPage from '../merge-pdf/page'
import { DocumentWorkflowProvider } from '../merge-pdf/DocumentWorkflowContext'

export default function ExportCombinationPage() {
  return (
    <DocumentWorkflowProvider exportControl>
      <MergePdfPage />
    </DocumentWorkflowProvider>
  )
}
