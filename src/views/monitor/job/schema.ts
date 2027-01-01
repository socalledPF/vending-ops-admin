import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange } from '@hotshoe/adapter-ruoyi'

export interface Job {
  jobId?: number
  jobName: string
  jobGroup: string
  invokeTarget: string
  cronExpression: string
  misfirePolicy: string
  /** '0' 允许，'1' 禁止。 */
  concurrent: string
  /** '0' 正常，'1' 暂停。新建的任务总是暂停。 */
  status?: string
  nextValidTime?: string
  createTime?: string
}

export const jobSchema = defineSchema<Job>([
  { prop: 'jobName', label: '任务名称', rules: [{ required: true }, { max: 64 }], query: true },
  {
    prop: 'jobGroup',
    label: '任务分组',
    valueType: 'select',
    dict: 'sys_job_group',
    defaultValue: 'DEFAULT',
    rules: [{ required: true }],
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'invokeTarget',
    label: '调用方法',
    placeholder: "例如 ryTask.ryParams('ry')，参数支持字符串、布尔、长整型 2000L、浮点 3.5D、整数",
    rules: [{ required: true }, { max: 500 }],
    table: { minWidth: 220 },
    form: { span: 2 },
    detail: { span: 2 }
  },
  {
    prop: 'cronExpression',
    label: 'cron 表达式',
    rules: [{ required: true }, { max: 255 }],
    table: { width: 150 },
    form: { span: 2 }
  },
  {
    prop: 'misfirePolicy',
    label: '错过执行时',
    valueType: 'select',
    options: [
      { label: '立即补上全部', value: '1' },
      { label: '只补一次', value: '2' },
      { label: '不补', value: '3' }
    ],
    defaultValue: '3',
    table: false
  },
  {
    prop: 'concurrent',
    label: '并发执行',
    valueType: 'radio',
    options: [
      { label: '允许', value: '0' },
      { label: '禁止', value: '1' }
    ],
    defaultValue: '1',
    table: false
  },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_job_status',
    query: true,
    form: false,
    table: { width: 90 }
  },
  { prop: 'nextValidTime', label: '下次执行', form: false, table: false },
  {
    prop: 'createTime',
    label: '创建时间',
    form: false,
    table: false
  }
])

/** 常用的执行周期，Quartz 的格式：秒 分 时 日 月 周。 */
export const cronPresets = [
  { value: '0 0/5 * * * ?', label: '每 5 分钟' },
  { value: '0 0 * * * ?', label: '每小时整点' },
  { value: '0 0 2 * * ?', label: '每天凌晨 2 点' },
  { value: '0 0 9 ? * MON-FRI', label: '工作日上午 9 点' },
  { value: '0 0 1 ? * MON', label: '每周一凌晨 1 点' },
  { value: '0 0 1 1 * ?', label: '每月 1 日凌晨 1 点' }
]

export interface JobLog {
  jobLogId: number
  jobName: string
  jobGroup: string
  invokeTarget: string
  jobMessage?: string
  status: string
  exceptionInfo?: string
  createTime: string
}

export const jobLogSchema = defineSchema<JobLog>([
  { prop: 'jobMessage', label: '日志信息', table: { minWidth: 240 }, detail: { span: 2 } },
  { prop: 'invokeTarget', label: '调用方法', table: { minWidth: 200 }, detail: { span: 2 } },
  {
    prop: 'status',
    label: '执行状态',
    valueType: 'select',
    dict: 'sys_common_status',
    query: true,
    table: { width: 100 }
  },
  {
    prop: 'createTime',
    label: '执行时间',
    table: { format: 'datetime', width: 180 },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  },
  {
    prop: 'exceptionInfo',
    label: '异常信息',
    table: false,
    detail: { span: 2 },
    visible: (row) => Boolean(row.exceptionInfo)
  }
])
