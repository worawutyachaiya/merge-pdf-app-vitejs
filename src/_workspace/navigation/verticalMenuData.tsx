import type { VerticalMenuDataType } from '@/types/menuTypes'
import type { getDictionary } from '@/utils/getDictionary'

import { MENU_ID } from '@/_workspace/pages/merge-pdf/env'
import { MENU_ID as GENERAL_DOCUMENTS_MENU_ID } from '@/_workspace/pages/general-documents/env'
import { MENU_ID as SETTINGS_MENU_ID } from '@/_workspace/pages/settings/env'
import { MENU_ID as COMMON_SETTINGS_MENU_ID } from '@/_workspace/pages/common-settings/env'
import {
  MENU_ID as EXPORT_MENU_ID,
  MENU_NAME as EXPORT_MENU_NAME,
  PARENT_MENU_ID as EXPORT_PARENT_MENU_ID,
  PARENT_MENU_NAME as EXPORT_PARENT_MENU_NAME,
  DOCUMENT_MENU_ID as EXPORT_DOCUMENT_MENU_ID,
  DOCUMENT_MENU_NAME as EXPORT_DOCUMENT_MENU_NAME,
  DOMESTICS_MENU_ID as EXPORT_DOMESTICS_MENU_ID,
  DOMESTICS_MENU_NAME as EXPORT_DOMESTICS_MENU_NAME,
  SETTINGS_MENU_ID as EXPORT_SETTINGS_MENU_ID
} from '@/_workspace/pages/export-control/env'

const verticalMenuData = (dictionary: Awaited<ReturnType<typeof getDictionary>>): VerticalMenuDataType[] => [
  { label: dictionary.navigation.importControl, isSection: true, children: [] },
  { id: MENU_ID, label: 'Import Documents', icon: 'tabler-files', href: '/merge-pdf' },
  {
    id: SETTINGS_MENU_ID,
    label: dictionary.navigation.settings,
    icon: 'tabler-settings',
    href: '/settings'
  },
  { label: dictionary.navigation.exportControl, isSection: true, children: [] },
  {
    id: EXPORT_PARENT_MENU_ID,
    label: EXPORT_PARENT_MENU_NAME,
    icon: 'tabler-file-export',
    children: [
      { id: EXPORT_MENU_ID, label: EXPORT_MENU_NAME, icon: 'tabler-circle', href: '/export-control/combination' },
      { id: EXPORT_DOCUMENT_MENU_ID, label: EXPORT_DOCUMENT_MENU_NAME, icon: 'tabler-circle', href: '/export-control/document' },
      { id: EXPORT_DOMESTICS_MENU_ID, label: EXPORT_DOMESTICS_MENU_NAME, icon: 'tabler-circle', href: '/export-control/domestics' }
    ]
  },
  {
    id: EXPORT_SETTINGS_MENU_ID,
    label: dictionary.navigation.settings,
    icon: 'tabler-settings',
    href: '/export-control/settings'
  },
  { label: dictionary.navigation.common, isSection: true, children: [] },
  {
    id: GENERAL_DOCUMENTS_MENU_ID,
    label: dictionary.navigation.generalDocuments,
    icon: 'tabler-file-pencil',
    href: '/general-documents'
  },
  {
    id: COMMON_SETTINGS_MENU_ID,
    label: dictionary.navigation.commonSettings,
    icon: 'tabler-users-group',
    href: '/common-settings'
  }
]

export default verticalMenuData
