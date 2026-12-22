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
  SOURCE_HAWB: string
  HAWB_OVERRIDE?: string | null
  INVOICE_ADDITIONS?: string[] | null
  INVOICE_REMOVALS?: string[] | null
  SOURCE_INVOICES: ExportRecordInvoice[]
  INVOICE_NO: string
  INVOICES: ExportRecordInvoice[]
  SOURCE_FILE_NAME: string
  SOURCE_SHEET_NAME: string
  SOURCE_DATA: ExportRecordSource
  REVISION_NO: number
  CREATE_BY: string
  CREATE_DATE: string
  UPDATE_BY: string
  UPDATE_DATE: string
}

export interface ExportRecordInvoice {
  number: string
  date: string | null
  firstRow: number
  rowCount: number
}

export interface ExportRecordEdit {
  jobId: number
  rowVersion: number
  hawb?: string | null
  invoices?: string[] | null
  resetInvoices?: boolean
}

export interface ExportRecordPreview {
  draftCount: number
  duplicateCount: number
  newCount: number
  rowCount: number
  issues: {
    rowNumber: number
    message: string
    number?: string
    hawb?: string
    summary?: string
    details?: { label: string; rows: number[] }[]
  }[]
  drafts: {
    index: string
    number: string
    invoiceDate: string
    hawb: string
    invoice: string
    invoices: ExportRecordInvoice[]
    rowCount: number
    firstRow: number
    duplicate: boolean
    existingStatus: string | null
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

export interface ExportBulkUploadResult {
  index: string
  jobId: number
  fileName: string
  pageCount: number
}
