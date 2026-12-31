import type { FieldOption } from '@hotshoe/shared'

/** RuoYi 的 TreeSelect：部门树和菜单树都是这个结构。 */
export interface TreeNode {
  id: number
  label: string
  disabled?: boolean
  children?: TreeNode[]
}

export const toTreeOptions = (nodes: TreeNode[]): FieldOption<number>[] =>
  nodes.map(({ id, label, disabled, children }) => ({
    label,
    value: id,
    disabled,
    ...(children?.length ? { children: toTreeOptions(children) } : {})
  }))

/**
 * 加上每个节点的所有上级。父子联动时后端返回的已选节点不含上级，原样保存会丢掉上级菜单，
 * 整个目录就从侧栏消失了。
 */
export function withAncestors(keys: number[], nodes: TreeNode[]): number[] {
  const selected = new Set(keys)
  const visit = (node: TreeNode): boolean => {
    const below = (node.children ?? []).map(visit).some(Boolean)
    if (below) selected.add(node.id)
    return selected.has(node.id)
  }
  nodes.forEach(visit)
  return [...selected]
}

/** 已选节点里最下层的那些；其余的已选节点都是它们的上级。 */
export function lowestKeys(keys: number[], nodes: TreeNode[]): number[] {
  const selected = new Set(keys)
  const lowest: number[] = []
  const visit = (node: TreeNode): boolean => {
    const below = (node.children ?? []).map(visit).some(Boolean)
    if (selected.has(node.id) && !below) lowest.push(node.id)
    return below || selected.has(node.id)
  }
  nodes.forEach(visit)
  return lowest
}
