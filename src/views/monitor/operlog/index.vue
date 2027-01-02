<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange, ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsButton, HsCrudPage, useHotshoe, type CrudApi, type CrudPageInstance } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'

interface OperLog {
  operId: number
  title: string
  businessType: string
  requestMethod: string
  operName: string
  deptName?: string
  operIp: string
  operLocation?: string
  operUrl: string
  method: string
  operParam?: string
  jsonResult?: string
  errorMsg?: string
  status: string
  operTime: string
  costTime: number
}

const milliseconds = (value: unknown) => `${value ?? '-'} 毫秒`

const schema = defineSchema<OperLog>([
  { prop: 'title', label: '操作模块', query: true },
  {
    prop: 'businessType',
    label: '操作类型',
    valueType: 'select',
    dict: 'sys_oper_type',
    query: true,
    table: { width: 110 }
  },
  { prop: 'operName', label: '操作人员', query: true, table: { width: 120, sortable: true } },
  { prop: 'deptName', label: '所属部门', table: false },
  { prop: 'operIp', label: '操作地址', query: true, table: { width: 150 } },
  { prop: 'operLocation', label: '操作地点', table: false },
  {
    prop: 'status',
    label: '操作状态',
    valueType: 'select',
    dict: 'sys_common_status',
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'operTime',
    label: '操作时间',
    table: { format: 'datetime', width: 180, sortable: true },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  },
  {
    prop: 'costTime',
    label: '耗时',
    table: { format: milliseconds, width: 120, sortable: true },
    detail: { format: milliseconds }
  },
  { prop: 'requestMethod', label: '请求方式', table: false },
  { prop: 'operUrl', label: '请求地址', table: false },
  { prop: 'method', label: '执行方法', table: false, detail: { span: 2 } },
  { prop: 'operParam', label: '请求参数', table: false, detail: { span: 2 } },
  { prop: 'jsonResult', label: '返回结果', table: false, detail: { span: 2 } },
  {
    prop: 'errorMsg',
    label: '错误信息',
    table: false,
    detail: { span: 2 },
    visible: (row) => Boolean(row.errorMsg)
  }
])

const PATH = '/monitor/operlog'
const api = {
  // 这两个字段后端返回数字，而字典的值都是字符串，不转换就显示不出名称。
  list: async (params, { signal }) => {
    const { rows, total } = await request.get<{ rows: OperLog[]; total: number }>(`${PATH}/list`, {
      params,
      signal
    })
    return {
      rows: rows.map((row) => ({
        ...row,
        businessType: String(row.businessType),
        status: String(row.status)
      })),
      total
    }
  },
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.operId).join(',')}`),
  export: ruoyiExport(request, `${PATH}/export`, { fileName: '操作日志.xlsx' })
} satisfies CrudApi<OperLog>

const { feedback } = useHotshoe()
const page = ref<CrudPageInstance<OperLog>>()
const clean = masked(() => request.delete(`${PATH}/clean`))
async function cleanAll() {
  if (!(await feedback.confirm({ content: '确定清空全部操作日志吗？清空后不能恢复。' }))) return
  try {
    await clean()
    ElMessage.success('已清空')
    void page.value?.reload()
  } catch {
    // 请求层已经提示。
  }
}
</script>

<template>
  <HsCrudPage
    ref="page"
    :schema="schema"
    :api="api"
    entity="操作日志"
    row-key="operId"
    title-prop="title"
    :permissions="{ remove: 'monitor:operlog:remove', export: 'monitor:operlog:export' }"
    :default-sort="{ prop: 'operTime', order: 'desc' }"
    storage-key="monitor-operlog"
  >
    <template #toolbar>
      <HsButton v-permission="'monitor:operlog:remove'" type="danger" @click="cleanAll">
        清空
      </HsButton>
    </template>
  </HsCrudPage>
</template>
