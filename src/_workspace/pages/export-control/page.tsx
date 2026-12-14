import MergePdfPage from '../merge-pdf/page'
import { DocumentWorkflowProvider, type DocumentWorkflowName } from '../merge-pdf/DocumentWorkflowContext'

// Export Documents > Oversea (default), Document or Domestics.
export default function ExportCombinationPage({
  workflow = 'export'
}: {
  workflow?: Extract<DocumentWorkflowName, 'export' | 'exportDocument' | 'exportDomestics'>
}) {
  return (
    <DocumentWorkflowProvider workflow={workflow}>
      <MergePdfPage />
    </DocumentWorkflowProvider>
  )
}
