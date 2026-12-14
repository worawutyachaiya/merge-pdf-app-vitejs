import { useEffect } from 'react'
import { useState } from 'react'

import { zodResolver } from '@hookform/resolvers/zod'
import Grid from '@mui/material/Grid'
import { FormProvider, useForm, useFormState, useWatch } from 'react-hook-form'

import { DxProvider, useDxContext } from '@/_template/DxContextProvider'
import DxWatchSearchFilters from '@/_template/DxWatchSearchFilters'
import SkeletonCustom from '@/components/SkeletonCustom'

import MergePdfSearchFilters from './MergePdfSearchFilters'
import MergePdfDashboard from './MergePdfDashboard'
import MergePdfSearchResult from './MergePdfSearchResult'
import {
  fetchMergePdfListValues,
  mergePdfListSchema,
  type MergePdfListValues
} from './validationSchema'

import { useDocumentWorkflow } from './DocumentWorkflowContext'

interface Props {
  onOpen: (jobId: number) => void
  onAdd: (year: string, jobCode?: string) => Promise<boolean>
  creatingDraft: boolean
  refreshVersion: number
}

const InnerList = ({ onOpen, onAdd, creatingDraft, refreshVersion }: Props) => {
  const { MENU_ID, isGeneral, isExportFamily } = useDocumentWorkflow()
  const { setIsEnableFetching } = useDxContext()
  const [appliedSearchFilters, setAppliedSearchFilters] = useState<MergePdfListValues['searchFilters'] | null>(null)
  const [profileSaveRequest, setProfileSaveRequest] = useState(0)
  const methods = useForm<MergePdfListValues>({
    resolver: zodResolver(mergePdfListSchema),
    defaultValues: async () => {
      const values = await fetchMergePdfListValues(MENU_ID, isGeneral, isExportFamily)
      setAppliedSearchFilters(values.searchFilters)
      return values
    }
  })
  const { control } = methods
  const { isLoading } = useFormState({ control })
  const searchFilters = useWatch({ control, name: 'searchFilters' })

  useEffect(() => {
    if (!isLoading) setIsEnableFetching(true)
  }, [isLoading, setIsEnableFetching])

  return (
    <FormProvider {...methods}>
      {!isLoading && MENU_ID > 0 && (
        <DxWatchSearchFilters
          MENU_ID={MENU_ID}
          searchFiltersData={searchFilters}
          searchResultsMetadata={{ columnOrderVersion: isGeneral ? 2 : 1 }}
          saveRequest={profileSaveRequest}
          saveOnMount={methods.getValues('searchResults.needsColumnOrderMigration') === true}
        />
      )}
      <Grid container spacing={6}>
        {!isLoading && (
          <Grid size={12}>
            {appliedSearchFilters && <MergePdfDashboard onOpen={onOpen} searchFilters={appliedSearchFilters} />}
          </Grid>
        )}
        <Grid size={12}>
          <MergePdfSearchFilters onSearch={filters => {
            setAppliedSearchFilters(filters)
            setProfileSaveRequest(request => request + 1)
          }} />
        </Grid>
        <Grid size={12}>
          {isLoading ? (
            <SkeletonCustom />
          ) : (
            <MergePdfSearchResult onOpen={onOpen} onAdd={onAdd} creatingDraft={creatingDraft} refreshVersion={refreshVersion} />
          )}
        </Grid>
      </Grid>
    </FormProvider>
  )
}

const MergePdfList = (props: Props) => (
  <DxProvider>
    <InnerList {...props} />
  </DxProvider>
)

export default MergePdfList
