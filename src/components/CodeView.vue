<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage, ElTabPane, ElTabs } from 'element-plus'
import { HsButton } from '@hotshoe/vue'

/** 一组文件的代码，每个文件一个页签。 */
const props = defineProps<{ files: { name: string; code: string }[] }>()
const current = ref(props.files[0]?.name)

async function copy() {
  const file = props.files.find(({ name }) => name === current.value)
  try {
    await navigator.clipboard.writeText(file?.code ?? '')
    ElMessage.success('已复制')
  } catch {
    ElMessage.error('浏览器不允许写入剪贴板，请手动选择后复制')
  }
}
</script>

<template>
  <div class="code-view">
    <HsButton class="code-view__copy" size="small" @click="copy">复制</HsButton>
    <ElTabs v-model="current">
      <ElTabPane v-for="file in files" :key="file.name" :label="file.name" :name="file.name">
        <pre tabindex="0" :aria-label="file.name"><code>{{ file.code }}</code></pre>
      </ElTabPane>
    </ElTabs>
  </div>
</template>

<style scoped>
.code-view {
  position: relative;
}

.code-view__copy {
  position: absolute;
  top: 56px;
  right: 16px;
  z-index: 1;
}

pre {
  max-height: 60vh;
  margin: 0;
  padding: 16px;
  overflow: auto;
  font-size: 13px;
  line-height: 1.5;
  background: #f5f7fa;
  border-radius: 6px;
}
</style>
