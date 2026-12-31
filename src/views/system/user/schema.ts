import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange } from '@hotshoe/adapter-ruoyi'
import { loadDeptOptions, loadPostOptions, loadRoleOptions } from './api'

export interface User {
  userId?: number
  userName: string
  nickName: string
  /** 只在新增时提交，之后用“重置密码”修改。 */
  password?: string
  deptId?: number
  dept?: { deptName?: string }
  phonenumber?: string
  email?: string
  sex?: string
  status: string
  postIds?: number[]
  roleIds?: number[]
  createTime?: string
  remark?: string
  /** 超级管理员，后端不允许修改和删除。 */
  admin?: boolean
}

/** 后端 UserConstants 的密码长度。 */
export const passwordRules = [{ required: true }, { min: 5 }, { max: 20 }]

export const userSchema = defineSchema<User>([
  {
    prop: 'userName',
    label: '用户账号',
    rules: [{ required: true }, { min: 2 }, { max: 20 }],
    // 后端不会更新账号，编辑时只展示。
    disabled: (model) => Boolean(model.userId),
    query: true
  },
  {
    prop: 'nickName',
    label: '用户昵称',
    rules: [{ required: true }, { max: 30 }]
  },
  {
    prop: 'password',
    label: '用户密码',
    valueType: 'password',
    rules: passwordRules,
    table: false,
    detail: false,
    visible: (model) => !model.userId
  },
  {
    prop: 'deptId',
    label: '归属部门',
    valueType: 'treeSelect',
    options: loadDeptOptions,
    fieldProps: { defaultExpandAll: true },
    table: { format: (_value, row) => row.dept?.deptName ?? '' }
  },
  {
    prop: 'phonenumber',
    label: '手机号码',
    rules: [{ format: 'mobile' }],
    query: true
  },
  {
    prop: 'email',
    label: '邮箱',
    rules: [{ format: 'email' }, { max: 50 }],
    table: false
  },
  {
    prop: 'sex',
    label: '性别',
    valueType: 'select',
    dict: 'sys_user_sex',
    table: false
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
    prop: 'postIds',
    label: '岗位',
    valueType: 'multiSelect',
    options: loadPostOptions,
    defaultValue: [],
    table: false
  },
  {
    prop: 'roleIds',
    label: '角色',
    valueType: 'multiSelect',
    options: loadRoleOptions,
    defaultValue: [],
    table: false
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
