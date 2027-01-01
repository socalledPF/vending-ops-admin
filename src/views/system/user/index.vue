<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  HsButton,
  HsCrudPage,
  HsStatusSwitch,
  type CrudApi,
  type CrudPageInstance,
  type CrudPermissions,
  type CrudRowAction
} from '@hotshoe/vue'
import { kit } from '@/hotshoe'
import { changeUserStatus, userApi } from './api'
import AssignRoles from './AssignRoles.vue'
import DeptTree from './DeptTree.vue'
import ResetPassword from './ResetPassword.vue'
import { userSchema, type User } from './schema'

const permissions: CrudPermissions = {
  create: 'system:user:add',
  update: 'system:user:edit',
  remove: 'system:user:remove',
  export: 'system:user:export',
  import: 'system:user:import'
}

/** 后端不允许修改和删除超级管理员。 */
const rowActions = (row: User, action: CrudRowAction) => action === 'view' || !row.admin

const page = ref<CrudPageInstance<User>>()
const roles = ref<InstanceType<typeof AssignRoles>>()
const password = ref<InstanceType<typeof ResetPassword>>()

// 部门树不在查询表单里，由列表和导出请求带上。
const deptId = ref<number>()
const api: CrudApi<User> = {
  ...userApi,
  list: (params, context) => userApi.list({ ...params, deptId: deptId.value }, context),
  export: (params) => userApi.export({ ...params, deptId: deptId.value })
}
watch(deptId, () => page.value?.table?.search())
// “重置”连同部门一起清空；同步执行，赶在重置触发的查询之前。
watch(
  () => page.value?.query.generation,
  () => (deptId.value = undefined),
  { flush: 'sync' }
)

const can = computed(() => ({
  edit: kit.can('system:user:edit'),
  resetPassword: kit.can('system:user:resetPwd')
}))
</script>

<template>
  <div class="user-page">
    <DeptTree v-model="deptId" />
    <HsCrudPage
      ref="page"
      :schema="userSchema"
      :api="api"
      entity="用户"
      row-key="userId"
      title-prop="userName"
      :permissions="permissions"
      :row-actions="rowActions"
      :actions-width="300"
      :import-options="{ title: '导入用户', updateLabel: '更新已有用户' }"
      storage-key="system-user"
    >
      <template #cell-status="{ row, update }">
        <HsStatusSwitch
          :model-value="row.status"
          active-value="0"
          inactive-value="1"
          :label="`${row.userName} 账号启用`"
          :name="row.userName"
          entity="用户"
          :disabled="row.admin || !can.edit"
          :request="(status: unknown) => changeUserStatus(row.userId, status)"
          @change="update({ status: $event })"
        />
      </template>
      <template #actions="{ row }">
        <template v-if="!row.admin">
          <HsButton
            v-if="can.resetPassword"
            variant="text"
            type="primary"
            size="small"
            @click="password?.open(row)"
          >
            重置密码
          </HsButton>
          <HsButton
            v-if="can.edit"
            variant="text"
            type="primary"
            size="small"
            @click="roles?.open(row)"
          >
            分配角色
          </HsButton>
        </template>
      </template>
    </HsCrudPage>

    <ResetPassword ref="password" />
    <AssignRoles ref="roles" />
  </div>
</template>

<style scoped>
.user-page {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr);
  gap: 16px;
}
</style>
