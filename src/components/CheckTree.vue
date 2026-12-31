<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { ElButton, ElTree, type TreeInstance } from 'element-plus'
import { lowestKeys, withAncestors, type TreeNode } from '@/utils/tree'

const props = defineProps<{
  nodes: TreeNode[]
  /** 父子联动：勾选上级时连带下级。 */
  linked: boolean
  label: string
}>()
/** 要保存的全部节点；联动时包含半选的上级。 */
const keys = defineModel<number[]>({ required: true })

const tree = ref<TreeInstance>()
const expanded = ref(false)

const read = () =>
  [...tree.value!.getCheckedKeys(), ...tree.value!.getHalfCheckedKeys()] as number[]
const same = (a: number[], b: number[]) =>
  a.length === b.length && a.every((key) => b.includes(key))

/** 把保存的节点画到树上。联动时只勾最下层，上级的勾选和半选由树推出。 */
async function show() {
  await nextTick()
  if (!tree.value || same(read(), keys.value)) return
  tree.value.setCheckedKeys(props.linked ? [] : keys.value)
  if (!props.linked) return
  // 不连带下级：只授权了页面、没有授权任何按钮的菜单要保持原样。
  for (const key of lowestKeys(keys.value, props.nodes)) tree.value.setChecked(key, true, false)
}
watch([keys, () => props.nodes], show, { immediate: true })
watch(
  () => props.linked,
  // 改为联动后，单独勾选的下级需要补上它们的上级。
  (linked) => linked && (keys.value = withAncestors(keys.value, props.nodes))
)

function toggleExpanded() {
  expanded.value = !expanded.value
  for (const node of Object.values(tree.value!.store.nodesMap)) node.expanded = expanded.value
}

function toggleAll() {
  const all = (nodes: TreeNode[]): number[] =>
    nodes.flatMap((node) => [node.id, ...all(node.children ?? [])])
  const every = all(props.nodes)
  keys.value = keys.value.length === every.length ? [] : every
}
</script>

<template>
  <div class="check-tree">
    <div>
      <ElButton link type="primary" @click="toggleExpanded">
        {{ expanded ? '全部折叠' : '全部展开' }}
      </ElButton>
      <ElButton link type="primary" @click="toggleAll">全选 / 全不选</ElButton>
    </div>
    <ElTree
      ref="tree"
      class="check-tree__nodes"
      :data="nodes"
      node-key="id"
      show-checkbox
      :check-strictly="!linked"
      :aria-label="label"
      empty-text="暂无数据"
      @check="keys = read()"
    />
  </div>
</template>

<style scoped>
.check-tree {
  width: 100%;
}

.check-tree__nodes {
  max-height: 280px;
  overflow: auto;
  border: 1px solid var(--el-border-color);
  border-radius: 4px;
}
</style>
