<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsModalForm, useForm } from '@hotshoe/vue'
import { loadRoleOptions, loadUserRoles, saveUserRoles } from './api'
import type { User } from './schema'

const form = useForm({
  schema: defineSchema<{ roleIds: number[] }>([
    {
      prop: 'roleIds',
      label: '角色',
      valueType: 'checkbox',
      options: loadRoleOptions,
      defaultValue: []
    }
  ])
})
const visible = ref(false)
const user = ref<User>()

async function open(row: User) {
  const roles = await loadUserRoles(row.userId!).catch(() => undefined)
  if (!roles) return
  user.value = row
  form.reset({
    roleIds: roles.filter((role) => role.flag).map((role) => role.roleId)
  })
  visible.value = true
}

async function submit() {
  await saveUserRoles(user.value!.userId!, form.model.roleIds)
  ElMessage.success('角色已保存')
}

defineExpose({ open })
</script>

<template>
  <HsModalForm
    v-model:open="visible"
    :title="`分配角色：${user?.userName}`"
    :form="form"
    :submit="submit"
    :width="480"
  />
</template>
