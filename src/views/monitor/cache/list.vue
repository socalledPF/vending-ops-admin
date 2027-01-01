<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElInput, ElMessage, ElTable, ElTableColumn } from 'element-plus'
import { HsButton, useHotshoe } from '@hotshoe/vue'
import { request } from '@/hotshoe'
import { masked } from '@/utils/masked'

interface CacheName {
  cacheName: string
  remark: string
}

const PATH = '/monitor/cache'
const names = ref<CacheName[]>([])
const keys = ref<{ key: string }[]>([])
const name = ref<CacheName>()
const key = ref<string>()
const value = ref('')
const loading = ref({ names: false, keys: false, value: false })

/** 值大多是 JSON，排好版再显示；不是 JSON 的原样显示。 */
const pretty = computed(() => {
  try {
    return JSON.stringify(JSON.parse(value.value), null, 2)
  } catch {
    return value.value
  }
})

/** 失败时请求层已经提示；连续点选时只用最后一次的结果。 */
const latest = { names: 0, keys: 0, value: 0 }
async function load<T>(part: keyof typeof latest, url: string, show: (data: T) => void) {
  const current = ++latest[part]
  loading.value[part] = true
  try {
    const data = await request.get<T>(url)
    if (current === latest[part]) show(data)
  } catch {
    // 请求层已经提示。
  } finally {
    if (current === latest[part]) loading.value[part] = false
  }
}

function clearValue() {
  latest.value++
  loading.value.value = false
  key.value = undefined
  value.value = ''
}

const loadNames = () =>
  load<CacheName[]>('names', `${PATH}/getNames`, (data) => (names.value = data))
function openName(row: CacheName | null) {
  if (!row) return
  name.value = row
  keys.value = []
  clearValue()
  return load<string[]>('keys', `${PATH}/getKeys/${row.cacheName}`, (data) => {
    keys.value = data.map((item) => ({ key: item }))
  })
}
function openKey(row: { key: string } | null) {
  if (!row) return
  key.value = row.key
  value.value = ''
  return load<{ cacheValue: string | null }>(
    'value',
    `${PATH}/getValue/${name.value!.cacheName}/${encodeURIComponent(row.key)}`,
    (data) => (value.value = data.cacheValue ?? '（已过期）')
  )
}
void loadNames()

const { feedback } = useHotshoe()
const clear = masked((url: string) => request.delete(`${PATH}/${url}`))
async function remove(content: string, url: string) {
  // 登录状态也在缓存里。
  const logout = /login_tokens|clearCacheAll/.test(url)
    ? '相应的用户会退出登录，可能包括您自己。'
    : ''
  if (!(await feedback.confirm({ content: `${content}${logout}` }))) return
  try {
    await clear(url)
    ElMessage.success('已清理')
    if (name.value) void openName(name.value)
  } catch {
    // 请求层已经提示。
  }
}
const removeName = (row: CacheName) =>
  remove(`确定清理“${row.remark}”的全部缓存吗？`, `clearCacheName/${row.cacheName}`)
const removeKey = (row: { key: string }) =>
  remove(`确定清理“${row.key}”吗？`, `clearCacheKey/${encodeURIComponent(row.key)}`)
const removeAll = () => remove('确定清理全部缓存吗？', 'clearCacheAll')
</script>

<template>
  <div class="cache-list">
    <section class="page-card" aria-labelledby="cache-names">
      <header>
        <h2 id="cache-names">缓存分类</h2>
        <div>
          <HsButton size="small" :loading="loading.names" @click="loadNames">刷新</HsButton>
          <HsButton size="small" type="danger" @click="removeAll">全部清理</HsButton>
        </div>
      </header>
      <ElTable
        v-loading="loading.names"
        :data="names"
        row-key="cacheName"
        highlight-current-row
        height="calc(100vh - 220px)"
        @current-change="openName"
      >
        <ElTableColumn prop="remark" label="名称" min-width="110">
          <template #default="{ row }">
            <button type="button" class="cache-list__open">{{ row.remark }}</button>
          </template>
        </ElTableColumn>
        <ElTableColumn prop="cacheName" label="前缀" min-width="130" show-overflow-tooltip />
        <ElTableColumn label="操作" width="70">
          <template #default="{ row }">
            <HsButton
              variant="text"
              type="danger"
              size="small"
              @click.stop="removeName(row as CacheName)"
            >
              清理
            </HsButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </section>

    <section class="page-card" aria-labelledby="cache-keys">
      <header>
        <h2 id="cache-keys">{{ name ? `${name.remark}的键` : '键' }}</h2>
        <HsButton v-if="name" size="small" :loading="loading.keys" @click="openName(name)">
          刷新
        </HsButton>
      </header>
      <ElTable
        v-loading="loading.keys"
        :data="keys"
        row-key="key"
        highlight-current-row
        height="calc(100vh - 220px)"
        :empty-text="name ? '没有缓存' : '先在左侧选一个分类'"
        @current-change="openKey"
      >
        <ElTableColumn prop="key" label="键" show-overflow-tooltip>
          <template #default="{ row }">
            <button type="button" class="cache-list__open">
              {{ row.key.slice(name?.cacheName.length) }}
            </button>
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="70">
          <template #default="{ row }">
            <HsButton
              variant="text"
              type="danger"
              size="small"
              @click.stop="removeKey(row as { key: string })"
            >
              清理
            </HsButton>
          </template>
        </ElTableColumn>
      </ElTable>
    </section>

    <section v-loading="loading.value" class="page-card" aria-labelledby="cache-value">
      <header><h2 id="cache-value">内容</h2></header>
      <p v-if="!key" class="page-hint">在中间选一个键，这里显示它的值。</p>
      <template v-else>
        <p class="cache-list__key">{{ key }}</p>
        <ElInput
          :model-value="pretty"
          type="textarea"
          readonly
          aria-label="缓存的值"
          :autosize="{ minRows: 10, maxRows: 24 }"
        />
      </template>
    </section>
  </div>
</template>

<style scoped>
.cache-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}

header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 32px;
  margin-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 15px;
}

.cache-list__open {
  padding: 0;
  color: inherit;
  font: inherit;
  text-align: left;
  background: none;
  border: 0;
  cursor: pointer;
}

.cache-list__key {
  margin: 0 0 12px;
  word-break: break-all;
}
</style>
