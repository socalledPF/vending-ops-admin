<script setup lang="ts">
import { ElTag } from 'element-plus'
import { HsCrudPage, type CrudPermissions } from '@hotshoe/vue'
import { cabinetApi } from './api'
import { contractState } from './contract'
import { cabinetSchema } from './schema'

const permissions: CrudPermissions = {
  create: 'vending:cabinet:add',
  update: 'vending:cabinet:edit',
  remove: 'vending:cabinet:remove',
  export: 'vending:cabinet:export',
  import: 'vending:cabinet:import'
}
</script>

<template>
  <HsCrudPage
    :schema="cabinetSchema"
    :api="cabinetApi"
    entity="售货柜"
    row-key="cabinetId"
    title-prop="cabinetName"
    :permissions="permissions"
    :import-options="{
      title: '导入售货柜',
      updateLabel: '覆盖已有柜机',
      tooltip: '覆盖时，表格里留空的文字列会清空原来的内容'
    }"
    storage-key="vending-cabinet"
  >
    <template #cell-validUntil="{ row }">
      {{ row.validUntil || '-' }}
      <ElTag
        v-if="contractState(row.validUntil)"
        :type="contractState(row.validUntil)!.type"
        size="small"
      >
        {{ contractState(row.validUntil)!.text }}
      </ElTag>
    </template>
  </HsCrudPage>
</template>
