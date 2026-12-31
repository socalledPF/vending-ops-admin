<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsModalForm, useForm } from '@hotshoe/vue'
import { resetPassword } from './api'
import { passwordRules, type User } from './schema'

const form = useForm({
  schema: defineSchema<{ password: string }>([
    {
      prop: 'password',
      label: '新密码',
      valueType: 'password',
      rules: passwordRules
    }
  ])
})
const visible = ref(false)
const user = ref<User>()

function open(row: User) {
  user.value = row
  form.reset()
  visible.value = true
}

async function submit() {
  await resetPassword(user.value!.userId!, form.model.password)
  ElMessage.success('密码已重置')
}

defineExpose({ open })
</script>

<template>
  <HsModalForm
    v-model:open="visible"
    :title="`重置密码：${user?.userName}`"
    :form="form"
    :submit="submit"
    :width="440"
  />
</template>
