<script setup lang="ts">
import { ref } from 'vue'
import { defineSchema } from '@hotshoe/core'
import { HsModalForm, useForm } from '@hotshoe/vue'
import type { Photo } from './schema'

const props = defineProps<{
  /** 返回 false 表示没有驳回成功，窗口留着以便重试。 */
  submit: (photos: Photo[], rejectReason: string) => Promise<boolean>
}>()

const OTHER = '其他'
const form = useForm({
  schema: defineSchema<{ reason: string; detail: string }>([
    {
      prop: 'reason',
      label: '驳回原因',
      valueType: 'radio',
      options: ['画面模糊', '柜门反光', '拍摄角度不对', OTHER].map((value) => ({
        label: value,
        value
      })),
      rules: [{ required: true }]
    },
    {
      prop: 'detail',
      label: '具体原因',
      valueType: 'textarea',
      visible: ({ reason }) => reason === OTHER,
      rules: [{ required: true }, { max: 200 }]
    }
  ])
})
const visible = ref(false)
const photos = ref<Photo[]>([])

function open(targets: Photo[]) {
  photos.value = targets
  form.reset()
  visible.value = true
}

async function save({ reason, detail }: Record<string, unknown>) {
  if (!(await props.submit(photos.value, String(detail ?? reason)))) throw new Error('not rejected')
}

defineExpose({ open })
</script>

<template>
  <HsModalForm
    v-model:open="visible"
    :title="photos.length === 1 ? `驳回 ${photos[0]!.cabinetCode}` : `驳回 ${photos.length} 张照片`"
    :form="form"
    :submit="save"
    submit-text="驳回"
  />
</template>
