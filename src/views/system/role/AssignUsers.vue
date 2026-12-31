<script setup lang="ts">
import { ref } from 'vue'
import { ElDialog, ElDrawer, ElMessage } from 'element-plus'
import { HsButton, useHotshoe } from '@hotshoe/vue'
import { addRoleUsers, removeRoleUsers } from './api'
import RoleUserTable, { type RoleUser } from './RoleUserTable.vue'
import type { Role } from './schema'

const { feedback } = useHotshoe()
const visible = ref(false)
const picking = ref(false)
const saving = ref(false)
const role = ref<Role>()
const table = ref<InstanceType<typeof RoleUserTable>>()
const members = ref<RoleUser[]>([])
const candidates = ref<RoleUser[]>([])

function open(row: Role) {
  role.value = row
  visible.value = true
}

async function add() {
  saving.value = true
  try {
    await addRoleUsers(
      role.value!.roleId!,
      candidates.value.map((user) => user.userId)
    )
    ElMessage.success('已添加用户')
    picking.value = false
    void table.value?.refresh()
  } catch {
    // 请求层已经提示。
  } finally {
    saving.value = false
  }
}

async function remove(users: RoleUser[]) {
  const target = users.length === 1 ? `“${users[0]!.userName}”` : `选中的 ${users.length} 个用户`
  if (!(await feedback.confirm({ content: `确定取消${target}的角色吗？` }))) return
  try {
    await removeRoleUsers(
      role.value!.roleId!,
      users.map((user) => user.userId)
    )
    ElMessage.success('已取消授权')
    void table.value?.refresh()
  } catch {
    // 请求层已经提示。
  }
}

defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="visible"
    :title="`分配用户：${role?.roleName}`"
    size="min(860px, 90vw)"
    destroy-on-close
  >
    <RoleUserTable
      ref="table"
      v-model:selected="members"
      :role-id="role!.roleId!"
      scope="allocated"
    >
      <template #toolbar>
        <HsButton type="primary" @click="picking = true">添加用户</HsButton>
        <HsButton type="danger" :disabled="!members.length" @click="remove(members)">
          批量取消授权
        </HsButton>
      </template>
      <template #actions="{ row }">
        <HsButton variant="text" type="danger" size="small" @click="remove([row])">
          取消授权
        </HsButton>
      </template>
    </RoleUserTable>
  </ElDrawer>

  <ElDialog v-model="picking" title="添加用户" width="min(800px, 90vw)" destroy-on-close>
    <RoleUserTable v-model:selected="candidates" :role-id="role!.roleId!" scope="unallocated" />
    <template #footer>
      <HsButton @click="picking = false">取消</HsButton>
      <HsButton type="primary" :disabled="!candidates.length" :loading="saving" @click="add">
        添加
      </HsButton>
    </template>
  </ElDialog>
</template>
