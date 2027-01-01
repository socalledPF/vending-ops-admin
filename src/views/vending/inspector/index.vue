<script setup lang="ts">
import { ElImage } from 'element-plus'
import { HsCrudPage, type CrudPermissions } from '@hotshoe/vue'
import { files } from '@/utils/file'
import { inspectorApi } from './api'
import { inspectorSchema } from './schema'

const permissions: CrudPermissions = {
  create: 'vending:inspector:add',
  update: 'vending:inspector:edit',
  remove: 'vending:inspector:remove',
  export: 'vending:inspector:export',
  import: 'vending:inspector:import'
}
</script>

<template>
  <HsCrudPage
    :schema="inspectorSchema"
    :api="inspectorApi"
    entity="巡检员"
    row-key="inspectorId"
    title-prop="inspectorName"
    :permissions="permissions"
    :import-options="{
      title: '导入巡检员',
      updateLabel: '覆盖已有人员',
      tooltip: '覆盖时，表格里留空的文字列会清空原来的内容'
    }"
    storage-key="vending-inspector"
  >
    <template #cell-photoImage="{ row }">
      <ElImage
        v-if="row.photoImage"
        class="inspector-photo"
        :src="files.url(row.photoImage)"
        :preview-src-list="[files.url(row.photoImage)]"
        :alt="`${row.inspectorName} 的照片，点击放大`"
        fit="cover"
        preview-teleported
      />
      <template v-else>-</template>
    </template>
  </HsCrudPage>
</template>

<style scoped>
.inspector-photo {
  display: block;
  width: 32px;
  height: 32px;
  border-radius: 4px;
}
</style>
