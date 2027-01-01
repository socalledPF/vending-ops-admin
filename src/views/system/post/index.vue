<script setup lang="ts">
import { defineSchema } from '@hotshoe/core'
import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsCrudPage, type CrudApi } from '@hotshoe/vue'
import { request } from '@/hotshoe'

interface Post {
  postId?: number
  postCode: string
  postName: string
  postSort: number
  status: string
  createTime?: string
  remark?: string
}

const schema = defineSchema<Post>([
  { prop: 'postName', label: '岗位名称', rules: [{ required: true }, { max: 50 }], query: true },
  { prop: 'postCode', label: '岗位编码', rules: [{ required: true }, { max: 64 }], query: true },
  {
    prop: 'postSort',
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
    prop: 'createTime',
    label: '创建时间',
    form: false,
    table: { format: 'datetime', width: 180 }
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

const api = {
  list: (params, { signal }) => request.get('/system/post/list', { params, signal }),
  create: (payload) => request.post('/system/post', payload),
  update: (payload) => request.put('/system/post', payload),
  remove: (rows) => request.delete(`/system/post/${rows.map((row) => row.postId).join(',')}`),
  export: ruoyiExport(request, '/system/post/export', { fileName: '岗位.xlsx' })
} satisfies CrudApi<Post>
</script>

<template>
  <HsCrudPage
    :schema="schema"
    :api="api"
    entity="岗位"
    row-key="postId"
    :permissions="{
      create: 'system:post:add',
      update: 'system:post:edit',
      remove: 'system:post:remove',
      export: 'system:post:export'
    }"
    storage-key="system-post"
  />
</template>
