<script setup lang="ts">
import type { Recordable } from '@hotshoe/shared'
import { defineSchema } from '@hotshoe/core'
import TreeCrud from '@/components/TreeCrud.vue'
import { request } from '@/hotshoe'

interface Dept {
  deptId?: number
  parentId: number
  deptName: string
  orderNum: number
  leader?: string
  phone?: string
  email?: string
  status: string
  createTime?: string
}

const schema = defineSchema<Dept>([
  {
    prop: 'parentId',
    label: '上级部门',
    valueType: 'treeSelect',
    // 顶层部门没有上级，也不能改到别的部门下面。
    visible: (model) => model.parentId !== 0,
    rules: [{ required: true }],
    table: false,
    form: { span: 2 }
  },
  {
    prop: 'deptName',
    label: '部门名称',
    rules: [{ required: true }, { max: 30 }],
    query: true,
    table: { minWidth: 220 }
  },
  {
    prop: 'orderNum',
    label: '显示顺序',
    valueType: 'number',
    rules: [{ required: true }, { min: 0 }],
    defaultValue: 0,
    table: { width: 100 }
  },
  { prop: 'leader', label: '负责人', rules: [{ max: 20 }] },
  { prop: 'phone', label: '联系电话', rules: [{ max: 11 }] },
  { prop: 'email', label: '邮箱', rules: [{ format: 'email' }, { max: 50 }], table: false },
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
    prop: 'createTime',
    label: '创建时间',
    form: false,
    table: { format: 'datetime', width: 180 }
  }
])

const PATH = '/system/dept'
const api = {
  list: (params: Recordable) => request.get<Recordable[]>(`${PATH}/list`, { params }),
  detail: (id: number) => request.get<Recordable>(`${PATH}/${id}`),
  create: (payload: Recordable) => request.post(PATH, payload),
  // 隐藏的字段不会提交，而后端要用上级编号，顶层部门也要带上。
  update: (payload: Recordable) => request.put(PATH, { parentId: 0, ...payload }),
  remove: (id: number) => request.delete(`${PATH}/${id}`)
}
const permissions = {
  create: 'system:dept:add',
  update: 'system:dept:edit',
  remove: 'system:dept:remove'
}
</script>

<template>
  <TreeCrud
    :schema="schema"
    :api="api"
    entity="部门"
    id-key="deptId"
    name-key="deptName"
    default-expand-all
    :permissions="permissions"
    storage-key="system-dept"
  />
</template>
