<script setup lang="ts">
import { ref, useTemplateRef, watch } from 'vue'
import { ElRadioButton, ElRadioGroup } from 'element-plus'
import { request } from '@/hotshoe'
import { getToken } from '@/utils/auth'
import { API_BASE } from '@/utils/file'

// 界面打包在前端里，不需要后端开放自己的 Swagger 页面；文档来自 /v3/api-docs/{group}。
const groups = [
  { name: 'vending', label: '售货柜运营' },
  { name: 'system', label: '系统管理' },
  { name: 'common', label: '登录与文件' }
]
const group = ref(groups[0]!.name)
const host = useTemplateRef<HTMLElement>('host')
const failed = ref(false)
const loading = ref(true)

/** 文档不是 RuoYi 的返回格式，没有 code 和 data。 */
const plain = {
  transformResponse: (body: string, _headers: unknown, status?: number) =>
    status === 200 ? { code: 200, data: JSON.parse(body) } : body
}

watch(
  group,
  async (name) => {
    loading.value = true
    failed.value = false
    try {
      const [{ default: SwaggerUI }, spec] = await Promise.all([
        import('swagger-ui-dist/swagger-ui-es-bundle.js'),
        request.get<object>(`/v3/api-docs/${name}`, plain),
        import('swagger-ui-dist/swagger-ui.css')
      ])
      if (name !== group.value || !host.value) return
      SwaggerUI({
        // 请求和页面走同一个地址，由代理转发到后端。
        spec: { ...spec, servers: [{ url: API_BASE }] },
        domNode: host.value,
        docExpansion: 'none',
        defaultModelsExpandDepth: -1,
        // 用当前账号的身份发请求。
        requestInterceptor: (call: { headers: Record<string, string> }) => {
          call.headers.Authorization = `Bearer ${getToken()}`
          return call
        }
      })
    } catch {
      if (name === group.value) failed.value = true
    } finally {
      if (name === group.value) loading.value = false
    }
  },
  { immediate: true, flush: 'post' }
)
</script>

<template>
  <section class="page-card">
    <ElRadioGroup v-model="group" aria-label="接口分组">
      <ElRadioButton v-for="item in groups" :key="item.name" :value="item.name">
        {{ item.label }}
      </ElRadioButton>
    </ElRadioGroup>
    <p class="page-hint">
      点开一个接口后按 Try it out
      可以直接调用，使用当前账号的身份，<strong>新增、修改和删除会真正生效</strong>。
    </p>
    <p v-if="failed" role="alert">接口文档加载失败，请稍后重试。</p>
    <div v-show="!failed" ref="host" v-loading="loading" class="swagger" />
  </section>
</template>

<style scoped>
.swagger {
  min-height: 300px;
}
</style>
