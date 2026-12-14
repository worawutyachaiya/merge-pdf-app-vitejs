// Column widths that fit a header on one line, measured with the page font.
// DxMRTTable headers use body2 (13px), weight 600, uppercase; body cells use 15px.

let context: CanvasRenderingContext2D | null | undefined

const measure = (text: string, font: string, fallbackPerChar: number): number => {
  if (context === undefined)
    context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  if (!context) return text.length * fallbackPerChar
  const family = getComputedStyle(document.body).fontFamily || 'sans-serif'
  context.font = `${font} ${family}`
  return context.measureText(text).width
}

export const headerTextWidth = (header: string): number => measure(header.toUpperCase(), '600 13px', 9)
export const bodyTextWidth = (text: string): number => measure(text, '400 15px', 8.5)

// Space a header cell needs besides its text (compact density).
const CELL_PADDING = 28
const SORT_ICON = 26
const DRAG_HANDLE = 28
const MENU_BUTTON = 28

export interface HeaderIcons {
  sort?: boolean
  drag?: boolean
  menu?: boolean
}

/** Width that shows the whole header on one line, and at least the given content width. */
export const fitColumnWidth = (
  header: string,
  contentWidth = 0,
  { sort = false, drag = true, menu = true }: HeaderIcons = {}
): number =>
  Math.ceil(
    Math.max(
      headerTextWidth(header) +
        CELL_PADDING +
        (sort ? SORT_ICON : 0) +
        (drag ? DRAG_HANDLE : 0) +
        (menu ? MENU_BUTTON : 0),
      contentWidth
    )
  )
