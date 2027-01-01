<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { defineSchema } from '@hotshoe/core'
import { HsModalForm, useForm } from '@hotshoe/vue'
import { createTables, webTypes } from './api'

const emit = defineEmits<{ created: [] }>()

const form = useForm({
  schema: defineSchema<{ sql: string; tplWebType: string }>([
    {
      prop: 'sql',
      label: '建表语句',
      valueType: 'textarea',
      placeholder: '一条或多条 CREATE TABLE 语句，会在后端的数据库里真正建表',
      rules: [{ required: true }],
      fieldProps: { rows: 12 }
    },
    {
      prop: 'tplWebType',
      label: '前端类型',
      valueType: 'select',
      options: webTypes,
      defaultValue: webTypes[0]!.value,
      rules: [{ required: true }]
    }
  ])
})
const visible = ref(false)

function open() {
  form.reset()
  visible.value = true
}
async function submit() {
  await createTables(form.model.sql, form.model.tplWebType)
  ElMessage.success('已建表并导入')
  emit('created')
}
defineExpose({ open })
</script>

<template>
  <HsModalForm v-model:open="visible" title="创建表" :form="form" :submit="submit" :width="720" />
</template>
