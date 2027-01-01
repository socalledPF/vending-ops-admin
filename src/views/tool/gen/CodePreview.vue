<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElDialog } from 'element-plus'
import CodeView from '@/components/CodeView.vue'
import { masked } from '@/utils/masked'
import { previewTable, type GenTable } from './api'

const visible = ref(false)
const title = ref('')
const files = ref<Record<string, string>>({})

// 键是模板的路径，如 vm/java/domain.java.vm。
const named = computed(() =>
  Object.entries(files.value).map(([path, code]) => ({
    name: path.replace(/^.*\//, '').replace(/\.vm$/, ''),
    code
  }))
)

const open = masked(async (row: GenTable) => {
  try {
    files.value = await previewTable(row.tableId)
    title.value = row.tableName
    visible.value = true
  } catch {
    // 请求层已经提示。
  }
})
defineExpose({ open })
</script>

<template>
  <ElDialog v-model="visible" :title="`预览：${title}`" width="min(1100px, 92vw)" destroy-on-close>
    <CodeView :files="named" />
  </ElDialog>
</template>
