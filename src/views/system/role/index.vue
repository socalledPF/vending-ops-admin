<script setup lang="ts">
import { computed, onMounted, ref, shallowRef } from 'vue'
import {
  HsButton,
  HsCrudPage,
  HsStatusSwitch,
  type CrudPermissions,
  type CrudRowAction
} from '@hotshoe/vue'
import CheckTree from '@/components/CheckTree.vue'
import { kit } from '@/hotshoe'
import type { TreeNode } from '@/utils/tree'
import { changeRoleStatus, loadMenuTree, roleApi } from './api'
import AssignUsers from './AssignUsers.vue'
import DataScope from './DataScope.vue'
import { roleSchema, type Role } from './schema'

const permissions: CrudPermissions = {
  create: 'system:role:add',
  update: 'system:role:edit',
  remove: 'system:role:remove',
  export: 'system:role:export'
}
/** 后端不允许修改和删除超级管理员。 */
const rowActions = (row: Role, action: CrudRowAction) => action === 'view' || !row.admin

const dataScope = ref<InstanceType<typeof DataScope>>()
const users = ref<InstanceType<typeof AssignUsers>>()

const can = computed(() => ({
  add: kit.can('system:role:add'),
  edit: kit.can('system:role:edit')
}))

const menus = shallowRef<TreeNode[]>([])
onMounted(async () => {
  if (can.value.add || can.value.edit) menus.value = await loadMenuTree().catch(() => [])
})
</script>

<template>
  <HsCrudPage
    :schema="roleSchema"
    :api="roleApi"
    entity="角色"
    row-key="roleId"
    title-prop="roleName"
    :permissions="permissions"
    :row-actions="rowActions"
    :actions-width="310"
    storage-key="system-role"
  >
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
      <template v-if="can.edit && !row.admin">
        <HsButton variant="text" type="primary" size="small" @click="dataScope?.open(row)">
          数据范围
        </HsButton>
        <HsButton variant="text" type="primary" size="small" @click="users?.open(row)">
          分配用户
        </HsButton>
      </template>
    </template>
    <template #field-menuIds="{ model, value, setValue }">
      <!-- 新增和编辑共用一个弹窗，换一个角色时不保留上一个的展开状态。 -->
      <CheckTree
        :key="model.roleId"
        :nodes="menus"
        :linked="model.menuCheckStrictly"
        :model-value="value"
        label="菜单权限"
        @update:model-value="setValue"
      />
    </template>
  </HsCrudPage>

  <DataScope ref="dataScope" />
  <AssignUsers ref="users" />
</template>
