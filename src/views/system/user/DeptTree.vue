<script setup lang="ts">
import { onMounted, ref, shallowRef, watch } from 'vue'
import { ElInput, ElTree, type TreeInstance } from 'element-plus'
import type { TreeNode } from '@/utils/tree'
import { loadDeptTree } from './api'

/** 选中的部门；再点一次取消。 */
const deptId = defineModel<number>()

const tree = ref<TreeInstance>()
const nodes = shallowRef<TreeNode[]>([])
const keyword = ref('')

onMounted(async () => {
  nodes.value = await loadDeptTree().catch(() => [])
})
watch(keyword, (value) => tree.value?.filter(value))
watch(deptId, (value) => tree.value?.setCurrentKey(value))

const matches = (value: string, node: { label?: string }) => Boolean(node.label?.includes(value))
</script>

<template>
  <aside class="page-card" aria-label="部门">
    <ElInput v-model="keyword" placeholder="搜索部门" aria-label="搜索部门" clearable />
    <ElTree
      ref="tree"
      class="dept-tree"
      :data="nodes"
      node-key="id"
      highlight-current
      default-expand-all
      :expand-on-click-node="false"
      :filter-node-method="matches as never"
      empty-text="暂无部门"
      @node-click="deptId = $event.id === deptId ? undefined : $event.id"
    />
  </aside>
</template>

<style scoped>
.dept-tree {
  margin-top: 12px;
}
</style>
