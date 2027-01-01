<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ElDialog, ElRadioButton, ElRadioGroup } from 'element-plus'
import type { ValueType } from '@hotshoe/shared'
import { HsButton, HsField, useHotshoe } from '@hotshoe/vue'
import CodeView from '@/components/CodeView.vue'
import FormPreview from './FormPreview.vue'
import { createWidget, palette, toCode, toField, type Design, type Widget } from './widgets'
import WidgetSettings from './WidgetSettings.vue'

const STORAGE_KEY = 'form-builder'

function restore(): Design {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '')
    if (Array.isArray(saved?.widgets)) return saved
  } catch {
    // 没有保存过，或者内容损坏。
  }
  return { columns: 2, widgets: [] }
}

const design = ref(restore())
watch(design, (value) => localStorage.setItem(STORAGE_KEY, JSON.stringify(value)), { deep: true })

const widgets = computed(() => design.value.widgets)
const currentId = ref<number | undefined>(widgets.value[0]?.id)
const current = computed(() => widgets.value.find(({ id }) => id === currentId.value))

function insert(widget: Widget, at = widgets.value.length) {
  widgets.value.splice(at, 0, widget)
  currentId.value = widget.id
}
const add = (valueType: ValueType, label: string, at?: number) =>
  insert(createWidget(valueType, label, widgets.value), at)

function duplicate(widget: Widget) {
  const { id, prop } = createWidget(widget.valueType, widget.label, widgets.value)
  insert({ ...JSON.parse(JSON.stringify(widget)), id, prop }, widgets.value.indexOf(widget) + 1)
}
function remove(widget: Widget) {
  const at = widgets.value.indexOf(widget)
  widgets.value.splice(at, 1)
  currentId.value = (widgets.value[at] ?? widgets.value[at - 1])?.id
}
/** 移到 `to` 之前；`to` 按移动前的位置算。 */
function move(widget: Widget, to: number) {
  const from = widgets.value.indexOf(widget)
  widgets.value.splice(from, 1)
  widgets.value.splice(to > from ? to - 1 : to, 0, widget)
}
const replace = (widget: Widget) =>
  widgets.value.splice(
    widgets.value.findIndex(({ id }) => id === widget.id),
    1,
    widget
  )

// 拖动：从左侧拖进来是新增，在画布里拖是换位置。不方便拖动时，点击左侧和用“上移 / 下移”效果相同。
type Dragged = { valueType: ValueType; label: string } | { widget: Widget }
const dragged = ref<Dragged>()
const target = ref<number>()
function drag(event: DragEvent, item: Dragged) {
  // Firefox 没有数据就不会开始拖动。
  event.dataTransfer?.setData('text/plain', '')
  dragged.value = item
}
function drop() {
  const item = dragged.value
  const at = target.value ?? widgets.value.length
  if (item && 'widget' in item) move(item.widget, at)
  else if (item) add(item.valueType, item.label, at)
  endDrag()
}
function endDrag() {
  dragged.value = undefined
  target.value = undefined
}

const { feedback } = useHotshoe()
async function clear() {
  if (!(await feedback.confirm({ content: '确定清空画布吗？' }))) return
  design.value.widgets = []
  currentId.value = undefined
}

const previewing = ref(false)
const showing = ref(false)
const files = computed(() => toCode(design.value))
</script>

