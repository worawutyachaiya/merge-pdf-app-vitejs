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

  // A parent menu (like masterdata's) shows only its permitted children, and only when it has one.
  const permitted = (item: VerticalMenuDataType): VerticalMenuDataType | undefined => {
    if ('children' in item && Array.isArray(item.children)) {
      const children = (item.children as VerticalMenuDataType[]).flatMap(child => permitted(child) ?? [])
      return children.length ? ({ ...item, children } as VerticalMenuDataType) : undefined
    }
    return 'id' in item && typeof item.id === 'number' && allowedIds.has(item.id) ? item : undefined
  }

  const menu: VerticalMenuDataType[] = []
  let pendingSection: VerticalMenuDataType | undefined
  for (const item of items) {
    if ('isSection' in item && item.isSection) {
      pendingSection = item
      continue
    }
    const allowed = permitted(item)
    if (!allowed) continue
    // Section markers follow the company template's flat menu structure.
    // Add the heading only when its first permitted menu is found.
    if (pendingSection) {
      menu.push(pendingSection)
      pendingSection = undefined
    }
    menu.push(allowed)
  }
  return menu
}
