<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { ElMessage, ElTabPane, ElTabs } from 'element-plus'
import { focusFirstError, formSection, HsButton, HsProForm, useForm } from '@hotshoe/vue'
import { saveTable, type GenDetail, type GenTable } from './api'
import ColumnTable from './ColumnTable.vue'
import { basicProps, tableSchema } from './schema'

const props = defineProps<{ detail: GenDetail }>()
const emit = defineEmits<{ saved: []; cancel: [] }>()

const schema = tableSchema(props.detail)
const form = useForm({ schema, initialValues: props.detail.info as Partial<GenTable> })
const basic = formSection(form, basicProps)
const generate = formSection(
  form,
  schema.map(({ prop }) => prop).filter((prop) => !basicProps.includes(prop))
)
const columns = ref(props.detail.rows.map((column) => ({ ...column })))

const root = ref<HTMLElement>()
const tab = ref('columns')

async function save() {
  const missing = columns.value.find(({ javaField }) => !javaField?.trim())
  if (missing) {
    tab.value = 'columns'
    return ElMessage.error(`字段 ${missing.columnName} 没有填 Java 属性`)
  }
  const saved = await form
    .submit((payload) => saveTable(payload, columns.value))
    // 请求层已经提示。
    .catch(() => undefined)
  if (saved) {
    ElMessage.success('修改成功')
    return emit('saved')
  }
  // 出错的字段可能在没有打开的页签里。
  const wrong = Object.keys(form.errors)
  if (!wrong.length) return
  tab.value = basicProps.some((prop) => wrong.includes(prop)) ? 'basic' : 'generate'
  await nextTick()
  await focusFirstError(form, root.value)
}
</script>

<template>
  <div ref="root">
    <ElTabs v-model="tab">
      <ElTabPane label="基本信息" name="basic">
        <HsProForm :form="basic" :columns="2" :label-width="110" />
      </ElTabPane>
      <ElTabPane label="字段" name="columns"><ColumnTable :columns="columns" /></ElTabPane>
      <ElTabPane label="生成信息" name="generate">
        <HsProForm :form="generate" :columns="2" :label-width="110" />
      </ElTabPane>
    </ElTabs>
    <div class="table-form__footer">
      <HsButton @click="emit('cancel')">取消</HsButton>
      <HsButton type="primary" :loading="form.submitting" @click="save">提交</HsButton>
    </div>
  </div>
</template>

<style scoped>
.table-form__footer {
  display: flex;
  gap: 8px;
  justify-content: flex-end;
  margin-top: 16px;
}
</style>
