import type { VerticalMenuDataType } from '@/types/menuTypes'

interface MenuPermission {
  id?: string | number
  children?: readonly MenuPermission[]
}

export const filterMenuByPermission = (
  items: readonly VerticalMenuDataType[],
  permissions: readonly MenuPermission[]
): VerticalMenuDataType[] => {
  const allowedIds = new Set<number>()
  const collectIds = (nodes: readonly MenuPermission[]) => {
    for (const node of nodes) {
      if (node.id !== undefined) allowedIds.add(Number(node.id))
      if (node.children) collectIds(node.children)
    }
  }
  collectIds(permissions)

  const menu: VerticalMenuDataType[] = []
  let pendingSection: VerticalMenuDataType | undefined
  for (const item of items) {
    if ('isSection' in item && item.isSection) {
      pendingSection = item
      continue
    }
    if (!('id' in item) || typeof item.id !== 'number' || !allowedIds.has(item.id)) continue
    // Section markers follow the company template's flat menu structure.
    // Add the heading only when its first permitted menu is found.
    if (pendingSection) {
      menu.push(pendingSection)
      pendingSection = undefined
    }
    menu.push(item)
  }
  return menu
}
