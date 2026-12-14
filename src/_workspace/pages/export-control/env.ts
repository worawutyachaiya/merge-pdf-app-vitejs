// IDs are assigned by the company's Security Center, never copied from Import.
// Export Documents is a parent menu; Oversea, Document and Domestics are its pages.
export const PARENT_MENU_ID = 799
export const PARENT_MENU_NAME = 'Export Documents'
export const SETTINGS_MENU_ID = 800

// Oversea: indexes reserved from Export Record (E26-0001).
export const MENU_ID = 802
export const MENU_NAME = 'Oversea'
export const breadcrumbNavigation = [{ menuName: 'Export Control' }, { menuName: PARENT_MENU_NAME }, { menuName: MENU_NAME }]

// Document and Domestics: Add New runs annual numbers like Import (ED26-0001, D26-0001).
export const DOCUMENT_MENU_ID = 803
export const DOCUMENT_MENU_NAME = 'Document'
export const documentBreadcrumbNavigation = [
  { menuName: 'Export Control' },
  { menuName: PARENT_MENU_NAME },
  { menuName: DOCUMENT_MENU_NAME }
]

export const DOMESTICS_MENU_ID = 804
export const DOMESTICS_MENU_NAME = 'Domestics'
export const domesticsBreadcrumbNavigation = [
  { menuName: 'Export Control' },
  { menuName: PARENT_MENU_NAME },
  { menuName: DOMESTICS_MENU_NAME }
]
