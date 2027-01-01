<script setup lang="ts">
import { ref } from 'vue'
import { ElDrawer, ElTag } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsCrudPage, type CrudApi } from '@hotshoe/vue'
import { kit, request } from '@/hotshoe'

interface DictItem {
  dictCode?: number
  dictLabel: string
  dictValue: string
  dictSort: number
  /** 表格里标签的颜色，'default' 为灰色。 */
  listClass?: string
  cssClass?: string
  isDefault?: string
  status: string
  createTime?: string
  remark?: string
}

const schema = defineSchema<DictItem>([
  { prop: 'dictLabel', label: '字典标签', rules: [{ required: true }, { max: 100 }], query: true },
  { prop: 'dictValue', label: '字典键值', rules: [{ required: true }, { max: 100 }] },
  {
    prop: 'dictSort',
    label: '显示顺序',
    valueType: 'number',
    rules: [{ required: true }, { min: 0 }],
    defaultValue: 0,
    table: { width: 100 }
  },
  {
    prop: 'listClass',
    label: '标签颜色',
    valueType: 'select',
    options: [
      { label: '默认（灰）', value: 'default' },
      { label: '主要（蓝）', value: 'primary' },
      { label: '成功（绿）', value: 'success' },
      { label: '信息（浅灰）', value: 'info' },
      { label: '警告（橙）', value: 'warning' },
      { label: '危险（红）', value: 'danger' }
    ],
    defaultValue: 'default',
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
    prop: 'remark',
    label: '备注',
    valueType: 'textarea',
    rules: [{ max: 500 }],
    form: { span: 2 },
    detail: { span: 2 }
  }
])

const visible = ref(false)
const dict = ref({ dictName: '', dictType: '' })

/** 保存后换掉浏览器里存着的选项，其他页面不用刷新就能看到。 */
async function saved<T>(saving: Promise<T>) {
  const result = await saving
  void kit.dict.load(dict.value.dictType, true).catch(() => undefined)
  return result
}

const PATH = '/system/dict/data'
const api = {
  list: (params, { signal }) =>
    request.get(`${PATH}/list`, {
      params: { ...params, dictType: dict.value.dictType },
      signal
    }),
  create: (payload) =>
    saved(request.post(PATH, { isDefault: 'N', ...payload, dictType: dict.value.dictType })),
  update: (payload) => saved(request.put(PATH, payload)),
  remove: (rows) => saved(request.delete(`${PATH}/${rows.map((row) => row.dictCode).join(',')}`)),
  export: (params) =>
    ruoyiExport(request, `${PATH}/export`, { fileName: '字典数据.xlsx' })({
      ...params,
      dictType: dict.value.dictType
    })
} satisfies CrudApi<DictItem>

function open(row: { dictName: string; dictType: string }) {
  dict.value = row
  visible.value = true
}

defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="visible"
    :title="`字典数据：${dict.dictName}（${dict.dictType}）`"
    size="min(1000px, 90vw)"
    destroy-on-close
  >
    <HsCrudPage
      :schema="schema"
      :api="api"
      entity="字典数据"
      row-key="dictCode"
      :permissions="{
        create: 'system:dict:add',
        update: 'system:dict:edit',
        remove: 'system:dict:remove',
        export: 'system:dict:export'
      }"
      :table-tools="false"
    >
      <template #cell-dictLabel="{ row }">
        <ElTag
          v-if="row.listClass && row.listClass !== 'default'"
          :type="row.listClass"
          disable-transitions
        >
          {{ row.dictLabel }}
        </ElTag>
        <template v-else>{{ row.dictLabel }}</template>
      </template>
    </HsCrudPage>
  </ElDrawer>
</template>
