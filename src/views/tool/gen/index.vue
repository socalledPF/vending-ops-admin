<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { ruoyiDateRange } from '@hotshoe/adapter-ruoyi'
import {
  HsButton,
  HsCrudPage,
  useDownload,
  useHotshoe,
  type CrudPageInstance,
  type CrudRowAction
} from '@hotshoe/vue'
import { kit } from '@/hotshoe'
import { masked } from '@/utils/masked'
import { downloadCode, genApi, syncTable, type GenTable } from './api'
import CodePreview from './CodePreview.vue'
import CreateTable from './CreateTable.vue'
import EditTable from './EditTable.vue'
import ImportTables from './ImportTables.vue'

const schema = defineSchema<GenTable>([
  { prop: 'tableName', label: '表名称', query: true, table: { minWidth: 160 } },
  { prop: 'tableComment', label: '表描述', query: true, table: { minWidth: 160 } },
  { prop: 'className', label: '实体类名称', table: { minWidth: 140 } },
  {
    prop: 'createTime',
    label: '导入时间',
    table: { format: 'datetime', width: 180 },
    query: { valueType: 'dateRange' },
    transform: ruoyiDateRange()
  },
  { prop: 'updateTime', label: '修改时间', table: { format: 'datetime', width: 180 } }
])

// 查看就是预览生成的代码。
const rowActions = (_row: GenTable, action: CrudRowAction) => action !== 'view'
const can = {
  edit: kit.can('tool:gen:edit'),
  preview: kit.can('tool:gen:preview'),
  code: kit.can('tool:gen:code'),
  import: kit.can('tool:gen:import'),
  // 后端只允许超级管理员建表。
  create: kit.can({ roles: 'admin' })
}

const page = ref<CrudPageInstance<GenTable>>()
const preview = ref<InstanceType<typeof CodePreview>>()
const edit = ref<InstanceType<typeof EditTable>>()
const importer = ref<InstanceType<typeof ImportTables>>()
const creator = ref<InstanceType<typeof CreateTable>>()
const reload = () => void page.value?.reload()

const code = useDownload((rows: GenTable[]) => downloadCode(rows.map((row) => row.tableName)), {
  fileName: 'ruoyi.zip'
})

const { feedback } = useHotshoe()
const sync = masked(syncTable)
async function syncFrom({ tableName }: GenTable) {
  const content = `确定按数据库里的“${tableName}”更新字段吗？新增的字段会加进来，已删除的会去掉。`
  if (!(await feedback.confirm({ content }))) return
  try {
    await sync(tableName)
    ElMessage.success('同步成功')
    reload()
  } catch {
    // 请求层已经提示。
  }
}
</script>

<template>
  <HsCrudPage
    ref="page"
    :schema="schema"
    :api="genApi"
    entity="表"
    row-key="tableId"
    title-prop="tableName"
    :permissions="{ remove: 'tool:gen:remove' }"
    :row-actions="rowActions"
    selectable
    :actions-width="250"
    storage-key="tool-gen"
  >
    <template #toolbar="{ selected }">
      <HsButton v-if="can.import" type="primary" @click="importer?.open()">导入表</HsButton>
      <HsButton v-if="can.create" @click="creator?.open()">创建表</HsButton>
      <HsButton
        v-if="can.code"
        :disabled="!selected.length"
        :loading="code.loading"
        @click="code.run(selected as unknown as GenTable[])"
      >
        批量下载
      </HsButton>
    </template>
    <template #actions="{ row }">
      <HsButton
        v-if="can.preview"
        variant="text"
        type="primary"
        size="small"
        @click="preview?.open(row)"
      >
        预览
      </HsButton>
      <HsButton v-if="can.edit" variant="text" type="primary" size="small" @click="edit?.open(row)">
        配置
      </HsButton>
      <HsButton v-if="can.edit" variant="text" type="primary" size="small" @click="syncFrom(row)">
        同步
      </HsButton>
      <HsButton v-if="can.code" variant="text" type="primary" size="small" @click="code.run([row])">
        下载
      </HsButton>
    </template>
  </HsCrudPage>

  <CodePreview ref="preview" />
  <EditTable ref="edit" @saved="reload" />
  <ImportTables ref="importer" @imported="reload" />
  <CreateTable ref="creator" @created="reload" />
</template>
