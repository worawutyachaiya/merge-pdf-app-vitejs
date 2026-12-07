import { useMemo, useState } from 'react'
import { Box, Button, Collapse, Typography } from '@mui/material'
import type { MRT_ColumnDef } from 'material-react-table'
import type { ExportRecordPreview } from '@/_workspace/types/merge-pdf/ExportRecord'
import ExportRecordTable from './ExportRecordTable'

type Issue = ExportRecordPreview['issues'][number]

function IssueDetails({ issue }: { issue: Issue }) {
  const [expanded, setExpanded] = useState(false)
  return (
    <Box>
      {issue.details?.length ? (
        <>
          <Typography variant='body2'>{issue.details.map(detail => detail.label).join(' / ')}</Typography>
          <Button
            size='small'
            onClick={() => setExpanded(value => !value)}
            aria-expanded={expanded}
            sx={{ px: 0, minWidth: 0 }}
          >
            {expanded ? 'Hide Excel rows' : 'Excel rows'}
          </Button>
          <Collapse in={expanded}>
            {issue.details.map((detail, i) => (
              <Typography key={i} variant='caption' component='div' color='text.secondary'>
                {detail.label}: {detail.rows.join(', ')}
              </Typography>
            ))}
          </Collapse>
        </>
      ) : (
        <Typography variant='body2'>Excel row {issue.rowNumber}</Typography>
      )}
    </Box>
  )
}

export default function ExportRecordIssues({ issues }: { issues: ExportRecordPreview['issues'] }) {
  const columns = useMemo<MRT_ColumnDef<Issue>[]>(
    () => [
      { accessorKey: 'number', header: 'No.', size: 80, Cell: ({ row }) => row.original.number ?? '-' },
      { accessorKey: 'hawb', header: 'HAWB', size: 210, Cell: ({ row }) => row.original.hawb ?? '-' },
      { id: 'issue', accessorFn: issue => issue.summary ?? issue.message, header: 'Issue', size: 220 },
      { id: 'details', header: 'Details', size: 400, Cell: ({ row }) => <IssueDetails issue={row.original} /> }
    ],
    []
  )
  return (
    <ExportRecordTable
      columns={columns}
      data={issues}
      maxHeight='100%'
      enablePagination={false}
      enableTopToolbar={false}
      enableBottomToolbar={false}
      enableSorting={false}
      enableColumnActions={false}
      enableColumnOrdering={false}
      muiTableProps={{ 'aria-label': 'Export Record issues to fix' }}
    />
  )
}