<template>
  <div class="builder">
    <section class="page-card" aria-label="字段类型">
      <div v-for="section in palette" :key="section.title">
        <h2>{{ section.title }}</h2>
        <div class="builder__palette">
          <button
            v-for="item in section.items"
            :key="item.valueType"
            type="button"
            draggable="true"
            @click="add(item.valueType, item.label)"
            @dragstart="drag($event, item)"
            @dragend="endDrag"
          >
            {{ item.label }}
          </button>
        </div>
      </div>
    </section>

    <section class="page-card" aria-label="画布">
      <div class="builder__bar">
        <ElRadioGroup v-model="design.columns" size="small" aria-label="列数">
          <ElRadioButton :value="1">一列</ElRadioButton>
          <ElRadioButton :value="2">两列</ElRadioButton>
        </ElRadioGroup>
        <span>
          <HsButton size="small" :disabled="!widgets.length" @click="clear">清空</HsButton>
          <HsButton size="small" :disabled="!widgets.length" @click="previewing = true">
            预览
          </HsButton>
          <HsButton size="small" type="primary" :disabled="!widgets.length" @click="showing = true">
            生成代码
          </HsButton>
        </span>
      </div>
      <ol
        class="builder__canvas"
        :class="{ 'builder__canvas--two': design.columns === 2 }"
        @dragover.prevent="target = undefined"
        @drop.prevent="drop"
      >
        <li
          v-for="(widget, index) in widgets"
          :key="widget.id"
          :class="{
            'is-current': widget.id === currentId,
            'is-wide': widget.wide,
            'is-target': target === index
          }"
          draggable="true"
          @click="currentId = widget.id"
          @dragstart="drag($event, { widget })"
          @dragend="endDrag"
          @dragover.prevent.stop="target = index"
        >
          <button type="button" class="builder__name" :aria-pressed="widget.id === currentId">
            <span v-if="widget.required" class="builder__required" aria-hidden="true">*</span>
            {{ widget.label }}
            <code>{{ widget.prop }}</code>
          </button>
          <!-- 只用来看样子，不能操作。 -->
          <div inert class="builder__control">
            <HsField
              :value-type="widget.valueType"
              :label="widget.label"
              :placeholder="widget.placeholder"
              :options="widget.options ?? []"
              :model-value="toField(widget).defaultValue"
            />
          </div>
          <div v-if="widget.id === currentId" class="builder__tools">
            <HsButton
              variant="text"
              type="primary"
              size="small"
              :disabled="index === 0"
              @click="move(widget, index - 1)"
            >
              上移
            </HsButton>
            <HsButton
              variant="text"
              type="primary"
              size="small"
              :disabled="index === widgets.length - 1"
              @click="move(widget, index + 2)"
            >
              下移
            </HsButton>
            <HsButton variant="text" type="primary" size="small" @click.stop="duplicate(widget)">
              复制
            </HsButton>
            <HsButton variant="text" type="danger" size="small" @click.stop="remove(widget)">
              删除
            </HsButton>
          </div>
        </li>
        <li v-if="!widgets.length" class="builder__empty page-hint">
          点击左侧的字段，或者拖到这里
        </li>
      </ol>
    </section>

    <section class="page-card" aria-label="字段设置">
      <h2>字段设置</h2>
      <WidgetSettings
        v-if="current"
        :key="current.id"
        :widget="current"
        :others="widgets.filter(({ id }) => id !== currentId)"
        @change="replace"
      />
      <p v-else class="page-hint">选中画布上的字段后在这里修改。</p>
    </section>
  </div>

  <ElDialog v-model="previewing" title="预览" width="min(800px, 90vw)" destroy-on-close>
    <FormPreview :design="design" />
  </ElDialog>
  <ElDialog v-model="showing" title="生成代码" width="min(900px, 90vw)" destroy-on-close>
    <CodeView :files="files" />
  </ElDialog>
</template>

<style scoped>
.builder {
  display: grid;
  grid-template-columns: 200px minmax(0, 1fr) 380px;
  gap: 16px;
  align-items: start;
}

h2 {
  margin: 0 0 12px;
  font-size: 15px;
}

.builder__palette {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px;
  margin-bottom: 20px;
}

.builder__palette button {
  padding: 8px 4px;
  color: inherit;
  font: inherit;
  font-size: 13px;
  background: #f5f7fa;
  border: 1px solid #e5e7eb;
  border-radius: 6px;
  cursor: grab;
}

.builder__palette button:hover {
  border-color: var(--el-color-primary);
}

.builder__bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 16px;
}

.builder__canvas {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
  align-content: start;
  min-height: 420px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.builder__canvas--two {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.builder__canvas li {
  padding: 12px;
  border: 1px dashed #d1d5db;
  border-radius: 6px;
  cursor: move;
}

.builder__canvas li.is-wide,
.builder__canvas .builder__empty {
  grid-column: 1 / -1;
}

.builder__canvas li.is-current {
  border: 1px solid var(--el-color-primary);
}

.builder__canvas li.is-target {
  box-shadow: 0 -3px 0 var(--el-color-primary);
}

.builder__canvas .builder__empty {
  padding: 80px 12px;
  text-align: center;
  cursor: default;
}

.builder__name {
  padding: 0;
  color: inherit;
  font: inherit;
  font-size: 14px;
  background: none;
  border: 0;
  cursor: pointer;
}

.builder__name code {
  color: #6b7280;
  font-size: 12px;
}

.builder__required {
  color: var(--el-color-danger);
}

.builder__control {
  margin-top: 8px;
}

.builder__tools {
  display: flex;
  justify-content: flex-end;
  margin-top: 8px;
}
</style>
