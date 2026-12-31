<script setup lang="ts">
defineProps<{ view: string }>()
</script>

<template>
  <section class="page-card" aria-labelledby="missing-title">
    <h2 id="missing-title">页面尚未开发</h2>
    <p class="page-hint">
      后端菜单指向的组件不存在。新建
      <code>src/views/{{ view }}.vue</code> 后会自动显示在这里，或者在菜单管理中隐藏它。
    </p>
  </section>
</template>
