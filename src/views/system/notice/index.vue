<script setup lang="ts">
import { defineAsyncComponent, ref } from 'vue'
import { ElDialog } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsButton, HsCrudPage, type CrudApi, type CrudRowAction } from '@hotshoe/vue'
import { request } from '@/hotshoe'

const RichText = defineAsyncComponent(() => import('@/components/RichText.vue'))

interface Notice {
  noticeId?: number
  noticeTitle: string
  noticeType: string
  noticeContent?: string
  status: string
  createBy?: string
  createTime?: string
}

const schema = defineSchema<Notice>([
  {
    prop: 'noticeTitle',
    label: '公告标题',
    rules: [{ required: true }, { max: 50 }],
    query: true,
    form: { span: 2 },
    table: { minWidth: 240 }
  },
  {
    prop: 'noticeType',
    label: '公告类型',
    valueType: 'select',
    dict: 'sys_notice_type',
    rules: [{ required: true }],
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_notice_status',
    defaultValue: '0',
    form: { valueType: 'radio' },
    table: { width: 90 }
  },
  { prop: 'noticeContent', label: '公告内容', table: false, form: { span: 2 } },
  { prop: 'createBy', label: '创建人', form: false, query: true, table: { width: 120 } },
  {
    prop: 'createTime',
    label: '创建时间',
    form: false,
    table: { format: 'datetime', width: 180 }
  }
])

const PATH = '/system/notice'
const api = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  create: (payload) => request.post(PATH, payload),
  update: (payload) => request.put(PATH, payload),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.noticeId).join(',')}`)
} satisfies CrudApi<Notice>

// 内置的查看弹窗不能替换字段的显示，只会显示一段 HTML，所以换成自己的。
const rowActions = (_row: Notice, action: CrudRowAction) => action !== 'view'
const visible = ref(false)
const viewed = ref<Notice>()
function view(row: Notice) {
  viewed.value = row
  visible.value = true
}
</script>

<template>
  <HsCrudPage
    :schema="schema"
    :api="api"
    entity="公告"
    row-key="noticeId"
    :permissions="{
      create: 'system:notice:add',
      update: 'system:notice:edit',
      remove: 'system:notice:remove'
    }"
    :row-actions="rowActions"
    storage-key="system-notice"
  >
    <template #field-noticeContent="{ field, value, setValue }">
      <RichText :model-value="value" :label="field.label" @update:model-value="setValue" />
    </template>
    <template #actions="{ row }">
      <HsButton variant="text" type="primary" size="small" @click="view(row)">查看</HsButton>
    </template>
  </HsCrudPage>

  <ElDialog
    v-model="visible"
    :title="viewed?.noticeTitle"
    width="min(720px, 90vw)"
    destroy-on-close
  >
    <p class="page-hint">{{ viewed?.createBy }} 发布于 {{ viewed?.createTime }}</p>
    <RichText :model-value="viewed?.noticeContent" label="公告内容" readonly />
  </ElDialog>
</template>
