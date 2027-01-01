<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import Quill from 'quill'
import 'quill/dist/quill.snow.css'

// 查看时也用编辑器显示，不用 `v-html`：Quill 只保留自己认识的格式，脚本和事件属性都会丢掉。
const props = defineProps<{ label: string; readonly?: boolean }>()
const html = defineModel<string>({ default: '' })

// 工具栏是 Quill 生成的：下拉没有名称，按钮的名称是英文。
const toolNames: Record<string, string> = {
  '.ql-header .ql-picker-label': '标题',
  '.ql-color .ql-picker-label': '文字颜色',
  '.ql-background .ql-picker-label': '背景颜色',
  '.ql-align .ql-picker-label': '对齐',
  'button.ql-bold': '加粗',
  'button.ql-italic': '斜体',
  'button.ql-underline': '下划线',
  'button.ql-strike': '删除线',
  'button.ql-list[value="ordered"]': '有序列表',
  'button.ql-list[value="bullet"]': '无序列表',
  'button.ql-blockquote': '引用',
  'button.ql-link': '链接',
  'button.ql-clean': '清除格式'
}

const root = ref<HTMLElement>()
const host = ref<HTMLElement>()
let quill: Quill | undefined

const read = () =>
  quill!.getText().trim() || quill!.root.querySelector('img') ? quill!.root.innerHTML : ''
const show = () =>
  quill!.setContents(quill!.clipboard.convert({ html: html.value ?? '' }), 'silent')

onMounted(() => {
  quill = new Quill(host.value!, {
    theme: 'snow',
    readOnly: props.readonly,
    // 链接输入框不超出编辑器。
    bounds: host.value!,
    modules: {
      toolbar: props.readonly
        ? false
        : [
            [{ header: [1, 2, 3, false] }],
            ['bold', 'italic', 'underline', 'strike'],
            [{ color: [] }, { background: [] }],
            [{ list: 'ordered' }, { list: 'bullet' }, { align: [] }],
            ['blockquote', 'link', 'clean']
          ]
    }
  })
  quill.root.setAttribute('aria-label', props.label)
  if (!props.readonly) {
    quill.root.setAttribute('role', 'textbox')
    quill.root.setAttribute('aria-multiline', 'true')
    for (const [selector, name] of Object.entries(toolNames)) {
      const tool = root.value!.querySelector(selector)
      tool?.setAttribute('aria-label', name)
      tool?.setAttribute('title', name)
    }
  }
  show()
  quill.on('text-change', () => (html.value = read()))
})
watch(html, (value) => quill && value !== read() && show())
</script>

<template>
  <div ref="root" class="rich-text" :class="{ 'rich-text--readonly': readonly }">
    <div ref="host" />
  </div>
</template>

<style scoped>
.rich-text {
  width: 100%;
  line-height: 1.6;
}

.rich-text :deep(.ql-editor) {
  min-height: 180px;
  max-height: 50vh;
  font-size: 14px;
}

/* Quill 的文字都写在样式里，这里换成中文。 */
.rich-text :deep(.ql-header .ql-picker-label::before),
.rich-text :deep(.ql-header .ql-picker-item::before) {
  content: '正文';
}

.rich-text :deep(.ql-header .ql-picker-label[data-value='1']::before),
.rich-text :deep(.ql-header .ql-picker-item[data-value='1']::before) {
  content: '一级标题';
}

.rich-text :deep(.ql-header .ql-picker-label[data-value='2']::before),
.rich-text :deep(.ql-header .ql-picker-item[data-value='2']::before) {
  content: '二级标题';
}

.rich-text :deep(.ql-header .ql-picker-label[data-value='3']::before),
.rich-text :deep(.ql-header .ql-picker-item[data-value='3']::before) {
  content: '三级标题';
}

.rich-text :deep(.ql-tooltip) {
  z-index: 1;
}

.rich-text :deep(.ql-tooltip::before) {
  content: '链接：';
}

.rich-text :deep(.ql-tooltip[data-mode='link']::before) {
  content: '输入链接：';
}

.rich-text :deep(.ql-tooltip a.ql-action::after) {
  content: '修改';
}

.rich-text :deep(.ql-tooltip.ql-editing a.ql-action::after) {
  content: '保存';
}

.rich-text :deep(.ql-tooltip a.ql-remove::before) {
  content: '移除';
}

.rich-text--readonly :deep(.ql-container) {
  border: 0;
}

.rich-text--readonly :deep(.ql-editor) {
  min-height: 0;
  padding: 0;
}
</style>
