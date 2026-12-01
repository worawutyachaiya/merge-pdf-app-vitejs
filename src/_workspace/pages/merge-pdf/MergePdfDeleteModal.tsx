import { AxiosError } from 'axios'

import { useMergePdfActions } from '@/_workspace/react-query/hooks/useMergePdf'
import type { MergePdfJob } from '@/_workspace/types/merge-pdf/MergePdf'
import ConfirmModal from '@/components/ConfirmModal'
import { ToastMessageError, ToastMessageSuccess } from '@/components/ToastMessage'

import { useDocumentWorkflow } from './DocumentWorkflowContext'

interface Props {
  job: MergePdfJob
  onClose: () => void
  onDeleted: () => void
}

const MergePdfDeleteModal = ({ job, onClose, onDeleted }: Props) => {
  const { isGeneral } = useDocumentWorkflow()
  const actions = useMergePdfActions()
  const remove = async () => {
    try {
      await actions.deleteJob.mutateAsync({ jobId: job.JOB_ID, rowVersion: job.ROW_VERSION })
      ToastMessageSuccess({ title: 'Delete Document', message: isGeneral ? 'Document deleted' : 'Document and shared PDF deleted' })
      onDeleted()
      onClose()
    } catch (error: unknown) {
      const response: unknown = error instanceof AxiosError ? error.response?.data : null
      const message =
        response && typeof response === 'object' && 'Message' in response && typeof response.Message === 'string'
          ? response.Message
          : error instanceof Error
            ? error.message
            : 'Unable to delete document'
      ToastMessageError({ title: 'Delete Document', message })
    }
  }

  return (
    <ConfirmModal
      show
      onConfirmClick={() => void remove()}
      onCloseClick={onClose}
      isDelete
      isLoading={actions.deleteJob.isPending}
      title='Delete document'
      description={isGeneral ? `Delete "${job.JOB_TITLE}"? You can find it using Including Cancelled and restore it later.` : `Delete "${job.OUTPUT_FILE_NAME ?? job.JOB_TITLE}" and its PDF from the shared folder? You can find it using Including Cancelled and restore it later.`}
      confirmLabel='Delete'
    />
  )
}

export default MergePdfDeleteModal
