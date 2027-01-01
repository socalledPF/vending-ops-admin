<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange, ruoyiExport } from '@hotshoe/adapter-ruoyi'
import {
  HsButton,
  HsCrudPage,
  useHotshoe,
  type CrudApi,
  type CrudPageInstance,
  type CrudRowAction
} from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'

interface LoginLog {
  infoId: number
  userName: string
  ipaddr: string
  loginLocation?: string
  browser?: string
  os?: string
  status: string
  msg?: string
  loginTime: string
}

const schema = defineSchema<LoginLog>([
  { prop: 'userName', label: '用户账号', query: true, table: { sortable: true } },
  { prop: 'ipaddr', label: '登录地址', query: true, table: { width: 140 } },
  { prop: 'loginLocation', label: '登录地点', table: { minWidth: 100 } },
  { prop: 'browser', label: '浏览器' },
  { prop: 'os', label: '操作系统' },
  {
    prop: 'status',
    label: '登录状态',
    valueType: 'select',
    dict: 'sys_common_status',
    query: true,
    table: { width: 90 }
  },
  { prop: 'msg', label: '提示消息', table: { minWidth: 130 } },
  {
    prop: 'loginTime',
    label: '登录时间',
    table: { format: 'datetime', width: 180, sortable: true },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  }
])

const PATH = '/monitor/logininfor'
const api = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.infoId).join(',')}`),
  export: ruoyiExport(request, `${PATH}/export`, { fileName: '登录日志.xlsx' })
} satisfies CrudApi<LoginLog>

// 表格已经列出了全部字段，不需要查看。
const rowActions = (_row: LoginLog, action: CrudRowAction) => action !== 'view'

const { feedback } = useHotshoe()
const page = ref<CrudPageInstance<LoginLog>>()

/** 确认后执行，成功时提示；失败由请求层提示。 */
async function run(content: string, done: string, act: () => Promise<unknown>) {
  if (!(await feedback.confirm({ content }))) return
  try {
    await masked(act)()
    ElMessage.success(done)
    void page.value?.reload()
  } catch {
    // 请求层已经提示。
  }
}
const cleanAll = () =>
  run('确定清空全部登录日志吗？清空后不能恢复。', '已清空', () => request.delete(`${PATH}/clean`))
const unlock = ({ userName }: LoginLog) =>
  run(`确定解除账号“${userName}”的登录锁定吗？`, '已解锁', () =>
    request.get(`${PATH}/unlock/${encodeURIComponent(userName)}`)
  )
</script>

<template>
  <HsCrudPage
    ref="page"
    :schema="schema"
    :api="api"
    entity="登录日志"
    row-key="infoId"
    title-prop="userName"
    :permissions="{ remove: 'monitor:logininfor:remove', export: 'monitor:logininfor:export' }"
    :row-actions="rowActions"
    :actions-width="130"
    :default-sort="{ prop: 'loginTime', order: 'desc' }"
    storage-key="monitor-logininfor"
  >
    <template #toolbar>
      <HsButton v-permission="'monitor:logininfor:remove'" type="danger" @click="cleanAll">
        清空
      </HsButton>
    </template>
    <template #actions="{ row }">
      <!-- 密码连续输错会锁定账号，只有失败的记录需要解锁。 -->
      <HsButton
        v-if="row.status === '1'"
        v-permission="'monitor:logininfor:unlock'"
        variant="text"
        type="primary"
        size="small"
        @click="unlock(row)"
      >
        解锁账号
      </HsButton>
    </template>
  </HsCrudPage>
</template>
