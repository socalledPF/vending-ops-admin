<script setup lang="ts">
import { ref, watchEffect } from 'vue'
import {
  focusFirstError,
  formSection,
  HsButton,
  HsProForm,
  useForm,
  useHotshoe
} from '@hotshoe/vue'
import { loadRecognition, updateRecognition } from './api'
import { groups, recognitionSchema, type Recognition } from './schema'

const props = defineProps<{ record: Recognition; readonly: boolean }>()
/** 有没保存的修改。 */
const dirty = defineModel<boolean>('dirty', { default: false })

const { feedback } = useHotshoe()
const root = ref<HTMLElement>()
const form = useForm<Recognition>({ schema: recognitionSchema, initialValues: props.record })
const sections = groups.map(({ title, fields }) => ({
  title,
  form: formSection(
    form,
    fields.map(({ prop }) => prop)
  )
}))

watchEffect(() => (dirty.value = form.dirty))

async function save() {
  const saved = await form
    .submit(async (payload) => {
      await updateRecognition(payload)
      feedback.message({ type: 'success', content: '已保存' })
      // 取回修改人和修改时间；取不到也不影响已经保存的结果。
      form.reset(await loadRecognition(props.record.recognitionId).catch(() => payload))
    })
    // 请求层已经提示；修改留在表单里，可以再次保存。
    .catch(() => true)
  if (!saved) await focusFirstError(form, root.value)
}
</script>

<template>
  <div ref="root" class="recognition-form">
    <section v-for="section in sections" :key="section.title" class="page-card">
      <h2 class="recognition-form__title">{{ section.title }}</h2>
      <HsProForm :form="section.form" :label-width="190" :readonly="props.readonly" />
    </section>
    <footer
      v-if="!props.readonly || form.model.updateTime"
      class="page-card recognition-form__footer"
    >
      <span class="page-hint">
        <template v-if="form.dirty">有未保存的修改</template>
        <template v-else-if="form.model.updateTime">
          上次修改：{{ form.model.updateBy }}，{{ form.model.updateTime }}
        </template>
      </span>
      <template v-if="!props.readonly">
        <HsButton :disabled="!form.dirty || form.submitting" @click="form.reset()">还原</HsButton>
        <HsButton type="primary" :disabled="!form.dirty" :loading="form.submitting" @click="save">
          保存
        </HsButton>
      </template>
    </footer>
  </div>
</template>

<style scoped>
.recognition-form {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(440px, 1fr));
  gap: 16px;
}

.recognition-form__title {
  margin: 0 0 16px;
  font-size: 15px;
  font-weight: 600;
}

.recognition-form__footer {
  position: sticky;
  bottom: 0;
  z-index: 1;
  display: flex;
  grid-column: 1 / -1;
  gap: 12px;
  align-items: center;
}

.recognition-form__footer .page-hint {
  flex: 1;
  font-size: 14px;
}

.recognition-form__footer .el-button {
  margin: 0;
}
</style>
