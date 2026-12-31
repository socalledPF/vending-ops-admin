<script setup lang="ts">
import { ref, shallowRef } from 'vue'
import { ElMessage } from 'element-plus'
import type { Recordable } from '@hotshoe/shared'
import { defineSchema } from '@hotshoe/core'
import { HsModalForm, useForm } from '@hotshoe/vue'
import CheckTree from '@/components/CheckTree.vue'
import type { TreeNode } from '@/utils/tree'
import { loadDataScope, saveDataScope } from './api'
import type { Role } from './schema'

const CUSTOM = '2'
const custom = (model: { dataScope: string }) => model.dataScope === CUSTOM
const form = useForm({
  schema: defineSchema<{
    dataScope: string
    deptCheckStrictly: boolean
    deptIds: number[]
  }>([
    {
      prop: 'dataScope',
      label: '数据范围',
      valueType: 'select',
      options: [
        { label: '全部数据', value: '1' },
        { label: '自定义部门', value: CUSTOM },
        { label: '本部门', value: '3' },
        { label: '本部门及以下', value: '4' },
        { label: '仅本人', value: '5' }
      ],
      rules: [{ required: true }]
    },
    {
      prop: 'deptCheckStrictly',
      label: '父子联动',
      valueType: 'switch',
      visible: custom
    },
    {
      prop: 'deptIds',
      label: '部门',
      valueType: 'treeSelect',
      defaultValue: [],
      visible: custom
    }
  ])
})
const visible = ref(false)
const role = shallowRef<Role>()
const depts = shallowRef<TreeNode[]>([])

async function open(row: Role) {
  const loaded = await loadDataScope(row.roleId!).catch(() => undefined)
  if (!loaded) return
  role.value = loaded.role
  depts.value = loaded.depts
  form.reset({
    dataScope: loaded.role.dataScope ?? '1',
    deptCheckStrictly: loaded.role.deptCheckStrictly ?? true,
    deptIds: loaded.deptIds
  })
  visible.value = true
}

async function submit(payload: Recordable) {
  // 隐藏的字段不会提交，而后端要求 deptIds 必须是数组。
  await saveDataScope({ ...role.value, deptIds: [], ...payload })
  ElMessage.success('数据范围已保存')
}

defineExpose({ open })
</script>

<template>
  <HsModalForm
    v-model:open="visible"
    :title="`数据范围：${role?.roleName}`"
    :form="form"
    :submit="submit"
    :width="520"
  >
    <template #field-deptIds="{ model, value, setValue }">
      <CheckTree
        :nodes="depts"
        :linked="model.deptCheckStrictly"
        :model-value="value"
        label="部门"
        @update:model-value="setValue"
      />
    </template>
  </HsModalForm>
</template>
