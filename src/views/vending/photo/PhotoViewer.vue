<script setup lang="ts">
import { ElDrawer, ElImage } from 'element-plus'
import { HsButton, HsDescriptions } from '@hotshoe/vue'
import { files } from '@/utils/file'
import { photoSchema, type Photo } from './schema'
import { isPending } from './useReview'

const props = defineProps<{
  photo?: Photo
  /** 下一张，提前加载它的图片。 */
  next?: Photo
  index: number
  count: number
  reviewable: boolean
  saving: boolean
}>()
const emit = defineEmits<{ step: [offset: number]; approve: []; reject: [] }>()
const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <ElDrawer
    v-model="open"
    :title="`陈列照片：${props.photo?.cabinetCode ?? ''}`"
    size="min(920px, 92vw)"
  >
    <div v-if="props.photo" class="photo-viewer">
      <ElImage
        :key="props.photo.photoId"
        class="photo-viewer__image"
        :src="files.url(props.photo.shelfImage)"
        :preview-src-list="[files.url(props.photo.shelfImage)]"
        :alt="`${props.photo.cabinetCode} 的陈列照片，点击放大`"
        fit="contain"
        preview-teleported
      />
      <HsDescriptions :schema="photoSchema" :data="props.photo" :columns="1" :label-width="96" />
      <img v-if="props.next" :src="files.url(props.next.shelfImage)" alt="" hidden />
    </div>
    <template #footer>
      <div class="photo-viewer__footer">
        <HsButton :disabled="props.saving || props.index <= 0" @click="emit('step', -1)">
          上一张
        </HsButton>
        <HsButton
          :disabled="props.saving || props.index >= props.count - 1"
          @click="emit('step', 1)"
        >
          下一张
        </HsButton>
        <span class="photo-viewer__position"
          >本页第 {{ props.index + 1 }} / {{ props.count }} 张</span
        >
        <template v-if="props.reviewable && props.photo && isPending(props.photo)">
          <HsButton type="danger" :disabled="props.saving" @click="emit('reject')">驳回</HsButton>
          <HsButton type="primary" :loading="props.saving" @click="emit('approve')">通过</HsButton>
        </template>
      </div>
    </template>
  </ElDrawer>
</template>

<style scoped>
.photo-viewer {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 20px;
  align-items: start;
  height: 100%;
}

.photo-viewer__image {
  height: 100%;
  min-height: 0;
  background: #f0f1f4;
  border-radius: 8px;
}

.photo-viewer__footer {
  display: flex;
  gap: 12px;
  align-items: center;
}

.photo-viewer__footer .el-button {
  margin: 0;
}

.photo-viewer__position {
  flex: 1;
  color: #4b5563;
  text-align: left;
}
</style>
