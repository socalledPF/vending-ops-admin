<script setup lang="ts">
import { ref } from 'vue'
import { ElTabPane, ElTabs } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsButton, HsDescriptions, HsProTable, useTable } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { localPage } from '@/utils/localPage'

// 字段名与 Druid 一致，接口说明见后端的 DruidStatController。
interface Pool {
  Name: string
  DbType: string
  DriverClassName: string
  InitialSize: number
  MinIdle: number
  MaxActive: number
  ActiveCount: number
  ActivePeak: number
  ActivePeakTime?: string
  PoolingCount: number
  PoolingPeak: number
  WaitThreadCount: number
  NotEmptyWaitCount: number
  NotEmptyWaitMillis: number
  LogicConnectCount: number
  LogicConnectErrorCount: number
  PhysicalConnectCount: number
  PhysicalConnectErrorCount: number
  ExecuteCount: number
  ErrorCount: number
  CommitCount: number
  RollbackCount: number
}

interface SqlStat {
  ID: number
  SQL: string
  ExecuteCount: number
  TotalTime: number
  MaxTimespan: number
  ErrorCount: number
  EffectedRowCount: number
  FetchRowCount: number
  ConcurrentMax: number
  LastTime?: string
}

interface UriStat {
  URI: string
  RequestCount: number
  RequestTimeMillis: number
  RequestTimeMillisMax: number
  ConcurrentMax: number
  ErrorCount: number
  JdbcExecuteCount: number
  JdbcExecuteTimeMillis: number
  LastAccessTime?: string
}

const poolSchema = defineSchema<Pool>([
  { prop: 'Name', label: '名称' },
  { prop: 'DbType', label: '数据库类型' },
  { prop: 'DriverClassName', label: '驱动' },
  { prop: 'ActiveCount', label: '正在使用的连接' },
  { prop: 'ActivePeak', label: '使用峰值' },
  { prop: 'ActivePeakTime', label: '峰值时间', detail: { format: 'datetime' } },
  { prop: 'PoolingCount', label: '空闲的连接' },
  { prop: 'PoolingPeak', label: '空闲峰值' },
  { prop: 'MaxActive', label: '最大连接数' },
  { prop: 'InitialSize', label: '初始连接数' },
  { prop: 'MinIdle', label: '最小空闲数' },
  { prop: 'WaitThreadCount', label: '正在等待的线程' },
  { prop: 'NotEmptyWaitCount', label: '累计等待次数' },
  { prop: 'NotEmptyWaitMillis', label: '累计等待毫秒' },
  { prop: 'LogicConnectCount', label: '取用连接次数' },
  { prop: 'LogicConnectErrorCount', label: '取用失败次数' },
  { prop: 'PhysicalConnectCount', label: '新建连接次数' },
  { prop: 'PhysicalConnectErrorCount', label: '新建失败次数' },
  { prop: 'ExecuteCount', label: '执行次数' },
  { prop: 'ErrorCount', label: '错误次数' },
  { prop: 'CommitCount', label: '提交次数' },
  { prop: 'RollbackCount', label: '回滚次数' }
])

const count = { width: 110, sortable: true, align: 'right' } as const
const millis = { ...count, width: 130 }

const sqlSchema = defineSchema<SqlStat>([
  { prop: 'SQL', label: 'SQL', table: { minWidth: 360 } },
  { prop: 'ExecuteCount', label: '执行次数', table: count },
  { prop: 'TotalTime', label: '总毫秒', table: count },
  { prop: 'MaxTimespan', label: '最慢毫秒', table: count },
  { prop: 'FetchRowCount', label: '读取行数', table: count },
  { prop: 'EffectedRowCount', label: '更新行数', table: count },
  { prop: 'ErrorCount', label: '错误次数', table: count },
  { prop: 'ConcurrentMax', label: '最大并发', table: count },
  {
    prop: 'LastTime',
    label: '最近执行',
    table: { format: 'datetime', width: 180, sortable: true }
  }
])

const uriSchema = defineSchema<UriStat>([
  { prop: 'URI', label: '接口', table: { minWidth: 260 } },
  { prop: 'RequestCount', label: '请求次数', table: count },
  { prop: 'RequestTimeMillis', label: '总毫秒', table: count },
  { prop: 'RequestTimeMillisMax', label: '最慢毫秒', table: count },
  { prop: 'ConcurrentMax', label: '最大并发', table: count },
  { prop: 'JdbcExecuteCount', label: 'SQL 次数', table: count },
  { prop: 'JdbcExecuteTimeMillis', label: 'SQL 总毫秒', table: millis },
  { prop: 'ErrorCount', label: '错误次数', table: count },
  {
    prop: 'LastAccessTime',
    label: '最近请求',
    table: { format: 'datetime', width: 180, sortable: true }
  }
])

const stats = <T extends object>(name: string, sort?: string) =>
  useTable<T>({
    request: async (params, { signal }) =>
      localPage(await request.get<T[]>(`/monitor/druid/${name}`, { signal }), params),
    ...(sort && { defaultSort: { prop: sort, order: 'desc' as const } })
  })
const pools = stats<Pool>('datasource')
const sqls = stats<SqlStat>('sql', 'TotalTime')
const uris = stats<UriStat>('uri', 'RequestTimeMillis')

const tab = ref('pool')
const refresh = () => Promise.all([pools.refresh(), sqls.refresh(), uris.refresh()])
</script>

<template>
  <section class="page-card">
    <div class="druid__bar">
      <p class="page-hint">从后端启动时开始统计，重启后清零。</p>
      <HsButton :loading="pools.loading || sqls.loading || uris.loading" @click="refresh">
        刷新
      </HsButton>
    </div>
    <ElTabs v-model="tab">
      <ElTabPane label="连接池" name="pool">
        <HsDescriptions
          v-for="pool in pools.list"
          :key="pool.Name"
          :schema="poolSchema"
          :data="pool"
          :columns="3"
        />
      </ElTabPane>
      <ElTabPane label="SQL" name="sql">
        <HsProTable :table="sqls" :schema="sqlSchema" row-key="ID" />
      </ElTabPane>
      <ElTabPane label="接口" name="uri">
        <HsProTable :table="uris" :schema="uriSchema" row-key="URI" />
      </ElTabPane>
    </ElTabs>
  </section>
</template>

<style scoped>
.druid__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
</style>
