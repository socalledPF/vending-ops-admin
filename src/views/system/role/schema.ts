import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange } from '@hotshoe/adapter-ruoyi'

export interface Role {
  roleId?: number
  roleName: string
  roleKey: string
  roleSort: number
  status: string
  /** 菜单权限父子联动。 */
  menuCheckStrictly: boolean
  /** 部门权限父子联动。 */
  deptCheckStrictly?: boolean
  menuIds: number[]
  dataScope?: string
  createTime?: string
  remark?: string
  /** 超级管理员角色，后端不允许修改和删除。 */
  admin?: boolean
}

export const roleSchema = defineSchema<Role>([
  {
    prop: 'roleId',
    label: '角色编号',
    form: false,
    list: false,
    detail: false,
    table: { width: 90 }
  },
  {
    prop: 'roleName',
    label: '角色名称',
    rules: [{ required: true }, { max: 30 }],
    query: true
  },
  {
    prop: 'roleKey',
    label: '权限字符',
    rules: [{ required: true }, { max: 100 }],
    form: { placeholder: '例如 common' },
    query: true
  },
  {
    prop: 'roleSort',
    label: '显示顺序',
    valueType: 'number',
    rules: [{ required: true }, { min: 0 }],
    defaultValue: 0,
    table: { width: 100 }
  },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_normal_disable',
    defaultValue: '0',
    query: true,
    form: { valueType: 'radio' },
    table: { width: 90 }
  },
  {
    prop: 'menuCheckStrictly',
    label: '父子联动',
    valueType: 'switch',
    defaultValue: true,
    table: false,
    detail: false
  },
  {
    prop: 'menuIds',
    label: '菜单权限',
    valueType: 'treeSelect',
    defaultValue: [],
    table: false,
    detail: false,
    form: { span: 2 }
  },
  {
    prop: 'createTime',
    label: '创建时间',
    form: false,
    table: { format: 'datetime', width: 180 },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  },
  {
    prop: 'remark',
    label: '备注',
    valueType: 'textarea',
    rules: [{ max: 500 }],
    table: false,
    form: { span: 2 },
    detail: { span: 2 }
  }
])
