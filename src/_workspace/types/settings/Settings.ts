export interface DocumentOrderCategory {
  CATEGORY_ID: number
  CATEGORY_CODE?: string
  CATEGORY_NAME: string
  SORT_ORDER: number
  REVISION_NO: number
  IS_ENABLED: number
  REQUIRED_FOR_COMPLETE: number
}

export type DocumentOrderItem = { name: string; enabled: boolean } & (
  | { categoryId: number; revisionNo: number }
  | { categoryId: null }
)

export interface OtherDescription {
  DESCRIPTION_ID: number
  DESCRIPTION_NAME: string
  SORT_ORDER: number
}
