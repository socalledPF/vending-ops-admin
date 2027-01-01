<script setup lang="ts">
import { ref } from 'vue'
import { ElDialog, ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import type { Recordable } from '@hotshoe/shared'
import { HsButton, HsField, HsProTable, HsQueryForm, useForm, useTable } from '@hotshoe/vue'
import { importTables, loadDbTables, webTypes } from './api'

interface DbTable {
  tableName: string
  tableComment: string
  createTime?: string
}

const emit = defineEmits<{ imported: [] }>()

const schema = defineSchema<DbTable>([
  { prop: 'tableName', label: '表名称', query: true },
  { prop: 'tableComment', label: '表描述', query: true },
  { prop: 'createTime', label: '创建时间', table: { format: 'datetime', width: 180 } }
])
const query = useForm({ schema, view: 'query' })
const table = useTable<DbTable>({
  request: loadDbTables,
  params: () => query.getPayload({ omitEmpty: true }),
  immediate: false
})

const visible = ref(false)
const saving = ref(false)
const webType = ref(webTypes[0]!.value)
const selected = ref<DbTable[]>([])
const select = (rows: Recordable[]) => (selected.value = rows as unknown as DbTable[])

function open() {
  selected.value = []
  query.reset()
  void table.search()
  visible.value = true
}

async function submit() {
  saving.value = true
  try {
    await importTables(
      selected.value.map(({ tableName }) => tableName),
      webType.value
    )
    ElMessage.success('导入成功')
    visible.value = false
    emit('imported')
  } catch {
    // 请求层已经提示。
  } finally {
    saving.value = false
  }
}
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="visible" title="导入表" width="min(860px, 90vw)" destroy-on-close>
    <div class="page-stack">
      <HsQueryForm
        :form="query"
        :columns="3"
        :loading="table.loading"
        @search="table.search"
        @reset="table.search"
      />
      <HsProTable
        :table="table"
        :schema="schema"
        row-key="tableName"
        selection
        @selection-change="select"
      />
    </div>
    <template #footer>
      <div class="import-tables__footer">
        <HsField
          v-model="webType"
          value-type="select"
          label="前端类型"
          :options="webTypes"
          :field-props="{ clearable: false, style: 'width: 300px' }"
        />
        <HsButton @click="visible = false">取消</HsButton>
        <HsButton type="primary" :disabled="!selected.length" :loading="saving" @click="submit">
          导入
        </HsButton>
      </div>
    </template>
  </ElDialog>
</template>

<style scoped>
.import-tables__footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
}

.import-tables__footer :deep(.el-button + .el-button) {
  margin-left: 0;
}
</style>
