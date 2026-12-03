import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import SettingsServices from '@/_workspace/services/settings/SettingsServices'
import type { DocumentOrderItem } from '@/_workspace/types/settings/Settings'
import { useDocumentWorkflow } from '@/_workspace/pages/merge-pdf/DocumentWorkflowContext'

export const useDocumentOrder = (enabled = true) => {
  const { settingsServices, settingsQueryKey } = useDocumentWorkflow()
  return useQuery({
    queryKey: [settingsQueryKey, 'document-order'],
    enabled,
    queryFn: settingsServices.documentOrder,
    staleTime: 0,
    retry: false,
    refetchOnWindowFocus: false
  })
}

export const useSaveDocumentOrder = (
  onSuccess: (response: Awaited<ReturnType<typeof SettingsServices.saveDocumentOrder>>) => void,
  onError: (error: Error) => void
) => {
  const queryClient = useQueryClient()
  const { settingsServices, settingsQueryKey } = useDocumentWorkflow()
  return useMutation({
    mutationFn: (order: DocumentOrderItem[]) => settingsServices.saveDocumentOrder(order),
    onSuccess: response => {
      if (response.data.Status) queryClient.setQueryData([settingsQueryKey, 'document-order'], response)
      onSuccess(response)
    },
    onError
  })
}
