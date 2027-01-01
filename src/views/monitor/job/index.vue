<script setup lang="ts">
import { ref } from 'vue'
import { ElAutocomplete, ElMessage } from 'element-plus'
import { ruoyiExport } from '@hotshoe/adapter-ruoyi'
import { HsButton, HsCrudPage, HsStatusSwitch, useHotshoe, type CrudApi } from '@hotshoe/vue'
import { kit, request } from '@/hotshoe'
import { masked } from '@/utils/masked'
import JobLogs from './JobLogs.vue'
import { cronPresets, jobSchema, type Job } from './schema'

const PATH = '/monitor/job'
const api = {
  list: (params, { signal }) => request.get(`${PATH}/list`, { params, signal }),
  // 下次执行时间在取详情时重新计算。
  detail: ({ jobId }) => request.get(`${PATH}/${jobId}`),
  create: (payload) => request.post(PATH, payload),
  update: (payload) => request.put(PATH, payload),
  remove: (rows) => request.delete(`${PATH}/${rows.map((row) => row.jobId).join(',')}`),
  export: ruoyiExport(request, `${PATH}/export`, { fileName: '定时任务.xlsx' })
} satisfies CrudApi<Job>

const logs = ref<InstanceType<typeof JobLogs>>()
const canSwitch = kit.can('monitor:job:changeStatus')

const { feedback } = useHotshoe()
const execute = masked(({ jobId, jobGroup }: Job) =>
  request.put(`${PATH}/run`, { jobId, jobGroup })
)
async function runOnce(row: Job) {
  if (!(await feedback.confirm({ content: `确定立即执行一次“${row.jobName}”吗？` }))) return
  try {
    await execute(row)
    ElMessage.success('已开始执行，结果见调度日志')
  } catch {
    // 请求层已经提示。
  }
}
</script>

<template>
  <HsCrudPage
    :schema="jobSchema"
    :api="api"
    entity="任务"
    row-key="jobId"
    :permissions="{
      create: 'monitor:job:add',
      update: 'monitor:job:edit',
      remove: 'monitor:job:remove',
      export: 'monitor:job:export'
    }"
    :actions-width="310"
    storage-key="monitor-job"
  >
    <template #cell-status="{ row, update }">
      <HsStatusSwitch
        :model-value="row.status"
        active-value="0"
        inactive-value="1"
        active-text="启用"
        inactive-text="暂停"
        :label="`${row.jobName} 任务启用`"
        :name="row.jobName"
        entity="任务"
        :disabled="!canSwitch"
        :request="
          (status: unknown) => request.put(`${PATH}/changeStatus`, { jobId: row.jobId, status })
        "
        @change="update({ status: $event })"
      />
    </template>
    <template #field-cronExpression="{ field, value, setValue }">
      <ElAutocomplete
        :model-value="value"
        :fetch-suggestions="() => cronPresets"
        :aria-label="field.label"
        placeholder="秒 分 时 日 月 周，可以从常用周期里选"
        style="width: 100%"
        @update:model-value="setValue"
      >
        <template #default="{ item }">
          <span class="cron-preset"
            ><span>{{ item.label }}</span
            ><code>{{ item.value }}</code></span
          >
        </template>
      </ElAutocomplete>
    </template>
    <template #actions="{ row }">
      <HsButton v-if="canSwitch" variant="text" type="primary" size="small" @click="runOnce(row)">
        执行一次
      </HsButton>
      <HsButton variant="text" type="primary" size="small" @click="logs?.open(row)">
        调度日志
      </HsButton>
    </template>
  </HsCrudPage>

  <JobLogs ref="logs" />
</template>

<style scoped>
.cron-preset {
  display: flex;
  justify-content: space-between;
}
</style>
