import { useMemo } from 'react'
import { Stack, Typography } from '@mui/material'
import type { MRT_ColumnDef } from 'material-react-table'
import type {
  ExportRecordInvoice,
  ExportRecordSnapshot,
  ExportRecordSource
} from '@/_workspace/types/merge-pdf/ExportRecord'
import ExportRecordTable from './ExportRecordTable'

type SourceRow = ExportRecordSource['rows'][number]

export default function ExportRecordDetails({ record }: { record: ExportRecordSnapshot }) {
  const source = record.SOURCE_DATA
  const shipmentRow = source.shipmentRow
  const sharedRow = shipmentRow && !source.rows.some(row => row.rowNumber === shipmentRow.rowNumber)
  const rows = sharedRow ? [shipmentRow, ...source.rows] : source.rows
  const invoiceColumns = useMemo<MRT_ColumnDef<ExportRecordInvoice>[]>(
    () => [
      { accessorKey: 'number', header: 'Invoice', size: 260 },
      { accessorKey: 'date', header: 'Inv Date', size: 160, Cell: ({ row }) => row.original.date ?? '-' },
      { accessorKey: 'firstRow', header: 'Source row', size: 160 },
      { accessorKey: 'rowCount', header: 'Rows', size: 100 }
    ],
    []
  )
  const sourceColumns = useMemo<MRT_ColumnDef<SourceRow>[]>(
    () => [
      {
        accessorKey: 'rowNumber',
        header: 'Source row',
        size: 140,
        Cell: ({ row }) =>
          `${row.original.rowNumber}${sharedRow && row.original.rowNumber === shipmentRow?.rowNumber ? ' (shipment)' : ''}`
      },
      ...source.columns.map((column, index): MRT_ColumnDef<SourceRow> => {
        const label = [...new Set(column.headers.filter(Boolean))].join(' / ') || '(blank header)'
        return {
          id: column.key,
          header: label,
          size: 200,
          accessorFn: row => row.cells[index]?.text ?? '',
          Header: () => (
            <Stack>
              <Typography variant='caption' color='text.secondary'>
                {column.key}
              </Typography>
              <Typography variant='body2'>{label}</Typography>
            </Stack>
          ),
          Cell: ({ row }) => (
            <Typography
              variant='body2'
              sx={{ whiteSpace: 'pre-wrap' }}
              title={row.original.cells[index]?.formula ? `Formula: ${row.original.cells[index]?.formula}` : undefined}
            >
              {row.original.cells[index]?.text ?? ''}
            </Typography>
          )
        }
      })
    ],
    [source.columns, sharedRow, shipmentRow?.rowNumber]
  )
  return (
    <Stack spacing={2}>
      <Typography variant='h6'>Export Record</Typography>
      <Typography variant='body2'>
        Index: {record.INDEX_CODE} · HAWB: {record.HAWB} · {record.INVOICES.length} invoices
      </Typography>
      <Typography variant='body2' color='text.secondary'>
        {record.SOURCE_FILE_NAME} · {record.SOURCE_SHEET_NAME} · Source revision {record.REVISION_NO}
      </Typography>
      <ExportRecordTable
        columns={invoiceColumns}
        data={record.INVOICES}
        getRowId={invoice => invoice.number}
        maxHeight={220}
        enablePagination={false}
        enableTopToolbar={false}
        enableBottomToolbar={false}
        muiTableProps={{ 'aria-label': 'Invoices in this Export document set' }}
      />
      {sharedRow && (
        <Typography variant='caption' color='text.secondary'>
          The shipment row contains shared shipment details. Invoice items follow below.
        </Typography>
      )}
      <ExportRecordTable
        columns={sourceColumns}
        data={rows}
        getRowId={row => String(row.rowNumber)}
        maxHeight={420}
        initialState={{ columnPinning: { left: ['rowNumber'] } }}
        muiTableProps={{ 'aria-label': 'All Export Record columns' }}
      />
    </Stack>
  )
}
