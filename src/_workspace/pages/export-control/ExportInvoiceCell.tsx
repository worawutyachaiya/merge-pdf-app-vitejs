import { useState } from 'react'
import { Box, Button, Popover, Typography } from '@mui/material'

export default function ExportInvoiceCell({ value }: { value?: string | null }) {
  const invoices =
    value
      ?.split(',')
      .map(invoice => invoice.trim())
      .filter(Boolean) ?? []
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null)

  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, width: '100%', minWidth: 0 }}>
      <Typography component='span' variant='inherit' noWrap title={invoices[0]} sx={{ minWidth: 0 }}>
        {invoices[0] ?? '-'}
      </Typography>
      {invoices.length > 1 && (
        <>
          <Button
            size='small'
            aria-label={`View all ${invoices.length} invoices`}
            aria-haspopup='dialog'
            aria-expanded={Boolean(anchor)}
            onClick={event => {
              event.stopPropagation()
              setAnchor(event.currentTarget)
            }}
            sx={{ minWidth: 0, flexShrink: 0, p: 0, whiteSpace: 'nowrap', textTransform: 'none' }}
          >
            +{invoices.length - 1} more
          </Button>
          <Popover
            open={Boolean(anchor)}
            anchorEl={anchor}
            onClose={() => setAnchor(null)}
            anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
            slotProps={{ paper: { sx: { p: 4, maxHeight: 320, maxWidth: 'min(420px, calc(100vw - 32px))' } } }}
          >
            <Box role='dialog' aria-label='Invoices'>
              <Typography sx={{ fontWeight: 600, mb: 2 }}>Invoices ({invoices.length})</Typography>
              <Box component='ul' sx={{ m: 0, pl: 4 }}>
                {invoices.map((invoice, index) => (
                  <Typography component='li' key={index} sx={{ overflowWrap: 'anywhere', py: 0.5 }}>
                    {invoice}
                  </Typography>
                ))}
              </Box>
            </Box>
          </Popover>
        </>
      )}
    </Box>
  )
}
