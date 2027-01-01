<script setup lang="ts">
import { ref } from 'vue'
import { ElProgress } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsButton, HsDescriptions, HsProTable, useTable } from '@hotshoe/vue'
import { request } from '@/hotshoe'

interface Disk {
  dirName: string
  sysTypeName: string
  typeName: string
  total: string
  used: string
  free: string
  usage: number
}

interface Server {
  cpu: { cpuNum: number; used: number; sys: number; wait: number; free: number }
  mem: { total: number; used: number; free: number; usage: number }
  jvm: {
    total: number
    max: number
    used: number
    free: number
    usage: number
    name: string
    version: string
    startTime: string
    runTime: string
    home: string
    inputArgs: string
  }
  sys: {
    computerName: string
    computerIp: string
    osName: string
    osArch: string
    userDir: string
  }
  sysFiles: Disk[]
}

const percent = (value: unknown) => `${value}%`
const gb = (value: unknown) => `${value} GB`
const mb = (value: unknown) => `${value} MB`

const cpuSchema = defineSchema<Server['cpu']>([
  { prop: 'cpuNum', label: '核心数' },
  { prop: 'used', label: '用户使用', detail: { format: percent } },
  { prop: 'sys', label: '系统使用', detail: { format: percent } },
  { prop: 'free', label: '空闲', detail: { format: percent } }
])
const memSchema = defineSchema<Server['mem']>([
  { prop: 'total', label: '总内存', detail: { format: gb } },
  { prop: 'used', label: '已用', detail: { format: gb } },
  { prop: 'free', label: '剩余', detail: { format: gb } },
  { prop: 'usage', label: '使用率', detail: { format: percent } }
])
const heapSchema = defineSchema<Server['jvm']>([
  { prop: 'max', label: '最大可用', detail: { format: mb } },
  { prop: 'total', label: '已申请', detail: { format: mb } },
  { prop: 'used', label: '已用', detail: { format: mb } },
  { prop: 'usage', label: '使用率', detail: { format: percent } }
])
const sysSchema = defineSchema<Server['sys']>([
  { prop: 'computerName', label: '服务器名称' },
  { prop: 'computerIp', label: '服务器地址' },
  { prop: 'osName', label: '操作系统' },
  { prop: 'osArch', label: '系统架构' },
  { prop: 'userDir', label: '运行目录' }
])
const jvmSchema = defineSchema<Server['jvm']>([
  { prop: 'name', label: '虚拟机' },
  { prop: 'version', label: 'Java 版本' },
  { prop: 'startTime', label: '启动时间' },
  { prop: 'runTime', label: '运行时长' },
  { prop: 'home', label: '安装路径', detail: { span: 2 } },
  { prop: 'inputArgs', label: '启动参数', detail: { span: 2 } }
])
const diskSchema = defineSchema<Disk>([
  { prop: 'dirName', label: '挂载点', table: { minWidth: 180 } },
  { prop: 'sysTypeName', label: '文件系统', table: { width: 110 } },
  { prop: 'typeName', label: '设备', table: { minWidth: 160 } },
  { prop: 'total', label: '总大小', table: { width: 110 } },
  { prop: 'used', label: '已用', table: { width: 110 } },
  { prop: 'free', label: '可用', table: { width: 110 } },
  { prop: 'usage', label: '使用率', table: { width: 180 } }
])

const server = ref<Server>()
const disks = useTable<Disk>({
  request: async (_params, { signal }) => {
    server.value = await request.get<Server>('/monitor/server', { signal })
    return server.value.sysFiles
  }
})

/** 与颜色一起给出文字，不只靠颜色区分。 */
const level = (usage: number) =>
  usage >= 90 ? 'exception' : usage >= 75 ? 'warning' : ('success' as const)
</script>

<template>
  <div class="page-stack">
    <div class="server__bar">
      <p class="page-hint">取一次约需 1 秒，用来采样处理器的使用率。</p>
      <HsButton :loading="disks.loading" @click="disks.refresh">刷新</HsButton>
    </div>
    <template v-if="server">
      <div class="server__cards">
        <section class="page-card">
          <h2>处理器</h2>
          <HsDescriptions :schema="cpuSchema" :data="server.cpu" />
        </section>
        <section class="page-card">
          <h2>内存</h2>
          <HsDescriptions :schema="memSchema" :data="server.mem" />
        </section>
        <section class="page-card">
          <h2>Java 内存</h2>
          <HsDescriptions :schema="heapSchema" :data="server.jvm" />
        </section>
      </div>
      <section class="page-card">
        <h2>服务器</h2>
        <HsDescriptions :schema="sysSchema" :data="server.sys" />
      </section>
      <section class="page-card">
        <h2>Java 虚拟机</h2>
        <HsDescriptions :schema="jvmSchema" :data="server.jvm" />
      </section>
      <section class="page-card">
        <h2>磁盘</h2>
        <HsProTable :table="disks" :schema="diskSchema" row-key="dirName" :pagination="false">
          <template #cell-usage="{ row }">
            <ElProgress
              :percentage="Number(row.usage)"
              :status="level(Number(row.usage))"
              :aria-label="`${row.dirName} 使用率`"
            >
              {{ row.usage }}%
            </ElProgress>
          </template>
        </HsProTable>
      </section>
    </template>
  </div>
</template>

<style scoped>
.server__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.server__cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
  gap: 16px;
}

h2 {
  margin: 0 0 12px;
  font-size: 15px;
}
</style>
