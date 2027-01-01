<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElMessage } from 'element-plus'
import type { FieldOption, FieldSchema, Recordable } from '@hotshoe/shared'
import {
  HsButton,
  HsField,
  HsModalForm,
  HsProTable,
  HsQueryForm,
  HsTableToolbar,
  useForm,
  useHotshoe,
  useTable,
  useTableSettings,
  type CrudPermissions
} from '@hotshoe/vue'
import { listToTree } from '@hotshoe/utils'
import { masked } from '@/utils/masked'

/**
 * 树形数据的增删改查，用于菜单和部门。`HsCrudPage` 不能关闭分页、展开全部行，也不能在某一行下
 * 新增，所以用表格、表单和弹窗自己组合。上级字段固定为 `parentId`，顶层的上级是 0。
 */
const props = defineProps<{
  schema: FieldSchema<any>[]
  api: {
    /** 平铺的全部记录。 */
    list: (params: Recordable) => Promise<Recordable[]>
    detail: (id: number) => Promise<Recordable>
    create: (payload: Recordable) => Promise<unknown>
    update: (payload: Recordable) => Promise<unknown>
    remove: (id: number) => Promise<unknown>
  }
  entity: string
  idKey: string
  nameKey: string
  permissions: CrudPermissions
  /** 顶层在“上级”里的名称；不传则必须选一个上级。 */
  rootLabel?: string
  /** 能不能有下级，默认都能。 */
  isParent?: (row: Recordable) => boolean
  defaultExpandAll?: boolean
  storageKey?: string
}>()

const kit = useHotshoe()
const query = useForm({ schema: props.schema, view: 'query' })
const editor = useForm({ schema: props.schema })
const settings = useTableSettings(props.schema, { storageKey: props.storageKey })
const table = useTable<Recordable>({
  request: async (params) =>
    listToTree(await props.api.list(params), { idKey: props.idKey, parentKey: 'parentId' }),
  params: () => query.getPayload({ omitEmpty: true })
})

const can = computed(() => ({
  create: kit.can(props.permissions.create ?? []),
  update: kit.can(props.permissions.update ?? []),
  remove: kit.can(props.permissions.remove ?? [])
}))
const parentable = (row: Recordable) => props.isParent?.(row) ?? true

const expanded = ref(props.defaultExpandAll)
const editing = ref(false)
const creating = ref(true)
const parents = ref<FieldOption[]>([])

/** 可选的上级：不含自己和自己的下级，否则会成环。每次打开都重新取，刚新增的也能选。 */
async function loadParents(self?: number) {
  const rows = (await props.api.list({})).filter(
    (row) => row[props.idKey] !== self && parentable(row)
  )
  const options = (nodes: Recordable[]): FieldOption[] =>
    nodes.map((node) => ({
      label: String(node[props.nameKey]),
      value: Number(node[props.idKey]),
      children: options(node.children as Recordable[])
    }))
  const known = new Set([0, ...rows.map((row) => row[props.idKey])])
  // 去掉自己以后，下级就没有了上级，要连同它们的下级一起去掉。
  const tree = listToTree(rows, { idKey: props.idKey, parentKey: 'parentId' }).filter((row) =>
    known.has(row.parentId)
  )
  return props.rootLabel
    ? [{ label: props.rootLabel, value: 0, children: options(tree) }]
    : options(tree)
}

const open = masked(async (record: { id?: number; parentId?: number }) => {
  try {
    const [options, detail] = await Promise.all([
      loadParents(record.id),
      record.id ? props.api.detail(record.id) : { parentId: record.parentId }
    ])
    parents.value = options
    creating.value = !record.id
    editor.reset(detail)
    editing.value = true
  } catch {
    // 请求层已经提示。
  }
})

async function save(payload: Recordable) {
  await (creating.value ? props.api.create : props.api.update)(payload)
  ElMessage.success(creating.value ? '新增成功' : '修改成功')
  void table.refresh()
}

const removeRow = masked((id: number) => props.api.remove(id))
async function remove(row: Recordable) {
  const content = `确定删除${props.entity}“${row[props.nameKey]}”吗？`
  if (!(await kit.feedback.confirm({ content }))) return
  try {
    await removeRow(Number(row[props.idKey]))
    ElMessage.success('删除成功')
    void table.refresh()
  } catch {
    // 请求层已经提示，例如还有下级。
  }
}
</script>

<template>
  <div class="tree-crud">
    <HsQueryForm
      :form="query"
      :loading="table.loading"
      @search="table.search"
      @reset="table.search"
    />
    <!-- 展开状态只在创建时生效，切换时换一个 key 重新创建。 -->
    <HsProTable
      :key="String(expanded)"
      :table="table"
      :schema="schema"
      :row-key="idKey"
      :columns="settings.columns"
      :size="settings.size"
      :pagination="false"
      :default-expand-all="expanded"
      :actions-width="180"
    >
      <template #toolbar>
        <HsTableToolbar :table="table" :settings="settings">
          <HsButton
            v-if="can.create"
            type="primary"
            @click="open({ parentId: rootLabel ? 0 : undefined })"
          >
            新增
          </HsButton>
          <HsButton @click="expanded = !expanded">{{
            expanded ? '全部折叠' : '全部展开'
          }}</HsButton>
        </HsTableToolbar>
      </template>
      <template v-for="(_, name) in $slots" #[name]="scope" :key="name">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
      <template #actions="{ row }">
        <HsButton
          v-if="can.update"
          variant="text"
          type="primary"
          size="small"
          @click="open({ id: row[idKey] })"
        >
          编辑
        </HsButton>
        <HsButton
          v-if="can.create && parentable(row)"
          variant="text"
          type="primary"
          size="small"
          @click="open({ parentId: row[idKey] })"
        >
          新增下级
        </HsButton>
        <HsButton v-if="can.remove" variant="text" type="danger" size="small" @click="remove(row)">
          删除
        </HsButton>
      </template>
    </HsProTable>

    <HsModalForm
      v-model:open="editing"
      :title="`${creating ? '新增' : '编辑'}${entity}`"
      :form="editor"
      :submit="save"
      :columns="2"
      :width="720"
    >
      <template #field-parentId="{ field, value, setValue }">
        <HsField
          value-type="treeSelect"
          :model-value="value"
          :options="parents"
          :label="field.label"
          :placeholder="field.placeholder"
          :disabled="field.disabled"
          :field-props="{ defaultExpandedKeys: [0] }"
          @update:model-value="setValue"
        />
      </template>
    </HsModalForm>
  </div>
</template>

<style scoped>
.tree-crud {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}
</style>
