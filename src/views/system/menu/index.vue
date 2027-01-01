<script setup lang="ts">
import type { Recordable } from '@hotshoe/shared'
import TreeCrud from '@/components/TreeCrud.vue'
import { request } from '@/hotshoe'
import { menuSchema } from './schema'

const PATH = '/system/menu'
const api = {
  list: (params: Recordable) => request.get<Recordable[]>(`${PATH}/list`, { params }),
  detail: (id: number) => request.get<Recordable>(`${PATH}/${id}`),
  create: (payload: Recordable) => request.post(PATH, payload),
  update: (payload: Recordable) => request.put(PATH, payload),
  remove: (id: number) => request.delete(`${PATH}/${id}`)
}
const permissions = {
  create: 'system:menu:add',
  update: 'system:menu:edit',
  remove: 'system:menu:remove'
}
</script>

<template>
  <TreeCrud
    :schema="menuSchema"
    :api="api"
    entity="菜单"
    id-key="menuId"
    name-key="menuName"
    root-label="主类目"
    :is-parent="(row) => row.menuType !== 'F'"
    :permissions="permissions"
    storage-key="system-menu"
  />
</template>
