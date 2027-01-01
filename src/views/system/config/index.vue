<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange, ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsButton, HsCrudPage, type CrudApi, type CrudRowAction } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'

interface Config {
  configId?: number
  configName: string
  configKey: string
  configValue: string
  /** 'Y' 系统内置，后端不允许删除。 */
  configType: string
  createTime?: string
  remark?: string
}

const schema = defineSchema<Config>([
  {
    prop: 'configName',
    label: '参数名称',
    rules: [{ required: true }, { max: 100 }],
    query: true,
    table: { minWidth: 200 }
  },
  {
    prop: 'configKey',
    label: '参数键名',
    rules: [{ required: true }, { max: 100 }],
    query: true,
    table: { minWidth: 200 }
  },
  {
    prop: 'configValue',
    label: '参数键值',
    valueType: 'textarea',
    rules: [{ required: true }, { max: 500 }],
    form: { span: 2 },
    detail: { span: 2 }
  },
  {
    prop: 'configType',
    label: '系统内置',
    valueType: 'select',
    dict: 'sys_yes_no',
    defaultValue: 'N',
    query: true,
    form: { valueType: 'radio' },
    table: { width: 100 }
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

const PATH = '/system/config'
const api = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  create: (payload) => request.post(PATH, payload),
  update: (payload) => request.put(PATH, payload),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.configId).join(',')}`),
  export: ruoyiExport(request, `${PATH}/export`, { fileName: '参数.xlsx' })
} satisfies CrudApi<Config>

const rowActions = (row: Config, action: CrudRowAction) =>
  action !== 'remove' || row.configType !== 'Y'

const refreshCache = masked(() =>
  request.delete(`${PATH}/refreshCache`).then(
    () => ElMessage.success('缓存已刷新'),
    () => undefined
  )
)
</script>

<template>
  <HsCrudPage
    :schema="schema"
    :api="api"
    entity="参数"
    row-key="configId"
    :permissions="{
      create: 'system:config:add',
      update: 'system:config:edit',
      remove: 'system:config:remove',
      export: 'system:config:export'
    }"
    :row-actions="rowActions"
    storage-key="system-config"
  >
    <template #toolbar>
      <HsButton v-permission="'system:config:remove'" @click="refreshCache">刷新缓存</HsButton>
    </template>
  </HsCrudPage>
</template>
