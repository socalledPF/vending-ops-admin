<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, shallowRef } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { ElEmpty, ElTabPane, ElTabs, vLoading } from 'element-plus'
import { HsButton, useDict, useHotshoe } from '@hotshoe/vue'
import { useUserStore } from '@/stores/user'
import { listRecognitions } from './api'
import RecognitionForm from './RecognitionForm.vue'
import type { Recognition } from './schema'

const CABINET_TYPE = 'vd_cabinet_type'

const kit = useHotshoe()
const dict = useDict()
const user = useUserStore()
const readonly = !kit.can('vending:recognition:edit')

const records = shallowRef<Recognition[]>([])
const active = ref('')
const loading = ref(false)
const failed = ref(false)

async function load() {
  loading.value = true
  failed.value = false
  try {
    const [rows] = await Promise.all([listRecognitions(), dict.load(CABINET_TYPE)])
    records.value = rows
    active.value = rows[0]?.cabinetType ?? ''
  } catch {
    // 请求层已经提示。
    failed.value = true
  } finally {
    loading.value = false
  }
}
void load()

// 每种类型各有一张表单，切换页签时没保存的修改都还在；离开页面才需要提醒。
const dirty = reactive<Record<string, boolean>>({})
const hasChanges = computed(() => Object.values(dirty).some(Boolean))

onBeforeRouteLeave(() => {
  // 已经退出登录时，留下来也保存不了。
  if (!hasChanges.value || !user.token) return true
  return kit.feedback.confirm({ content: '有未保存的修改，离开后会丢失。确定离开吗？' })
})

const warn = (event: BeforeUnloadEvent) => {
  if (hasChanges.value) event.preventDefault()
}
onMounted(() => window.addEventListener('beforeunload', warn))
onBeforeUnmount(() => window.removeEventListener('beforeunload', warn))
</script>

<template>
  <div v-loading="loading" class="recognition-page">
    <ElTabs v-if="records.length" v-model="active">
      <ElTabPane v-for="record in records" :key="record.cabinetType" :name="record.cabinetType">
        <template #label>
          {{ dict.label(CABINET_TYPE, record.cabinetType) }}
          <span v-if="dirty[record.cabinetType]" class="recognition-page__dirty">（未保存）</span>
        </template>
        <RecognitionForm
          v-model:dirty="dirty[record.cabinetType]"
          :record="record"
          :readonly="readonly"
        />
      </ElTabPane>
    </ElTabs>
    <ElEmpty v-else-if="!loading" :description="failed ? '加载失败' : '还没有识别参数'">
      <HsButton v-if="failed" @click="load">重试</HsButton>
    </ElEmpty>
  </div>
</template>

<style scoped>
.recognition-page {
  min-height: 240px;
}

.recognition-page :deep(.el-tabs__content) {
  overflow: visible;
}

.recognition-page__dirty {
  color: var(--el-color-warning-dark-2);
}
</style>
