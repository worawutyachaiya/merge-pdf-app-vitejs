import { useState } from 'react'
import {
  Box,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  Typography
} from '@mui/material'
import type { ExportRecordSnapshot } from '@/_workspace/types/merge-pdf/ExportRecord'

export default function ExportRecordDetails({ record }: { record: ExportRecordSnapshot }) {
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const source = record.SOURCE_DATA
  const shipmentRow = source.shipmentRow
  const sharedRow = shipmentRow && !source.rows.some(row => row.rowNumber === shipmentRow.rowNumber)
  const rows = sharedRow ? [shipmentRow, ...source.rows] : source.rows
  return (
    <Stack spacing={2}>
      <Typography variant='h6'>Export Record</Typography>
      <Typography variant='body2'>
        HAWB: {record.HAWB} · Invoice: {record.INVOICE_NO}
      </Typography>
      <Typography variant='body2' color='text.secondary'>
        {record.SOURCE_FILE_NAME} · {record.SOURCE_SHEET_NAME} · Source revision {record.REVISION_NO}
      </Typography>
      {sharedRow && (
        <Typography variant='caption' color='text.secondary'>
          The shipment row contains shared shipment details. Invoice items follow below.
        </Typography>
      )}
      <Box sx={{ border: 1, borderColor: 'divider', borderRadius: 1, overflow: 'hidden' }}>
        <TableContainer sx={{ maxHeight: 420 }}>
          <Table size='small' stickyHeader aria-label='All Export Record columns'>
            <TableHead>
              <TableRow>
                <TableCell sx={{ minWidth: 100 }}>Source row</TableCell>
                {source.columns.map(column => (
                  <TableCell key={column.key} sx={{ minWidth: 150, whiteSpace: 'nowrap' }}>
                    <Typography variant='caption' color='text.secondary'>
                      {column.key}
                    </Typography>
                    <Typography variant='body2'>
                      {[...new Set(column.headers.filter(Boolean))].join(' / ') || '(blank header)'}
                    </Typography>
                  </TableCell>
                ))}
              </TableRow>
            </TableHead>
            <TableBody>
              {rows.slice(page * pageSize, (page + 1) * pageSize).map(row => (
                <TableRow key={row.rowNumber}>
                  <TableCell>
                    {row.rowNumber}
                    {sharedRow && row.rowNumber === shipmentRow.rowNumber ? ' (shipment)' : ''}
                  </TableCell>
                  {source.columns.map((column, index) => (
                    <TableCell
                      key={column.key}
                      title={row.cells[index]?.formula ? `Formula: ${row.cells[index]?.formula}` : undefined}
                      sx={{ whiteSpace: 'pre-wrap', verticalAlign: 'top' }}
                    >
                      {row.cells[index]?.text ?? ''}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableContainer>
        <TablePagination
          component='div'
          count={rows.length}
          rowsPerPage={pageSize}
          page={page}
          rowsPerPageOptions={[10, 25, 50]}
          onPageChange={(_, next) => setPage(next)}
          onRowsPerPageChange={event => {
            setPageSize(Number(event.target.value))
            setPage(0)
          }}
        />
      </Box>
    </Stack>
  )
}
