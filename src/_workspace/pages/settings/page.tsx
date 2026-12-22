import { Grid } from '@mui/material'
import DxBreadCrumbs from '@/_template/DxBreadCrumbs'
import DocumentOrderSettings from './DocumentOrderSettings'
import AccountingEmailSettings from './AccountingEmailSettings'
import OtherDescriptionSettings from './OtherDescriptionSettings'
import { breadcrumbNavigation, MENU_NAME } from './env'
import { DocumentWorkflowProvider, useDocumentWorkflow } from '../merge-pdf/DocumentWorkflowContext'

const SettingsContent = () => {
  const { isExport } = useDocumentWorkflow()
  return (
    <Grid container spacing={6}>
      <Grid size={12} sx={{ display: 'flex', alignItems: 'center' }}>
        <DxBreadCrumbs
          menuName={MENU_NAME}
          breadcrumbNavigation={
            isExport ? [{ menuName: 'Export Control' }, { menuName: MENU_NAME }] : breadcrumbNavigation
          }
        />
      </Grid>
      <Grid size={{ xs: 12, lg: isExport ? 7 : 5 }}>
        <DocumentOrderSettings />
      </Grid>
      {isExport && (
        <Grid size={{ xs: 12, lg: 5 }}>
          <OtherDescriptionSettings />
        </Grid>
      )}
      {!isExport && (
        <Grid size={{ xs: 12, lg: 7 }}>
          <AccountingEmailSettings />
        </Grid>
      )}
    </Grid>
  )
}

const SettingsPage = ({ exportControl = false }: { exportControl?: boolean }) => (
  <DocumentWorkflowProvider exportControl={exportControl}>
    <SettingsContent />
  </DocumentWorkflowProvider>
)

export default SettingsPage
