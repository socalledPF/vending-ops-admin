<script setup lang="ts">
import { computed } from 'vue'
import { defineSchema } from '@hotshoe/core'
import { HsChartPanel, HsMetricCard, HsRankChart, useChartData } from '@hotshoe/charts'
import { defineMetrics, rankTable } from '@hotshoe/charts-core'
import '@hotshoe/charts/style.css'
import { HsButton, HsDescriptions } from '@hotshoe/vue'
import { request } from '@/hotshoe'

interface Cache {
  /** Redis 的 INFO，值都是字符串。 */
  info: Record<string, string>
  dbSize: number
  commandStats: { name: string; value: string }[]
}

const metrics = defineMetrics({
  keys: { label: '键数量', compact: false },
  memory: { label: '已用内存', unit: 'MB', precision: 2, compact: false },
  hitRate: { label: '命中率', format: 'percent' },
  clients: { label: '连接的客户端', compact: false },
  // 缩写时会跟着最大的一条用“万”，几百次就成了“0万次”。
  calls: { label: '执行次数', unit: '次', compact: false }
})

const stats = useChartData({
  request: (_params, { signal }) => request.get<Cache>('/monitor/cache', { signal })
})

const info = computed<Record<string, string>>(() => stats.data?.info ?? {})
const hitRate = computed(() => {
  const hits = Number(info.value.keyspace_hits)
  const total = hits + Number(info.value.keyspace_misses)
  return total ? hits / total : null
})
const commands = computed(() =>
  (stats.data?.commandStats ?? []).map(({ name, value }) => ({ name, value: Number(value) }))
)

const schema = defineSchema<Record<string, string>>([
  { prop: 'redis_version', label: 'Redis 版本' },
  {
    prop: 'redis_mode',
    label: '运行模式',
    detail: { format: (value) => (value === 'standalone' ? '单机' : '集群') }
  },
  { prop: 'tcp_port', label: '端口' },
  { prop: 'uptime_in_days', label: '运行天数' },
  { prop: 'used_memory_peak_human', label: '内存峰值' },
  {
    prop: 'maxmemory_human',
    label: '内存上限',
    detail: { format: (value) => (value === '0B' ? '不限制' : String(value)) }
  },
  {
    prop: 'aof_enabled',
    label: 'AOF 持久化',
    detail: { format: (value) => (value === '1' ? '开启' : '关闭') }
  },
  {
    prop: 'rdb_last_bgsave_status',
    label: '最近一次 RDB 保存',
    detail: { format: (value) => (value === 'ok' ? '成功' : '失败') }
  },
  { prop: 'instantaneous_input_kbps', label: '网络入口（KB/秒）' },
  { prop: 'instantaneous_output_kbps', label: '网络出口（KB/秒）' }
])
</script>

<template>
  <div class="page-stack">
    <div class="cache__bar">
      <HsButton :loading="stats.loading" @click="stats.refresh()">刷新</HsButton>
    </div>
    <div class="cache__cards">
      <HsMetricCard :metric="metrics.keys" :value="stats.data?.dbSize" :loading="stats.loading" />
      <HsMetricCard
        :metric="metrics.memory"
        :value="stats.data && Number(info.used_memory) / 1024 / 1024"
        :loading="stats.loading"
      />
      <HsMetricCard :metric="metrics.hitRate" :value="hitRate" :loading="stats.loading" />
      <HsMetricCard
        :metric="metrics.clients"
        :value="info.connected_clients"
        :loading="stats.loading"
      />
    </div>
    <section class="page-card">
      <h2>基本信息</h2>
      <HsDescriptions v-if="stats.data" :schema="schema" :data="info" :columns="3" />
    </section>
    <HsChartPanel
      title="命令执行次数"
      description="从 Redis 启动时累计，取最多的 10 种"
      :table="rankTable(commands, { nameLabel: '命令', metric: metrics.calls })"
      :loading="stats.loading"
    >
      <HsRankChart
        :data="commands"
        :metric="metrics.calls"
        :loading="stats.loading"
        aria-label="Redis 命令执行次数排行"
      />
    </HsChartPanel>
  </div>
</template>

<style scoped>
.cache__bar {
  display: flex;
  justify-content: flex-end;
}

.cache__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 16px;
}

h2 {
  margin: 0 0 12px;
  font-size: 15px;
}
</style>
