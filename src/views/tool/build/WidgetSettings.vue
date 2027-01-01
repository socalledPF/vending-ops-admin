<script setup lang="ts">
import { toRaw, watch } from 'vue'
import { HsProForm, useForm } from '@hotshoe/vue'
import { settingsSchema, type Widget } from './widgets'

const props = defineProps<{ widget: Widget; others: Widget[] }>()
const emit = defineEmits<{ change: [widget: Widget] }>()

// 每选中一个字段都会重新创建。
const form = useForm({
  schema: settingsSchema(props.widget, props.others),
  initialValues: structuredClone(toRaw(props.widget))
})

// 边改边生效；填得不对时画布保持上一次正确的样子。
watch(
  () => JSON.stringify(form.model),
  async (json) => {
    if ((await form.validate()) && json === JSON.stringify(form.model)) {
      emit('change', JSON.parse(json))
    }
  }
)
</script>

<template>
  <HsProForm :form="form" label-position="top" />
</template>
