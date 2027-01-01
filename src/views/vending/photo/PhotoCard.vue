<script setup lang="ts">
import { computed } from 'vue'
import { ElCheckbox, ElImage, ElTag } from 'element-plus'
import { useDict } from '@hotshoe/vue'
import { fileUrl } from '@/utils/file'
import { REVIEW_STATUS, type Photo } from './schema'

const props = defineProps<{ photo: Photo; selectable: boolean }>()
const emit = defineEmits<{ view: [] }>()
const selected = defineModel<boolean>('selected', { required: true })
// 字典由查询表单加载，这里共用同一份缓存。
const dict = useDict()
const status = computed(() =>
  dict.options(REVIEW_STATUS).find(({ value }) => value === props.photo.reviewStatus)
)
const tone = computed(() => (status.value?.tone === 'default' ? 'info' : status.value?.tone))
</script>

<template>
  <article class="photo-card" :class="{ 'photo-card--selected': selected }">
    <button type="button" class="photo-card__open" @click="emit('view')">
      <ElImage
        class="photo-card__image"
        :src="fileUrl(props.photo.shelfImage)"
        :alt="`${props.photo.cabinetCode} 的陈列照片`"
        fit="cover"
        lazy
      />
      <span class="photo-card__head">
        <strong>{{ props.photo.cabinetCode }}</strong>
        <ElTag v-if="status" :type="tone" size="small">{{ status.label }}</ElTag>
      </span>
      <span>满陈率 {{ props.photo.fillRate }}%</span>
      <span>置信度 {{ props.photo.confidence }}%</span>
      <span>{{ props.photo.shotTime }}</span>
    </button>
    <ElCheckbox
      v-if="props.selectable"
      v-model="selected"
      class="photo-card__check"
      :aria-label="`选择 ${props.photo.cabinetCode}，${props.photo.shotTime}`"
    />
  </article>
</template>

<style scoped>
.photo-card {
  position: relative;
  overflow: hidden;
  background: #ffffff;
  border: 1px solid #e5e7eb;
  border-radius: 8px;
}

.photo-card--selected {
  border-color: var(--el-color-primary);
  box-shadow: 0 0 0 1px var(--el-color-primary);
}

.photo-card__open {
  display: grid;
  gap: 4px;
  width: 100%;
  padding: 0 12px 12px;
  color: #4b5563;
  font: inherit;
  font-size: 13px;
  text-align: left;
  background: none;
  border: 0;
  border-radius: 8px;
  cursor: pointer;
}

.photo-card__open:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: -2px;
}

.photo-card__image {
  aspect-ratio: 3 / 4;
  margin: 0 -12px 4px;
  background: #f0f1f4;
}

.photo-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  color: #1f2937;
  font-size: 14px;
}

.photo-card__check {
  position: absolute;
  top: 8px;
  left: 8px;
  height: auto;
  padding: 6px;
  background: #ffffff;
  border-radius: 4px;
  box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
}
</style>
