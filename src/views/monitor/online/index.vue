<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsButton, HsProTable, HsQueryForm, useForm, useHotshoe, useTable } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { localPage } from '@/utils/localPage'
import { masked } from '@/utils/masked'

interface Session {
  tokenId: string
  userName: string
  deptName?: string
  ipaddr: string
  loginLocation?: string
  browser?: string
  os?: string
  loginTime: number
}

const schema = defineSchema<Session>([
  { prop: 'userName', label: '用户账号', query: true },
  { prop: 'deptName', label: '所属部门' },
  { prop: 'ipaddr', label: '登录地址', query: true, table: { width: 150 } },
  { prop: 'loginLocation', label: '登录地点' },
  { prop: 'browser', label: '浏览器' },
  { prop: 'os', label: '操作系统' },
  {
    prop: 'loginTime',
    label: '登录时间',
    table: { format: 'datetime', width: 180, sortable: true }
  }
])

const PATH = '/monitor/online'
const query = useForm({ schema, view: 'query' })
const table = useTable<Session>({
  // 会话存在 Redis 里，后端不分页。
  request: async (params, { signal }) => {
    const { rows } = await request.get<{ rows: Session[] }>(`${PATH}/list`, {
      params: query.getPayload({ omitEmpty: true }),
      signal
    })
    return localPage(rows, params)
  },
  defaultSort: { prop: 'loginTime', order: 'desc' }
})

const { feedback } = useHotshoe()
const forceLogout = masked((tokenId: string) => request.delete(`${PATH}/${tokenId}`))
async function kick(row: Session) {
  const content = `确定强制退出“${row.userName}”在 ${row.browser} 上的登录吗？`
  if (!(await feedback.confirm({ content }))) return
  try {
    await forceLogout(row.tokenId)
    ElMessage.success('已强制退出')
    void table.refresh()
  } catch {
    // 请求层已经提示。
  }
}
</script>

<template>
  <div class="page-stack">
    <HsQueryForm
      :form="query"
      :loading="table.loading"
      @search="table.search"
      @reset="table.search"
    />
    <HsProTable :table="table" :schema="schema" row-key="tokenId" :actions-width="110">
      <template #toolbar>
        <HsButton :loading="table.loading" @click="table.refresh">刷新</HsButton>
      </template>
      <template #actions="{ row }">
        <HsButton
          v-permission="'monitor:online:forceLogout'"
          variant="text"
          type="danger"
          size="small"
          @click="kick(row as unknown as Session)"
        >
          强制退出
        </HsButton>
      </template>
    </HsProTable>
  </div>
</template>
