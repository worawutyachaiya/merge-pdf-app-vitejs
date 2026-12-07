export interface ExportRecordCell {
  value: string | number | boolean | null
  text: string
  type: string
  formula?: string
}

export interface ExportRecordSource {
  sheetName: string
  columns: { key: string; headers: string[] }[]
  rows: { rowNumber: number; cells: (ExportRecordCell | null)[] }[]
  shipmentRow?: { rowNumber: number; cells: (ExportRecordCell | null)[] }
}

export interface ExportRecordSnapshot {
  INDEX_CODE: string
  HAWB: string
  INVOICE_NO: string
  SOURCE_FILE_NAME: string
  SOURCE_SHEET_NAME: string
  SOURCE_DATA: ExportRecordSource
  REVISION_NO: number
  CREATE_BY: string
  CREATE_DATE: string
  UPDATE_BY: string
  UPDATE_DATE: string
}

export interface ExportRecordPreview {
  draftCount: number
  rowCount: number
  issues: { rowNumber: number; message: string }[]
  drafts: {
    index: string
    number: string
    shipDate: string
    hawb: string
    invoice: string
    rowCount: number
    firstRow: number
  }[]
}

export interface ExportRecordImportResult {
  created: number
  updated: number
  unchanged: number
  existing: number
  completed: number
  cancelled: number
}
