<script setup lang="ts">
import { ref } from 'vue'
import { ElDrawer, ElMessage } from 'element-plus'
import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsButton, HsCrudPage, useHotshoe, type CrudApi, type CrudPageInstance } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import { jobLogSchema, type Job, type JobLog } from './schema'

const visible = ref(false)
const job = ref<Job>()
const page = ref<CrudPageInstance<JobLog>>()

const PATH = '/monitor/jobLog'
/** 日志里没有任务编号，只能按名称和分组找；名称是模糊匹配。 */
const ofJob = () => ({ jobName: job.value?.jobName, jobGroup: job.value?.jobGroup })
const exportLogs = ruoyiExport(request, `${PATH}/export`, { fileName: '调度日志.xlsx' })
const api = {
  list: (params, { signal }) =>
    request.get(`${PATH}/list`, { params: { ...params, ...ofJob() }, signal }),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.jobLogId).join(',')}`),
  export: (params) => exportLogs({ ...params, ...ofJob() })
} satisfies CrudApi<JobLog>

const { feedback } = useHotshoe()
const clean = masked(() => request.delete(`${PATH}/clean`))
async function cleanAll() {
  if (!(await feedback.confirm({ content: '确定清空所有任务的调度日志吗？清空后不能恢复。' })))
    return
  try {
    await clean()
    ElMessage.success('已清空')
    void page.value?.reload()
  } catch {
    // 请求层已经提示。
  }
}

function open(row: Job) {
  job.value = row
  visible.value = true
}
defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="visible"
    :title="`调度日志：${job?.jobName}`"
    size="min(1000px, 90vw)"
    destroy-on-close
  >
    <HsCrudPage
      ref="page"
      :schema="jobLogSchema"
      :api="api"
      entity="调度日志"
      row-key="jobLogId"
      title-prop="jobMessage"
      :permissions="{ remove: 'monitor:job:remove', export: 'monitor:job:export' }"
      :table-tools="false"
    >
      <template #toolbar>
        <HsButton v-permission="'monitor:job:remove'" type="danger" @click="cleanAll">
          清空所有任务的日志
        </HsButton>
      </template>
    </HsCrudPage>
  </ElDrawer>
</template>
