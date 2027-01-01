import type { FieldOption } from '@hotshoe/shared'
import type { CrudApi } from '@hotshoe/vue'
import { ruoyiExport, ruoyiImport, ruoyiImportTemplate } from '@hotshoe/adapter-ruoyi'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import { toTreeOptions, type TreeNode } from '@/utils/tree'
import type { User } from './schema'

interface Role {
  roleId: number
  roleName: string
  status: string
  /** authRole 接口：用户已经拥有。 */
  flag: boolean
}

interface Post {
  postId: number
  postName: string
  status: string
}

/**
 * 用户详情把 postIds、roleIds 放在 data 之外，而请求库只返回 data。把整个响应放进 data，
 * 就能原样拿到。
 */
const wholeResponse = {
  transformResponse: (body: string, _headers: unknown, status?: number) => {
    // 网关的错误页不是 JSON，交给请求库按状态码提示。
    if (status !== 200) return body
    const response = JSON.parse(body)
    return { code: response.code, msg: response.msg, data: response }
  }
}

export const userApi = {
  list: (params, { signal }) => request.get('/system/user/list', { params, signal }),
  // 保存时后端会先清空用户的角色和岗位再写入，所以编辑必须带上现有的。
  detail: masked(async ({ userId }) => {
    const { data, postIds, roleIds } = await request.get<{
      data: User
      postIds: number[]
      roleIds: number[]
    }>(`/system/user/${userId}`, wholeResponse)
    return { ...data, postIds, roleIds }
  }),
  create: (payload) => request.post('/system/user', payload),
  update: (payload) => request.put('/system/user', payload),
  remove: masked((rows) =>
    request.delete(`/system/user/${rows.map((row) => row.userId).join(',')}`)
  ),
  export: ruoyiExport(request, '/system/user/export', {
    fileName: '用户.xlsx'
  }),
  import: ruoyiImport(request, '/system/user/importData'),
  importTemplate: ruoyiImportTemplate(request, '/system/user/importTemplate', '用户导入模板.xlsx')
} satisfies CrudApi<User>

export const changeUserStatus = (userId: number, status: unknown) =>
  request.put('/system/user/changeStatus', { userId, status })

export const resetPassword = (userId: number, password: string) =>
  request.put('/system/user/resetPwd', { userId, password })

export const loadUserRoles = masked((userId: number) =>
  request.get<{ roles: Role[] }>(`/system/user/authRole/${userId}`).then(({ roles }) => roles)
)

export const saveUserRoles = (userId: number, roleIds: number[]) =>
  request.put('/system/user/authRole', undefined, {
    params: { userId, roleIds: roleIds.join(',') }
  })

export const loadDeptTree = () => request.get<TreeNode[]>('/system/user/deptTree')
export const loadDeptOptions = () => loadDeptTree().then(toTreeOptions)

export const toRoleOption = ({ roleId, roleName, status }: Role): FieldOption<number> => ({
  label: roleName,
  value: roleId,
  disabled: status === '1'
})

// 角色和岗位来自同一个接口，两个字段同时加载时只请求一次。
let choices: Promise<{ roles: Role[]; posts: Post[] }> | undefined
const loadChoices = () =>
  (choices ??= request
    .get<{ roles: Role[]; posts: Post[] }>('/system/user/')
    .finally(() => (choices = undefined)))
export const loadRoleOptions = () => loadChoices().then(({ roles }) => roles.map(toRoleOption))
export const loadPostOptions = () =>
  loadChoices().then(({ posts }) =>
    posts.map(({ postId, postName, status }): FieldOption<number> => ({
      label: postName,
      value: postId,
      disabled: status === '1'
    }))
  )
