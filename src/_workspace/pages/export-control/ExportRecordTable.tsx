import { Box, MenuItem, Pagination, Typography } from '@mui/material'
import type { MRT_RowData, MRT_TableOptions } from 'material-react-table'
import { FormProvider, useForm } from 'react-hook-form'
import { DxMRTTable } from '@/_template/DxMRTTable'
import CustomTextField from '@/components/mui/TextField'

type Props<TData extends MRT_RowData> = MRT_TableOptions<TData> & {
  maxHeight?: number | string
}

export default function ExportRecordTable<TData extends MRT_RowData>({
  maxHeight = 440,
  initialState,
  ...options
}: Props<TData>) {
  const form = useForm({ defaultValues: { searchResults: { pageSize: 25 } } })
  return (
    <FormProvider {...form}>
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <DxMRTTable
          isError={false}
          manualFiltering={false}
          manualPagination={false}
          manualSorting={false}
          enableRowActions={false}
          enableColumnFilters={false}
          enableGlobalFilter={false}
          layoutMode='grid'
          columnResizeMode='onEnd'
          initialState={{ density: 'compact', pagination: { pageIndex: 0, pageSize: 25 }, ...initialState }}
          muiTableContainerProps={({ table }) => ({
            sx: { flex: 1, minHeight: 0, maxHeight: table.getState().isFullScreen ? 'calc(100dvh - 160px)' : maxHeight }
          })}
          muiTablePaperProps={({ table }) => ({
            elevation: 0,
            sx: {
              flex: 1,
              minHeight: 0,
              display: 'flex',
              flexDirection: 'column',
              borderRadius: 0,
              border: '1px solid var(--mui-palette-customColors-inputBorder)'
            },
            style: { zIndex: table.getState().isFullScreen ? 2000 : undefined }
          })}
          renderTopToolbarCustomActions={({ table }) => (
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, p: 1 }}>
              <Typography>Show</Typography>
              <CustomTextField
                select
                value={table.getState().pagination.pageSize}
                onChange={event => table.setPageSize(Number(event.target.value))}
                sx={{ width: 80 }}
              >
                {[10, 25, 50, 100].map(size => (
                  <MenuItem key={size} value={size}>
                    {size}
                  </MenuItem>
                ))}
              </CustomTextField>
              <Typography>Entries</Typography>
            </Box>
          )}
          renderBottomToolbar={({ table }) => {
            const { pageIndex, pageSize } = table.getState().pagination
            const total = table.getRowCount()
            return (
              <Box
                sx={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'flex-end',
                  gap: 3,
                  p: 3,
                  flexShrink: 0
                }}
              >
                <Typography>
                  Showing {total === 0 ? 0 : pageIndex * pageSize + 1} to {Math.min((pageIndex + 1) * pageSize, total)}{' '}
                  of {total} entries
                </Typography>
                <Pagination
                  count={Math.max(1, table.getPageCount())}
                  page={pageIndex + 1}
                  onChange={(_, page) => table.setPageIndex(page - 1)}
                  variant='tonal'
                  shape='rounded'
                  color='primary'
                />
              </Box>
            )
          }}
          {...options}
        />
      </Box>
    </FormProvider>
  )
}
