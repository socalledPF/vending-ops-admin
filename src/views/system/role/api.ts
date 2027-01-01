import type { Recordable } from '@hotshoe/shared'
import type { CrudApi, TableRequestContext } from '@hotshoe/vue'
import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import { withAncestors, type TreeNode } from '@/utils/tree'
import type { Role } from './schema'

export const roleApi = {
  list: (params, { signal }) => request.get('/system/role/list', { params, signal }),
  detail: masked(async ({ roleId }) => {
    const [role, tree] = await Promise.all([
      request.get<Role>(`/system/role/${roleId}`),
      request.get<{ checkedKeys: number[]; menus: TreeNode[] }>(
        `/system/menu/roleMenuTreeselect/${roleId}`
      )
    ])
    const { checkedKeys, menus } = tree
    const menuIds = role.menuCheckStrictly ? withAncestors(checkedKeys, menus) : checkedKeys
    return { ...role, menuIds }
  }),
  // deptCheckStrictly 在后端是基本类型，不传会存成 false。
  create: (payload) => request.post('/system/role', { deptCheckStrictly: true, ...payload }),
  update: (payload) => request.put('/system/role', payload),
  remove: masked((rows) =>
    request.delete(`/system/role/${rows.map((row) => row.roleId).join(',')}`)
  ),
  export: ruoyiExport(request, '/system/role/export', {
    fileName: '角色.xlsx'
  })
} satisfies CrudApi<Role>

/** 两个联动标记不传会被后端存成 false，所以启停用时也要带上。 */
export const changeRoleStatus = (role: Role, status: unknown) =>
  request.put('/system/role/changeStatus', {
    roleId: role.roleId,
    status,
    menuCheckStrictly: role.menuCheckStrictly,
    deptCheckStrictly: role.deptCheckStrictly
  })

export const loadMenuTree = () => request.get<TreeNode[]>('/system/menu/treeselect')

/** 数据范围里的自定义部门。 */
export const loadDataScope = masked(async (roleId: number) => {
  const [role, { checkedKeys, depts }] = await Promise.all([
    request.get<Role>(`/system/role/${roleId}`),
    request.get<{ checkedKeys: number[]; depts: TreeNode[] }>(`/system/role/deptTree/${roleId}`)
  ])
  const deptIds = role.deptCheckStrictly ? withAncestors(checkedKeys, depts) : checkedKeys
  return { role, depts, deptIds }
})

export const saveDataScope = (payload: Recordable) => request.put('/system/role/dataScope', payload)

/** 分配用户：已经拥有该角色的用户，或可以添加的用户。 */
export const loadRoleUsers = (
  scope: 'allocated' | 'unallocated',
  params: Recordable,
  { signal }: TableRequestContext
) => request.get(`/system/role/authUser/${scope}List`, { params, signal })

const usersOf = (roleId: number, userIds: number[]) => ({
  params: { roleId, userIds: userIds.join(',') }
})
export const addRoleUsers = (roleId: number, userIds: number[]) =>
  request.put('/system/role/authUser/selectAll', undefined, usersOf(roleId, userIds))
export const removeRoleUsers = masked((roleId: number, userIds: number[]) =>
  request.put('/system/role/authUser/cancelAll', undefined, usersOf(roleId, userIds))
)
