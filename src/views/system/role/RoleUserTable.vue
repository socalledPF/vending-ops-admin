<script setup lang="ts">
import type { Recordable } from '@hotshoe/shared'
import { defineSchema } from '@hotshoe/core'
import { HsProTable, HsQueryForm, useForm, useTable } from '@hotshoe/vue'
import { loadRoleUsers } from './api'

export interface RoleUser {
  userId: number
  userName: string
  nickName: string
  phonenumber?: string
  status: string
}

const props = defineProps<{
  roleId: number
  scope: 'allocated' | 'unallocated'
}>()
const selected = defineModel<RoleUser[]>('selected', { default: () => [] })

const schema = defineSchema<RoleUser>([
  { prop: 'userName', label: '用户账号', query: true },
  { prop: 'nickName', label: '用户昵称' },
  { prop: 'phonenumber', label: '手机号码', query: true },
  {
    prop: 'status',
    label: '状态',
    valueType: 'select',
    dict: 'sys_normal_disable'
  }
])
const query = useForm({ schema, view: 'query' })
const table = useTable<RoleUser>({
  request: (params, context) =>
    loadRoleUsers(props.scope, { ...params, roleId: props.roleId }, context),
  params: () => query.getPayload({ omitEmpty: true })
})

const select = (rows: Recordable[]) => (selected.value = rows as unknown as RoleUser[])

defineExpose({ refresh: () => table.refresh() })
</script>

<template>
  <div class="role-users">
    <HsQueryForm
      :form="query"
      :columns="3"
      :loading="table.loading"
      @search="table.search"
      @reset="table.search"
    />
    <HsProTable
      :table="table"
      :schema="schema"
      row-key="userId"
      selection
      :actions-width="110"
      @selection-change="select"
    >
      <template v-for="(_, name) in $slots" #[name]="scope" :key="name">
        <slot :name="name" v-bind="scope ?? {}" />
      </template>
    </HsProTable>
  </div>
</template>

<style scoped>
.role-users {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}
</style>
