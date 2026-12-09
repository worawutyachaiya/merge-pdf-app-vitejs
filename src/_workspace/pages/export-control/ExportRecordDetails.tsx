import { useEffect, useMemo, useState } from 'react'
import { useTheme } from '@mui/material/styles'
import type { MRT_ColumnDef } from 'material-react-table'
import type {
  ExportRecordInvoice,
  ExportRecordSnapshot,
  ExportRecordSource
} from '@/_workspace/types/merge-pdf/ExportRecord'
import ExportRecordTable from './ExportRecordTable'

type SourceRow = ExportRecordSource['rows'][number]

const singleLine = (value: string) => value.replace(/\s*[\r\n]+\s*/g, ' ')
const singleLineTableStyles = {
  '& th, & td, & .Mui-TableHeadCell-Content-Wrapper': { whiteSpace: 'nowrap' },
  '& .Mui-TableHeadCell-Content-Actions': { flexShrink: 0 }
}

export default function ExportRecordDetails({
  record,
  view = 'invoices'
}: {
  record: ExportRecordSnapshot
  view?: 'invoices' | 'source'
}) {
  const theme = useTheme()
  const [fontsReady, setFontsReady] = useState(false)
  useEffect(() => {
    let active = true
    void document.fonts.ready.then(() => {
      if (active) setFontsReady(true)
    })
    return () => {
      active = false
    }
  }, [])
  const columnSize = useMemo(() => {
    return (header: string, values: string[]) => {
      const context = fontsReady ? document.createElement('canvas').getContext('2d') : null
      const measure = (text: string, weight: number) => {
        if (!context) return Array.from(text).length * 15
        context.font = `${weight} 15px ${theme.typography.fontFamily}`
        return context.measureText(singleLine(text)).width
      }
      // Leave room for sorting, ordering and menu controls beside the header.
      const size = Math.ceil(
        values.reduce(
          (width, value) => Math.max(width, measure(value, 400) + 24),
          measure(header.toUpperCase(), 600) + 104
        )
      )
      return { size, minSize: size }
    }
  }, [fontsReady, theme.typography.fontFamily])
  const source = record.SOURCE_DATA
  const rows = useMemo(() => {
    const shipmentRow = source.shipmentRow
    return shipmentRow && !source.rows.some(row => row.rowNumber === shipmentRow.rowNumber)
      ? [shipmentRow, ...source.rows]
      : source.rows
  }, [source])
  const invoiceColumns = useMemo<MRT_ColumnDef<ExportRecordInvoice>[]>(
    () => [
      {
        accessorKey: 'number',
        header: 'Invoice',
        ...columnSize(
          'Invoice',
          record.INVOICES.map(invoice => invoice.number)
        )
      },
      {
        accessorKey: 'date',
        header: 'Inv Date',
        ...columnSize(
          'Inv Date',
          record.INVOICES.map(invoice => invoice.date ?? '-')
        ),
        Cell: ({ row }) => row.original.date ?? '-'
      }
    ],
    [columnSize, record.INVOICES]
  )
  const sourceColumns = useMemo<MRT_ColumnDef<SourceRow>[]>(
    () =>
      source.columns.map((column, index): MRT_ColumnDef<SourceRow> => {
        const label = singleLine([...new Set(column.headers.filter(Boolean))].join(' / ') || '(blank header)')
        return {
          id: column.key,
          header: label,
          ...columnSize(
            label,
            rows.map(row => row.cells[index]?.text ?? '')
          ),
          accessorFn: row => singleLine(row.cells[index]?.text ?? ''),
          muiTableBodyCellProps: ({ row }) => ({
            title: row.original.cells[index]?.formula
              ? `Formula: ${row.original.cells[index]?.formula}`
              : row.original.cells[index]?.text
          })
        }
      }),
    [columnSize, rows, source.columns]
  )
  return view === 'invoices' ? (
    <ExportRecordTable
      columns={invoiceColumns}
      data={record.INVOICES}
      getRowId={invoice => invoice.number}
      maxHeight='100%'
      muiTableProps={{
        'aria-label': 'Invoices in this Export document set',
        sx: singleLineTableStyles
      }}
    />
  ) : (
    <ExportRecordTable
      columns={sourceColumns}
      data={rows}
      getRowId={row => String(row.rowNumber)}
      maxHeight='100%'
      muiTableProps={{
        'aria-label': 'All Export Record columns',
        sx: singleLineTableStyles
      }}
    />
  )
}
