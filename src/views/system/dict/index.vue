<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange, ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsButton, HsCrudPage, type CrudApi } from '@hotshoe/vue'
import { kit, request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import DictData from './DictData.vue'

export interface DictType {
  dictId?: number
  dictName: string
  dictType: string
  status: string
  createTime?: string
  remark?: string
}

const schema = defineSchema<DictType>([
  { prop: 'dictName', label: '字典名称', rules: [{ required: true }, { max: 100 }], query: true },
  {
    prop: 'dictType',
    label: '字典类型',
    placeholder: '例如 sys_user_sex',
    rules: [
      { required: true },
      { max: 100 },
      { pattern: /^[a-z][a-z0-9_]*$/, message: '以小写字母开头，只能包含小写字母、数字和下划线' }
    ],
    query: true,
    table: { minWidth: 180 }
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
    table: { format: 'datetime', width: 180 },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  },
  {
    prop: 'remark',
    label: '备注',
    valueType: 'textarea',
    rules: [{ max: 500 }],
    form: { span: 2 },
    detail: { span: 2 }
  }
])

const PATH = '/system/dict/type'
const api = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  create: (payload) => request.post(PATH, payload),
  update: (payload) => request.put(PATH, payload),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.dictId).join(',')}`),
  export: ruoyiExport(request, `${PATH}/export`, { fileName: '字典.xlsx' })
} satisfies CrudApi<DictType>

const data = ref<InstanceType<typeof DictData>>()

const refreshCache = masked(async () => {
  try {
    await request.delete(`${PATH}/refreshCache`)
    // 浏览器里也存着一份；本页用到的要马上取回来。
    kit.dict.clear()
    await kit.dict.load('sys_normal_disable')
    ElMessage.success('缓存已刷新')
  } catch {
    // 请求层已经提示。
  }
})
</script>

<template>
  <HsCrudPage
    :schema="schema"
    :api="api"
    entity="字典"
    row-key="dictId"
    :permissions="{
      create: 'system:dict:add',
      update: 'system:dict:edit',
      remove: 'system:dict:remove',
      export: 'system:dict:export'
    }"
    :actions-width="240"
    storage-key="system-dict"
  >
    <template #toolbar>
      <HsButton v-permission="'system:dict:remove'" @click="refreshCache">刷新缓存</HsButton>
    </template>
    <template #actions="{ row }">
      <HsButton variant="text" type="primary" size="small" @click="data?.open(row)">
        字典数据
      </HsButton>
    </template>
  </HsCrudPage>

  <DictData ref="data" />
</template>
