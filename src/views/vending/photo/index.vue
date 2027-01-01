<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElCheckbox, ElEmpty, ElPagination, vLoading } from 'element-plus'
import {
  HsButton,
  HsQueryForm,
  HsTableToolbar,
  useDownload,
  useForm,
  useHotshoe,
  useTable
} from '@hotshoe/vue'
import NumberRange from '@/components/NumberRange.vue'
import { exportPhotos, listPhotos } from './api'
import PhotoCard from './PhotoCard.vue'
import PhotoViewer from './PhotoViewer.vue'
import RejectDialog from './RejectDialog.vue'
import { APPROVED, photoSchema, REJECTED, type Photo } from './schema'
import { isPending, useReview } from './useReview'

const kit = useHotshoe()
const canReview = kit.can('vending:photo:review')
const canExport = kit.can('vending:photo:export')

const query = useForm<Photo>({ schema: photoSchema, view: 'query' })
const params = () => query.getPayload({ omitEmpty: true })
const table = useTable<Photo>({ request: listPhotos, params, pageSize: 12 })
const exporter = useDownload(exportPhotos, { successMessage: '导出成功' })
const { saving, viewing, current, index, review, view, step } = useReview(table)
const rejecting = ref<InstanceType<typeof RejectDialog>>()

const selectedIds = ref(new Set<number>())
const pending = computed(() => table.list.filter(isPending))
// 翻页或审核之后，不在眼前的照片不算选中。
const selected = computed(() =>
  pending.value.filter((photo) => selectedIds.value.has(photo.photoId))
)

function select(photos: Photo[], checked: boolean) {
  for (const { photoId } of photos) selectedIds.value[checked ? 'add' : 'delete'](photoId)
}

const approve = (photos: Photo[]) => review(photos, { reviewStatus: APPROVED })
const reject = (photos: Photo[], rejectReason: string) =>
  review(photos, { reviewStatus: REJECTED, rejectReason })

async function approveSelected() {
  const content = `确定通过选中的 ${selected.value.length} 张照片吗？`
  if (await kit.feedback.confirm({ content })) await approve(selected.value)
}
</script>

<template>
  <div class="photo-page">
    <HsQueryForm
      :form="query"
      :loading="table.loading"
      @search="table.search()"
      @reset="table.search()"
    >
      <template #field-fillRateRange="{ value, setValue }">
        <NumberRange label="满陈率" :model-value="value" @update:model-value="setValue" />
      </template>
      <template #field-confidenceRange="{ value, setValue }">
        <NumberRange label="置信度" :model-value="value" @update:model-value="setValue" />
      </template>
    </HsQueryForm>

    <HsTableToolbar :table="table">
      <template v-if="canReview">
        <ElCheckbox
          :model-value="pending.length > 0 && selected.length === pending.length"
          :indeterminate="selected.length > 0 && selected.length < pending.length"
          :disabled="!pending.length"
          @change="select(pending, Boolean($event))"
        >
          全选本页
        </ElCheckbox>
        <HsButton
          type="primary"
          :disabled="!selected.length"
          :loading="saving"
          @click="approveSelected"
        >
          批量通过
        </HsButton>
        <HsButton
          type="danger"
          :disabled="!selected.length || saving"
          @click="rejecting?.open(selected)"
        >
          批量驳回
        </HsButton>
        <span v-if="selected.length" class="photo-page__count">已选 {{ selected.length }} 张</span>
      </template>
      <HsButton v-if="canExport" :loading="exporter.loading" @click="exporter.run(params())">
        导出
      </HsButton>
    </HsTableToolbar>

    <div v-loading="table.loading" class="photo-page__wall">
      <PhotoCard
        v-for="photo in table.list"
        :key="photo.photoId"
        :photo="photo"
        :selectable="canReview && isPending(photo)"
        :selected="selected.includes(photo)"
        @update:selected="select([photo], $event)"
        @view="view(photo)"
      />
      <ElEmpty
        v-if="!table.list.length && !table.loading"
        class="photo-page__empty"
        :description="table.error ? '加载失败' : '没有符合条件的照片'"
      >
        <HsButton v-if="table.error" @click="table.refresh()">重试</HsButton>
      </ElEmpty>
    </div>

    <ElPagination
      class="photo-page__pagination"
      background
      layout="total, prev, pager, next, jumper"
      :total="table.total"
      :current-page="table.pageNum"
      :page-size="table.pageSize"
      @update:current-page="table.setPage($event)"
    />

    <PhotoViewer
      v-model:open="viewing"
      :photo="current"
      :next="table.list[index + 1]"
      :index="index"
      :count="table.list.length"
      :reviewable="canReview"
      :saving="saving"
      @step="step"
      @approve="approve([current!])"
      @reject="rejecting?.open([current!])"
    />
    <RejectDialog ref="rejecting" :submit="reject" />
  </div>
</template>

<style scoped>
.photo-page {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 16px;
}

.photo-page__count {
  font-size: 14px;
}

.photo-page__wall {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 16px;
  min-height: 240px;
}

.photo-page__empty {
  grid-column: 1 / -1;
}

.photo-page__pagination {
  justify-content: flex-end;
}
</style>
