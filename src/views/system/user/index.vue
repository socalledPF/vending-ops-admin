<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import {
  HsButton,
  HsCrudPage,
  HsModalForm,
  HsStatusSwitch,
  type CrudApi,
  type CrudPermissions,
  type FormController,
  type TableController
} from '@hotshoe/vue'
import { kit } from '@/hotshoe'
import { useRowActions } from '@/composables/useRowActions'
import { changeUserStatus, userApi } from './api'
import AssignRoles from './AssignRoles.vue'
import DeptTree from './DeptTree.vue'
import ResetPassword from './ResetPassword.vue'
import { userSchema, type User } from './schema'

const permissions: CrudPermissions = {
  create: 'system:user:add',
  export: 'system:user:export',
  import: 'system:user:import'
}

const page = ref<{ query: FormController; table: TableController<User> }>()
const roles = ref<InstanceType<typeof AssignRoles>>()
const password = ref<InstanceType<typeof ResetPassword>>()

// 部门树不在查询表单里，由列表和导出请求带上。
const deptId = ref<number>()
const api: CrudApi<User> = {
  ...userApi,
  list: (params, context) => userApi.list({ ...params, deptId: deptId.value }, context),
  export: (params) => userApi.export({ ...params, deptId: deptId.value }),
  update: undefined,
  remove: undefined
}
watch(deptId, () => page.value?.table.search())
// “重置”连同部门一起清空；同步执行，赶在重置触发的查询之前。
watch(
  () => page.value?.query.generation,
  () => (deptId.value = undefined),
  { flush: 'sync' }
)

const { form, dialog, edit, save, remove } = useRowActions<User>({
  schema: userSchema,
  api: userApi,
  entity: '用户',
  nameOf: (row) => row.userName,
  reload: () => page.value?.table.refresh()
})

const can = computed(() => ({
  edit: kit.can('system:user:edit'),
  remove: kit.can('system:user:remove'),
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
      :selectable="can.remove"
      :actions-width="300"
      :import-options="{ title: '导入用户', updateLabel: '更新已有用户' }"
      storage-key="system-user"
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

    <HsModalForm
      v-model:open="dialog.open"
      title="修改用户"
      :form="form"
      :submit="save"
      :columns="2"
      :width="720"
    />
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
