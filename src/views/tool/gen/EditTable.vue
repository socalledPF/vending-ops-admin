<script setup lang="ts">
import { ref } from 'vue'
import { ElDrawer } from 'element-plus'
import { masked } from '@/utils/masked'
import { loadTable, type GenDetail, type GenTable } from './api'
import TableForm from './TableForm.vue'

const emit = defineEmits<{ saved: [] }>()
const visible = ref(false)
const detail = ref<GenDetail>()

const open = masked(async ({ tableId }: GenTable) => {
  try {
    detail.value = await loadTable(tableId)
    visible.value = true
  } catch {
    // 请求层已经提示。
  }
})
function saved() {
  visible.value = false
  emit('saved')
}
defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="visible"
    :title="`生成配置：${detail?.info.tableName}`"
    size="min(1400px, 96vw)"
    destroy-on-close
  >
    <TableForm v-if="detail" :detail="detail" @saved="saved" @cancel="visible = false" />
  </ElDrawer>
</template>
