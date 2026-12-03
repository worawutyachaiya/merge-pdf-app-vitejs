import type { VerticalMenuDataType } from '@/types/menuTypes'
import type { getDictionary } from '@/utils/getDictionary'

import { MENU_ID } from '@/_workspace/pages/merge-pdf/env'
import { MENU_ID as GENERAL_DOCUMENTS_MENU_ID } from '@/_workspace/pages/general-documents/env'
import { MENU_ID as SETTINGS_MENU_ID } from '@/_workspace/pages/settings/env'
import {
  MENU_ID as EXPORT_MENU_ID,
  MENU_NAME as EXPORT_MENU_NAME,
  SETTINGS_MENU_ID as EXPORT_SETTINGS_MENU_ID
} from '@/_workspace/pages/export-control/env'

const verticalMenuData = (dictionary: Awaited<ReturnType<typeof getDictionary>>): VerticalMenuDataType[] => [
  { label: dictionary.navigation.importControl, isSection: true, children: [] },
  { id: MENU_ID, label: 'Import Documents', icon: 'tabler-files', href: '/merge-pdf' },
  {
    id: GENERAL_DOCUMENTS_MENU_ID,
    label: dictionary.navigation.generalDocuments,
    icon: 'tabler-file-pencil',
    href: '/general-documents'
  },
  {
    id: SETTINGS_MENU_ID,
    label: dictionary.navigation.settings,
    icon: 'tabler-settings',
    href: '/settings'
  },
  { label: dictionary.navigation.exportControl, isSection: true, children: [] },
  { id: EXPORT_MENU_ID, label: EXPORT_MENU_NAME, icon: 'tabler-file-export', href: '/export-control/combination' },
  {
    id: EXPORT_SETTINGS_MENU_ID,
    label: dictionary.navigation.settings,
    icon: 'tabler-settings',
    href: '/export-control/settings'
  }
]

export default verticalMenuData
