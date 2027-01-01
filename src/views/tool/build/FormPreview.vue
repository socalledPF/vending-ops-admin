<script setup lang="ts">
import { ElMessageBox } from 'element-plus'
import { HsButton, HsProForm, useForm } from '@hotshoe/vue'
import { toField, type Design } from './widgets'

const props = defineProps<{ design: Design }>()
const form = useForm({ schema: props.design.widgets.map(toField) })

const submit = () =>
  form.submit(async (payload) => {
    await ElMessageBox.alert(JSON.stringify(payload, null, 2), '提交的内容', {
      customStyle: { whiteSpace: 'pre-wrap' }
    }).catch(() => undefined)
  })
</script>

<template>
  <HsProForm :form="form" :columns="design.columns">
    <template #actions>
      <HsButton type="primary" @click="submit">提交</HsButton>
      <HsButton @click="form.reset()">重置</HsButton>
    </template>
  </HsProForm>
</template>
