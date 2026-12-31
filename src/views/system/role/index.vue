<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import {
  HsButton,
  HsCrudPage,
  HsModalForm,
  HsStatusSwitch,
  type CrudApi,
  type CrudPermissions,
  type TableController
} from '@hotshoe/vue'
import CheckTree from '@/components/CheckTree.vue'
import { useRowActions } from '@/composables/useRowActions'
import { kit } from '@/hotshoe'
import type { TreeNode } from '@/utils/tree'
import { changeRoleStatus, loadMenuTree, roleApi } from './api'
import AssignUsers from './AssignUsers.vue'
import DataScope from './DataScope.vue'
import { roleSchema, type Role } from './schema'

const permissions: CrudPermissions = {
  create: 'system:role:add',
  export: 'system:role:export'
}
const api: CrudApi<Role> = { ...roleApi, update: undefined, remove: undefined }

const page = ref<{ table: TableController<Role> }>()
const dataScope = ref<InstanceType<typeof DataScope>>()
const users = ref<InstanceType<typeof AssignUsers>>()
const reload = () => page.value?.table.refresh()

const { form, dialog, edit, save, remove } = useRowActions<Role>({
  schema: roleSchema,
  api: roleApi,
  entity: '角色',
  nameOf: (row) => row.roleName,
  reload
})

const can = computed(() => ({
  add: kit.can('system:role:add'),
  edit: kit.can('system:role:edit'),
  remove: kit.can('system:role:remove')
}))

const menus = shallowRef<TreeNode[]>([])
onMounted(async () => {
  if (can.value.add || can.value.edit) menus.value = await loadMenuTree().catch(() => [])
})
</script>

<template>
  <HsCrudPage
    ref="page"
    :schema="roleSchema"
    :api="api"
    entity="角色"
    row-key="roleId"
    title-prop="roleName"
    :permissions="permissions"
    :selectable="can.remove"
    :actions-width="310"
    storage-key="system-role"
  >
    <template #toolbar="{ selected }">
      <HsButton
        v-if="can.remove"
        type="danger"
        :disabled="!selected.length"
        @click="remove(selected)"
      >
        批量删除
      </HsButton>
    </template>
    <template #cell-status="{ row, update }">
      <HsStatusSwitch
        :model-value="row.status"
        active-value="0"
        inactive-value="1"
        :label="`${row.roleName} 角色启用`"
        :name="row.roleName"
        entity="角色"
        :disabled="row.admin || !can.edit"
        :request="(status: unknown) => changeRoleStatus(row, status)"
        @change="update({ status: $event })"
      />
    </template>
    <template #actions="{ row }">
      <template v-if="!row.admin">
        <HsButton v-if="can.edit" variant="text" type="primary" size="small" @click="edit(row)">
          修改
        </HsButton>
        <HsButton
          v-if="can.remove"
          variant="text"
          type="danger"
          size="small"
          @click="remove([row])"
        >
          删除
        </HsButton>
        <HsButton
          v-if="can.edit"
          variant="text"
          type="primary"
          size="small"
          @click="dataScope?.open(row)"
        >
          数据范围
        </HsButton>
        <HsButton
          v-if="can.edit"
          variant="text"
          type="primary"
          size="small"
          @click="users?.open(row)"
        >
          分配用户
        </HsButton>
      </template>
    </template>
    <template #field-menuIds="{ model, value, setValue }">
      <CheckTree
        :nodes="menus"
        :linked="model.menuCheckStrictly"
        :model-value="value"
        label="菜单权限"
        @update:model-value="setValue"
      />
    </template>
  </HsCrudPage>

  <HsModalForm
    v-model:open="dialog.open"
    title="修改角色"
    :form="form"
    :submit="save"
    :columns="2"
    :width="720"
  >
    <template #field-menuIds="{ model, value, setValue }">
      <CheckTree
        :nodes="menus"
        :linked="model.menuCheckStrictly"
        :model-value="value"
        label="菜单权限"
        @update:model-value="setValue"
      />
    </template>
  </HsModalForm>
  <DataScope ref="dataScope" />
  <AssignUsers ref="users" />
</template>
