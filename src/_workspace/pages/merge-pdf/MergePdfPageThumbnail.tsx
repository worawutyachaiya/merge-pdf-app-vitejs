import { useEffect, useState } from 'react'
import { Box, CircularProgress, Typography } from '@mui/material'

import { useMergePdfPageThumbnail } from '@/_workspace/react-query/hooks/useMergePdf'

import { useObjectUrl } from './useObjectUrl'
import { DEFAULT_PAGE_LAYOUT, isDefaultPageLayout, thumbnailTransform, type PageLayout } from './pageLayout'

interface Props {
  jobId: number
  pageId: number
  rotation: number
  enabled?: boolean
  label: string
  deskew?: number
  localImage?: string
  layout?: PageLayout
}

const useImageSize = (url: string | undefined, enabled: boolean) => {
  const [size, setSize] = useState<{ url: string; width: number; height: number }>()
  useEffect(() => {
    if (!url || !enabled) return
    const image = new Image()
    image.onload = () => setSize({ url, width: image.naturalWidth, height: image.naturalHeight })
    image.src = url
    return () => {
      image.onload = null
    }
  }, [url, enabled])
  return size?.url === url ? size : undefined
}

const MergePdfPageThumbnail = ({
  jobId,
  pageId,
  rotation,
  enabled = true,
  label,
  localImage,
  deskew = 0,
  layout = DEFAULT_PAGE_LAYOUT
}: Props) => {
  const query = useMergePdfPageThumbnail(jobId, pageId, rotation, enabled && pageId > 0)
  const fetchedUrl = useObjectUrl(enabled ? query.data : undefined)
  const url = localImage ? `data:image/png;base64,${localImage}` : fetchedUrl
  const scaled = !isDefaultPageLayout(layout)
  const imageSize = useImageSize(url, scaled)

  // หน้าที่ย่อขยายแล้วต้องตัดส่วนที่เกินกระดาษเหมือน PDF จริง จึงวาดใน SVG ขนาดเท่ากระดาษ
  if (url && scaled && imageSize) {
    const imageRotation = localImage ? rotation : 0
    const { viewBox, transform } = thumbnailTransform({
      imageWidth: imageSize.width,
      imageHeight: imageSize.height,
      imageRotation,
      pageRotation: rotation,
      deskew,
      layout
    })
    return (
      <Box
        component='svg'
        role='img'
        aria-label={label}
        viewBox={viewBox}
        preserveAspectRatio='xMidYMid meet'
        sx={{ width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <svg viewBox={viewBox} overflow='hidden'>
          <rect width='100%' height='100%' fill='white' />
          <image href={url} width={imageSize.width} height={imageSize.height} transform={transform} />
        </svg>
      </Box>
    )
  }

  if (url) {
    return (
      <Box
        component='img'
        alt={label}
        src={url}
        draggable={false}
        sx={{
          width: '100%',
          height: '100%',
          objectFit: 'contain',
          pointerEvents: 'none',
          transform: `rotate(${(localImage ? rotation : 0) - deskew}deg)`
        }}
      />
    )
  }
  if (query.isError) {
    return (
      <Typography variant='caption' color='error'>
        Preview unavailable
      </Typography>
    )
  }
  return enabled ? (
    <CircularProgress size={24} aria-label={`Loading ${label}`} />
  ) : (
    <i className='tabler-file-type-pdf text-4xl' />
  )
}

export default MergePdfPageThumbnail
